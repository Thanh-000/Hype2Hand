from __future__ import annotations

import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.cache import PUBLIC_CATALOG_CACHE_CONTROL, PUBLIC_STATIC_CACHE_CONTROL

from app.db.models.blindbox import Cart, Category
from app.db.models.identity import SellerProfile, User
from app.db.models.marketplace import (
    RecommerceCartItem,
    RecommerceOrder,
    RecommerceOrderItem,
    RecommerceProduct,
    RecommerceProductImage,
    RecommerceReview,
)
from app.db.models.operations import PaymentAttempt
from app.core.shipping import calculate_shipping_minor
from app.db.session import get_session
from app.identity.auth import CurrentUser, get_current_user
from app.storefront.wallet import debit

router = APIRouter(prefix="/api/v1/shopping", tags=["shopping"])


class AddShoppingCartItemRequest(BaseModel):
    cart_id: uuid.UUID
    guest_token: str = Field(min_length=16)
    product_id: uuid.UUID
    quantity: int = Field(default=1, ge=1, le=50)


class ShoppingCartItemUpdate(BaseModel):
    guest_token: str = Field(min_length=16)
    quantity: int = Field(ge=0, le=50)


class ShoppingCheckoutRequest(BaseModel):
    cart_id: uuid.UUID
    guest_token: str = Field(min_length=16)
    shipping_address: dict[str, object]
    shipping_minor: int | None = Field(default=None, ge=0)
    payment_method: str = Field(pattern="^(cod|bank_transfer|wallet)$")
    selected_product_ids: list[uuid.UUID] | None = None


class ReviewRequest(BaseModel):
    stars: int = Field(ge=1, le=5)
    comment: str = Field(min_length=2, max_length=4000)


class DirectShoppingCheckoutItem(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(default=1, ge=1, le=50)


class DirectShoppingCheckoutRequest(BaseModel):
    items: list[DirectShoppingCheckoutItem] = Field(min_length=1, max_length=50)
    shipping_address: dict[str, object]
    payment_method: str = Field(default="cod", pattern="^(cod|bank_transfer|wallet)$")


def _get_guest_cart(db: Session, cart_id: uuid.UUID, guest_token: str, *, for_update: bool = False) -> Cart:
    token_hash = hashlib.sha256(guest_token.encode()).hexdigest()
    query = select(Cart).where(Cart.id == cart_id)
    if for_update:
        query = query.with_for_update()
    cart = db.execute(query).scalar_one_or_none()
    if cart is None or cart.status != "active" or cart.guest_token_hash != token_hash:
        raise HTTPException(status_code=404, detail="Cart not found")
    return cart


def _product_payload(
    db: Session,
    product: RecommerceProduct,
    include_reviews: bool = False,
    *,
    category: Category | None = None,
    seller: SellerProfile | None = None,
) -> dict[str, object]:
    if category is None:
        category = db.get(Category, product.category_id)
    if seller is None:
        seller = db.get(SellerProfile, product.seller_profile_id)
    images = db.execute(
        select(RecommerceProductImage).where(RecommerceProductImage.product_id == product.id)
        .order_by(RecommerceProductImage.sort_order)
    ).scalars().all()
    rating_rows = db.execute(
        select(RecommerceReview.stars, func.count(RecommerceReview.id))
        .where(RecommerceReview.product_id == product.id)
        .group_by(RecommerceReview.stars)
    ).all()
    rating_counts = {str(star): int(count) for star, count in rating_rows}
    review_count = sum(int(count) for _star, count in rating_rows)
    weighted_sum = sum(int(star) * int(count) for star, count in rating_rows)
    rating_avg = (weighted_sum / review_count) if review_count > 0 else 0.0
    result: dict[str, object] = {
        "id": str(product.id), "title": product.title, "slug": product.slug,
        "description": product.description, "condition_code": product.condition_code,
        "defects_disclosure": product.defects_disclosure, "included_items": product.included_items,
        "price_minor": product.price_minor, "currency_code": product.currency_code,
        "available_quantity": max(product.stock_quantity - product.reserved_quantity, 0),
        "status": product.status, "category_id": str(product.category_id),
        "category_name": category.name if category else None,
        "category_slug": category.slug if category else None,
        "seller_name": seller.seller_name if seller else "H2H Seller",
        "images": [{"url": image.image_url, "alt": image.alt_text} for image in images],
        "rating_average": round(rating_avg, 1), "review_count": review_count,
        "rating_counts": rating_counts,
    }
    if include_reviews:
        reviews = db.execute(
            select(RecommerceReview, User.display_name)
            .join(User, User.id == RecommerceReview.buyer_user_id)
            .where(RecommerceReview.product_id == product.id)
            .order_by(RecommerceReview.created_at.desc())
            .limit(100)
        ).all()
        result["reviews"] = [{
            "id": str(review.id), "stars": review.stars, "comment": review.comment,
            "buyer_name": name, "created_at": review.created_at.isoformat(),
        } for review, name in reviews]
    return result


def _product_payloads_bulk(
    db: Session,
    products: list[RecommerceProduct],
    *,
    categories: dict[uuid.UUID, Category] | None = None,
    sellers: dict[uuid.UUID, SellerProfile] | None = None,
) -> list[dict[str, object]]:
    if not products:
        return []
    product_ids = [p.id for p in products]
    if categories is None:
        category_ids = list({p.category_id for p in products})
        categories = {
            row.id: row
            for row in db.execute(select(Category).where(Category.id.in_(category_ids))).scalars().all()
        }
    if sellers is None:
        seller_ids = list({p.seller_profile_id for p in products})
        sellers = {
            row.id: row
            for row in db.execute(select(SellerProfile).where(SellerProfile.id.in_(seller_ids))).scalars().all()
        }
    images_by_product: dict[uuid.UUID, list[RecommerceProductImage]] = {pid: [] for pid in product_ids}
    for img in db.execute(
        select(RecommerceProductImage)
        .where(RecommerceProductImage.product_id.in_(product_ids))
        .order_by(RecommerceProductImage.product_id, RecommerceProductImage.sort_order)
    ).scalars().all():
        images_by_product[img.product_id].append(img)

    star_counts_by_product: dict[uuid.UUID, dict[str, int]] = {pid: {} for pid in product_ids}
    weighted_sum_by_product: dict[uuid.UUID, int] = {}
    review_count_by_product: dict[uuid.UUID, int] = {}
    for pid, star, cnt in db.execute(
        select(RecommerceReview.product_id, RecommerceReview.stars, func.count(RecommerceReview.id))
        .where(RecommerceReview.product_id.in_(product_ids))
        .group_by(RecommerceReview.product_id, RecommerceReview.stars)
    ).all():
        cnt_int = int(cnt)
        star_counts_by_product[pid][str(star)] = cnt_int
        weighted_sum_by_product[pid] = weighted_sum_by_product.get(pid, 0) + int(star) * cnt_int
        review_count_by_product[pid] = review_count_by_product.get(pid, 0) + cnt_int

    stats_by_product: dict[uuid.UUID, tuple[float, int]] = {
        pid: (weighted_sum_by_product[pid] / total_cnt, total_cnt)
        for pid, total_cnt in review_count_by_product.items()
        if total_cnt > 0
    }

    payloads: list[dict[str, object]] = []
    for product in products:
        category = categories.get(product.category_id)
        seller = sellers.get(product.seller_profile_id)
        rating_avg, review_count = stats_by_product.get(product.id, (0.0, 0))
        payloads.append({
            "id": str(product.id), "title": product.title, "slug": product.slug,
            "description": product.description, "condition_code": product.condition_code,
            "defects_disclosure": product.defects_disclosure, "included_items": product.included_items,
            "price_minor": product.price_minor, "currency_code": product.currency_code,
            "available_quantity": max(product.stock_quantity - product.reserved_quantity, 0),
            "status": product.status, "category_id": str(product.category_id),
            "category_name": category.name if category else None,
            "category_slug": category.slug if category else None,
            "seller_name": seller.seller_name if seller else "H2H Seller",
            "images": [{"url": image.image_url, "alt": image.alt_text} for image in images_by_product.get(product.id, [])],
            "rating_average": round(rating_avg, 1), "review_count": review_count,
            "rating_counts": star_counts_by_product.get(product.id, {}),
        })
    return payloads


@router.get("/categories")
def list_shopping_categories(response: Response, db: Session = Depends(get_session)):
    response.headers["Cache-Control"] = PUBLIC_STATIC_CACHE_CONTROL
    categories = db.execute(
        select(Category.id, Category.name, Category.slug, func.count(RecommerceProduct.id))
        .join(RecommerceProduct, RecommerceProduct.category_id == Category.id)
        .where(Category.is_active.is_(True), RecommerceProduct.status == "active")
        .group_by(Category.id, Category.name, Category.slug)
        .order_by(Category.name)
    ).all()
    return {"items": [{"id": str(row[0]), "name": row[1], "slug": row[2], "product_count": row[3]} for row in categories]}


@router.get("/products")
def list_shopping_products(
    response: Response,
    category: str | None = None,
    min_price: int | None = Query(default=None, ge=0),
    max_price: int | None = Query(default=None, ge=0),
    search: str | None = None,
    sort: str = Query(default="newest", pattern="^(newest|price_asc|price_desc|rating)$"),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_session),
):
    response.headers["Cache-Control"] = PUBLIC_CATALOG_CACHE_CONTROL
    base_filters = [RecommerceProduct.status == "active", Category.is_active.is_(True)]
    if category:
        base_filters.append(Category.slug == category)
    if min_price is not None:
        base_filters.append(RecommerceProduct.price_minor >= min_price)
    if max_price is not None:
        base_filters.append(RecommerceProduct.price_minor <= max_price)
    if search:
        term = f"%{search.strip()}%"
        base_filters.append(RecommerceProduct.title.ilike(term))

    query = (
        select(
            RecommerceProduct,
            Category,
            SellerProfile,
            func.count(RecommerceProduct.id).over().label("total_count"),
        )
        .join(Category, Category.id == RecommerceProduct.category_id)
        .outerjoin(SellerProfile, SellerProfile.id == RecommerceProduct.seller_profile_id)
        .where(*base_filters)
    )
    if sort == "price_asc":
        ordering = (RecommerceProduct.price_minor.asc(), RecommerceProduct.created_at.desc())
    elif sort == "price_desc":
        ordering = (RecommerceProduct.price_minor.desc(), RecommerceProduct.created_at.desc())
    elif sort == "rating":
        review_stats = (
            select(
                RecommerceReview.product_id.label("product_id"),
                func.avg(RecommerceReview.stars).label("average_stars"),
                func.count(RecommerceReview.id).label("review_count"),
            )
            .group_by(RecommerceReview.product_id)
            .subquery()
        )
        query = query.outerjoin(review_stats, review_stats.c.product_id == RecommerceProduct.id)
        ordering = (
            func.coalesce(review_stats.c.average_stars, 0).desc(),
            func.coalesce(review_stats.c.review_count, 0).desc(),
            RecommerceProduct.published_at.desc().nullslast(),
            RecommerceProduct.created_at.desc(),
        )
    else:
        ordering = (RecommerceProduct.published_at.desc().nullslast(), RecommerceProduct.created_at.desc())

    rows = db.execute(query.order_by(*ordering).limit(limit).offset(offset)).all()
    if rows:
        total = int(rows[0][3])
    elif offset == 0:
        total = 0
    else:
        total = int(
            db.execute(
                select(func.count(RecommerceProduct.id))
                .join(Category, Category.id == RecommerceProduct.category_id)
                .where(*base_filters)
            ).scalar_one()
        )

    products = [row[0] for row in rows]
    categories_map = {row[1].id: row[1] for row in rows if row[1] is not None}
    sellers_map = {row[2].id: row[2] for row in rows if row[2] is not None}
    return {
        "items": _product_payloads_bulk(db, products, categories=categories_map, sellers=sellers_map),
        "total": total,
        "limit": limit,
        "offset": offset,
        "sort": sort,
    }


@router.get("/products/{product_id}")
def get_shopping_product(product_id: uuid.UUID, response: Response, db: Session = Depends(get_session)):
    row = db.execute(
        select(RecommerceProduct, Category, SellerProfile)
        .outerjoin(Category, Category.id == RecommerceProduct.category_id)
        .outerjoin(SellerProfile, SellerProfile.id == RecommerceProduct.seller_profile_id)
        .where(RecommerceProduct.id == product_id, RecommerceProduct.status == "active")
    ).one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Product not found")
    product, category, seller = row
    response.headers["Cache-Control"] = PUBLIC_CATALOG_CACHE_CONTROL
    return _product_payload(db, product, include_reviews=True, category=category, seller=seller)


@router.post("/cart/items", status_code=status.HTTP_201_CREATED)
def add_shopping_cart_item(payload: AddShoppingCartItemRequest, db: Session = Depends(get_session)):
    cart = _get_guest_cart(db, payload.cart_id, payload.guest_token)
    product = db.get(RecommerceProduct, payload.product_id)
    if product is None or product.status != "active":
        raise HTTPException(status_code=404, detail="Product not found")
    item = db.execute(select(RecommerceCartItem).where(
        RecommerceCartItem.cart_id == cart.id,
        RecommerceCartItem.product_id == product.id,
    )).scalar_one_or_none()
    next_quantity = payload.quantity + (item.quantity if item else 0)
    if next_quantity > product.stock_quantity - product.reserved_quantity:
        raise HTTPException(status_code=409, detail="Insufficient stock")
    if item:
        item.quantity = next_quantity
    else:
        item = RecommerceCartItem(cart_id=cart.id, product_id=product.id, quantity=payload.quantity)
        db.add(item)
    db.commit()
    return {"cart_id": str(cart.id), "product_id": str(product.id), "quantity": next_quantity}


@router.get("/cart")
def get_shopping_cart(cart_id: uuid.UUID, guest_token: str = Query(min_length=16), db: Session = Depends(get_session)):
    cart = _get_guest_cart(db, cart_id, guest_token)
    rows = db.execute(select(RecommerceCartItem).where(RecommerceCartItem.cart_id == cart.id)).scalars().all()
    if not rows:
        return {"items": [], "count": 0}
    product_ids = [row.product_id for row in rows]
    active_products = db.execute(
        select(RecommerceProduct).where(
            RecommerceProduct.id.in_(product_ids),
            RecommerceProduct.status == "active",
        )
    ).scalars().all()
    payload_by_id = {item["id"]: item for item in _product_payloads_bulk(db, active_products)}
    items = []
    for row in rows:
        product_payload = payload_by_id.get(str(row.product_id))
        if product_payload is not None:
            items.append({"product": product_payload, "quantity": row.quantity})
    return {"items": items, "count": sum(item["quantity"] for item in items)}


@router.patch("/cart/items/{product_id}")
def update_shopping_cart_item(product_id: uuid.UUID, payload: ShoppingCartItemUpdate, cart_id: uuid.UUID = Query(...), db: Session = Depends(get_session)):
    cart = _get_guest_cart(db, cart_id, payload.guest_token)
    item = db.execute(select(RecommerceCartItem).where(
        RecommerceCartItem.cart_id == cart.id,
        RecommerceCartItem.product_id == product_id,
    )).scalar_one_or_none()
    if item is None:
        raise HTTPException(status_code=404, detail="Cart item not found")
    if payload.quantity == 0:
        db.delete(item)
    else:
        product = db.get(RecommerceProduct, product_id)
        if product is None or payload.quantity > product.stock_quantity - product.reserved_quantity:
            raise HTTPException(status_code=409, detail="Insufficient stock")
        item.quantity = payload.quantity
    db.commit()
    return {"product_id": str(product_id), "quantity": payload.quantity}


@router.delete("/cart/items/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_shopping_cart_item(product_id: uuid.UUID, cart_id: uuid.UUID = Query(...), guest_token: str = Query(min_length=16), db: Session = Depends(get_session)):
    cart = _get_guest_cart(db, cart_id, guest_token)
    item = db.execute(select(RecommerceCartItem).where(
        RecommerceCartItem.cart_id == cart.id,
        RecommerceCartItem.product_id == product_id,
    )).scalar_one_or_none()
    if item:
        db.delete(item)
        db.commit()
    return None


@router.post("/checkout", status_code=status.HTTP_201_CREATED)
def shopping_checkout(payload: ShoppingCheckoutRequest, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    cart = _get_guest_cart(db, payload.cart_id, payload.guest_token, for_update=True)
    items_query = select(RecommerceCartItem).where(RecommerceCartItem.cart_id == cart.id)
    selected_ids = payload.selected_product_ids
    if selected_ids is not None:
        selected_ids = list(dict.fromkeys(selected_ids))
        if not selected_ids:
            raise HTTPException(status_code=400, detail="Select at least one cart item")
        items_query = items_query.where(RecommerceCartItem.product_id.in_(selected_ids))
    items = db.execute(items_query.order_by(RecommerceCartItem.product_id).with_for_update()).scalars().all()
    if not items:
        raise HTTPException(status_code=400, detail="Shopping cart is empty")
    if selected_ids is not None and len(items) != len(selected_ids):
        raise HTTPException(status_code=400, detail="One or more selected products are not in this cart")

    try:
        now = datetime.now(timezone.utc)
        products: list[tuple[RecommerceCartItem, RecommerceProduct]] = []
        subtotal = 0
        for item in items:
            product = db.execute(select(RecommerceProduct).where(RecommerceProduct.id == item.product_id).with_for_update()).scalar_one_or_none()
            if product is None or product.status != "active":
                raise HTTPException(status_code=409, detail="A product is no longer available")
            if item.quantity > product.stock_quantity - product.reserved_quantity:
                raise HTTPException(status_code=409, detail=f"Insufficient stock for {product.title}")
            product.reserved_quantity += item.quantity
            subtotal += product.price_minor * item.quantity
            products.append((item, product))

        shipping_minor = calculate_shipping_minor(subtotal)
        order = RecommerceOrder(
            order_number=f"H2H-RC-{now.strftime('%Y%m%d')}-{secrets.token_hex(4).upper()}",
            buyer_user_id=current.user.id,
            status="awaiting_payment",
            payment_status="unpaid",
            payment_method=payload.payment_method,
            currency_code="VND",
            subtotal_minor=subtotal,
            shipping_minor=shipping_minor,
            total_minor=subtotal + shipping_minor,
            shipping_address_snapshot=payload.shipping_address,
            payment_due_at=now + timedelta(minutes=30),
        )
        db.add(order)
        db.flush()
        for item, product in products:
            db.add(RecommerceOrderItem(
                order_id=order.id,
                product_id=product.id,
                product_title_snapshot=product.title,
                condition_snapshot=product.condition_code,
                unit_price_minor=product.price_minor,
                quantity=item.quantity,
                line_total_minor=product.price_minor * item.quantity,
            ))
            db.delete(item)
        attempt = PaymentAttempt(
            recommerce_order_id=order.id,
            attempt_number=1,
            provider_code="SIMULATED",
            status="created",
            amount_minor=order.total_minor,
            currency_code="VND",
            idempotency_key=f"h2h-recommerce-{order.id}-1",
        )
        db.add(attempt)
        db.commit()
        db.refresh(order)
        db.refresh(attempt)
        return {
            "order_id": str(order.id), "order_number": order.order_number,
            "status": order.status, "payment_status": order.payment_status,
            "payment_method": order.payment_method, "total_minor": order.total_minor,
            "subtotal_minor": order.subtotal_minor, "shipping_minor": order.shipping_minor,
            "currency_code": order.currency_code, "payment_attempt_id": str(attempt.id),
        }
    except HTTPException:
        db.rollback()
        raise


@router.post("/orders/{order_id}/confirm")
def confirm_shopping_order(order_id: uuid.UUID, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    order = db.execute(select(RecommerceOrder).where(RecommerceOrder.id == order_id).with_for_update()).scalar_one_or_none()
    if order is None or order.buyer_user_id != current.user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.payment_status in {"paid", "due_on_delivery"}:
        return {"order_id": str(order.id), "order_status": order.status, "payment_status": order.payment_status, "idempotent": True}
    if order.status != "awaiting_payment":
        raise HTTPException(status_code=409, detail="Order cannot be confirmed")
    if order.payment_method == "wallet":
        raise HTTPException(status_code=409, detail="Wallet orders must be paid via /pay-wallet")
    if order.payment_due_at is not None:
        due = order.payment_due_at if order.payment_due_at.tzinfo else order.payment_due_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > due:
            raise HTTPException(status_code=409, detail="Order payment window has expired")
    attempt = db.execute(
        select(PaymentAttempt)
        .where(PaymentAttempt.recommerce_order_id == order.id)
        .order_by(PaymentAttempt.attempt_number.desc())
        .with_for_update()
    ).scalars().first()
    items = db.execute(
        select(RecommerceOrderItem)
        .where(RecommerceOrderItem.order_id == order.id)
        .order_by(RecommerceOrderItem.product_id)
    ).scalars().all()
    for item in items:
        product = db.execute(select(RecommerceProduct).where(RecommerceProduct.id == item.product_id).with_for_update()).scalar_one()
        if product.reserved_quantity < item.quantity or product.stock_quantity < item.quantity:
            raise HTTPException(status_code=409, detail="Reservation no longer valid")
        product.reserved_quantity -= item.quantity
        product.stock_quantity -= item.quantity
    if order.payment_method == "cod":
        order.status = "confirmed"
        order.payment_status = "due_on_delivery"
        if attempt:
            attempt.status = "pending"
    else:
        order.status = "paid"
        order.payment_status = "paid"
        order.paid_at = datetime.now(timezone.utc)
        if attempt:
            attempt.status = "succeeded"
            attempt.confirmed_at = order.paid_at
    db.commit()
    return {"order_id": str(order.id), "order_number": order.order_number, "order_status": order.status, "payment_status": order.payment_status, "payment_method": order.payment_method}


@router.post("/orders/{order_id}/pay-wallet")
def pay_shopping_order_with_wallet(order_id: uuid.UUID, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    order = db.execute(select(RecommerceOrder).where(RecommerceOrder.id == order_id).with_for_update()).scalar_one_or_none()
    if order is None or order.buyer_user_id != current.user.id:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.payment_status == "paid" and order.status == "paid":
        return {"order_id": str(order.id), "order_number": order.order_number, "order_status": order.status, "payment_status": order.payment_status, "idempotent": True}
    if order.status != "awaiting_payment":
        raise HTTPException(status_code=409, detail="Order cannot be paid with wallet")
    if order.payment_due_at is not None:
        due = order.payment_due_at if order.payment_due_at.tzinfo else order.payment_due_at.replace(tzinfo=timezone.utc)
        if datetime.now(timezone.utc) > due:
            raise HTTPException(status_code=409, detail="Order payment window has expired")

    items = db.execute(
        select(RecommerceOrderItem)
        .where(RecommerceOrderItem.order_id == order.id)
        .order_by(RecommerceOrderItem.product_id)
    ).scalars().all()
    debit(
        db,
        current.user.id,
        order.total_minor,
        transaction_type="purchase",
        description=f"Thanh toán đơn đồ cũ {order.order_number}",
        reference_type="recommerce_order",
        reference_id=order.id,
    )
    for item in items:
        product = db.execute(select(RecommerceProduct).where(RecommerceProduct.id == item.product_id).with_for_update()).scalar_one()
        if product.reserved_quantity < item.quantity or product.stock_quantity < item.quantity:
            raise HTTPException(status_code=409, detail="Reservation no longer valid")
        product.reserved_quantity -= item.quantity
        product.stock_quantity -= item.quantity
    attempt = db.execute(
        select(PaymentAttempt)
        .where(PaymentAttempt.recommerce_order_id == order.id)
        .order_by(PaymentAttempt.attempt_number.desc())
        .with_for_update()
    ).scalars().first()
    order.status = "paid"
    order.payment_status = "paid"
    order.paid_at = datetime.now(timezone.utc)
    if attempt:
        attempt.status = "succeeded"
        attempt.confirmed_at = order.paid_at
    db.commit()
    return {"order_id": str(order.id), "order_number": order.order_number, "order_status": order.status, "payment_status": order.payment_status, "payment_method": "wallet"}


@router.post("/direct-checkout", status_code=status.HTTP_201_CREATED)
def direct_checkout_shopping(
    payload: DirectShoppingCheckoutRequest,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    """Atomic 1-request C2C Marketplace checkout + payment/COD confirmation safe across serverless instances."""
    qty_by_product: dict[uuid.UUID, int] = {}
    for row in payload.items:
        qty_by_product[row.product_id] = qty_by_product.get(row.product_id, 0) + row.quantity

    try:
        now = datetime.now(timezone.utc)
        subtotal = 0
        locked_products: list[tuple[RecommerceProduct, int]] = []

        for product_id in sorted(qty_by_product.keys(), key=str):
            qty = qty_by_product[product_id]
            product = db.execute(
                select(RecommerceProduct).where(RecommerceProduct.id == product_id).with_for_update()
            ).scalar_one_or_none()
            if product is None or product.status != "active":
                raise HTTPException(status_code=409, detail="Một sản phẩm trên sàn đồ cũ không còn khả dụng")
            if qty > product.stock_quantity - product.reserved_quantity:
                raise HTTPException(status_code=409, detail=f"Số lượng tồn kho không đủ cho {product.title}")
            subtotal += product.price_minor * qty
            locked_products.append((product, qty))

        shipping_minor = calculate_shipping_minor(subtotal)
        total_minor = subtotal + shipping_minor

        if payload.payment_method == "cod":
            order_status = "confirmed"
            payment_status = "due_on_delivery"
            attempt_status = "pending"
            paid_at = None
        else:
            order_status = "paid"
            payment_status = "paid"
            attempt_status = "succeeded"
            paid_at = now

        order = RecommerceOrder(
            order_number=f"H2H-RC-{now.strftime('%Y%m%d')}-{secrets.token_hex(4).upper()}",
            buyer_user_id=current.user.id,
            status=order_status,
            payment_status=payment_status,
            payment_method=payload.payment_method,
            currency_code="VND",
            subtotal_minor=subtotal,
            shipping_minor=shipping_minor,
            total_minor=total_minor,
            shipping_address_snapshot=payload.shipping_address,
            payment_due_at=now + timedelta(minutes=30),
            paid_at=paid_at,
        )
        db.add(order)
        db.flush()

        if payload.payment_method == "wallet":
            debit(
                db,
                current.user.id,
                total_minor,
                transaction_type="purchase",
                description=f"Thanh toán đơn đồ cũ {order.order_number}",
                reference_type="recommerce_order",
                reference_id=order.id,
            )

        for product, qty in locked_products:
            db.add(RecommerceOrderItem(
                order_id=order.id,
                product_id=product.id,
                product_title_snapshot=product.title,
                condition_snapshot=product.condition_code,
                unit_price_minor=product.price_minor,
                quantity=qty,
                line_total_minor=product.price_minor * qty,
            ))
            product.stock_quantity -= qty

        attempt = PaymentAttempt(
            recommerce_order_id=order.id,
            attempt_number=1,
            provider_code="WALLET" if payload.payment_method == "wallet" else "SIMULATED",
            status=attempt_status,
            confirmed_at=paid_at,
            amount_minor=total_minor,
            currency_code="VND",
            idempotency_key=f"h2h-recommerce-{order.id}-1",
        )
        db.add(attempt)
        db.commit()
        return {
            "order_id": str(order.id),
            "order_number": order.order_number,
            "order_status": order.status,
            "status": order.status,
            "payment_status": order.payment_status,
            "payment_method": order.payment_method,
            "subtotal_minor": order.subtotal_minor,
            "shipping_minor": order.shipping_minor,
            "total_minor": order.total_minor,
            "currency_code": order.currency_code,
            "payment_attempt_id": str(attempt.id),
        }
    except HTTPException:
        db.rollback()
        raise


@router.get("/products/{product_id}/reviews")
def list_product_reviews(
    product_id: uuid.UUID,
    response: Response,
    stars: int | None = Query(default=None, ge=1, le=5),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_session),
):
    exists_id = db.execute(
        select(RecommerceProduct.id).where(RecommerceProduct.id == product_id)
    ).scalar_one_or_none()
    if exists_id is None:
        raise HTTPException(status_code=404, detail="Product not found")
    response.headers["Cache-Control"] = PUBLIC_CATALOG_CACHE_CONTROL
    count_rows = db.execute(
        select(RecommerceReview.stars, func.count(RecommerceReview.id))
        .where(RecommerceReview.product_id == product_id)
        .group_by(RecommerceReview.stars)
    ).all()
    counts = {int(star): int(cnt) for star, cnt in count_rows}
    total_count = sum(counts.values())
    weighted_sum = sum(star * cnt for star, cnt in counts.items())
    average = round(weighted_sum / total_count, 1) if total_count > 0 else 0.0
    filtered_count = counts.get(stars, 0) if stars is not None else total_count
    query = (
        select(RecommerceReview, User.display_name)
        .join(User, User.id == RecommerceReview.buyer_user_id)
        .where(RecommerceReview.product_id == product_id)
    )
    if stars is not None:
        query = query.where(RecommerceReview.stars == stars)
    rows = db.execute(query.order_by(RecommerceReview.created_at.desc()).limit(limit).offset(offset)).all()
    return {
        "average": average,
        "count": total_count,
        "filtered_count": filtered_count,
        "stars": stars,
        "star_counts": {str(star): cnt for star, cnt in counts.items()},
        "items": [
            {"id": str(review.id), "stars": review.stars, "comment": review.comment, "buyer_name": name, "created_at": review.created_at.isoformat()}
            for review, name in rows
        ],
    }


@router.post("/products/{product_id}/reviews", status_code=status.HTTP_201_CREATED)
def create_product_review(product_id: uuid.UUID, payload: ReviewRequest, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    product = db.get(RecommerceProduct, product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    purchased = db.execute(select(RecommerceOrderItem)
        .join(RecommerceOrder, RecommerceOrder.id == RecommerceOrderItem.order_id)
        .where(RecommerceOrderItem.product_id == product.id, RecommerceOrder.buyer_user_id == current.user.id,
            or_(
                RecommerceOrder.payment_status == "paid",
                RecommerceOrder.status.in_(["shipped", "delivered", "completed"]),
            ))
        .order_by(RecommerceOrder.created_at.desc())).scalars().first()
    if purchased is None:
        raise HTTPException(status_code=403, detail="Only verified buyers can review this product")
    cleaned_comment = payload.comment.strip()
    if len(cleaned_comment) < 2:
        raise HTTPException(status_code=422, detail="Review comment must contain at least 2 visible characters")
    review = RecommerceReview(product_id=product.id, buyer_user_id=current.user.id, order_item_id=purchased.id, stars=payload.stars, comment=cleaned_comment)
    db.add(review)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="You have already reviewed this product")
    db.refresh(review)
    return {"id": str(review.id), "stars": review.stars, "comment": review.comment, "created_at": review.created_at.isoformat()}
