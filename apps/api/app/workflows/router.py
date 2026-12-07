from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.cache import PUBLIC_STATIC_CACHE_CONTROL, get_cache
from app.core.reservations import release_expired_reservations
from app.db.models.auction import AuctionListing, ListingReview
from app.db.models.blindbox import BlindboxProduct, BlindboxSku, Category, ShopInventory, ShopOrder, ShopOrderItem
from app.db.models.identity import SellerProfile, User
from app.db.models.marketplace import RecommerceOrder
from app.db.models.operations import AuditEvent, Shipment
from app.db.session import get_session
from app.identity.auth import CurrentUser, get_current_user, require_role

router = APIRouter(prefix="/api/v1", tags=["workflows"])


class SellerOnboardingRequest(BaseModel):
    seller_name: str = Field(min_length=2, max_length=120)
    contact_preferences: str | None = None


class ListingRequest(BaseModel):
    category_id: uuid.UUID
    title: str = Field(min_length=5, max_length=240)
    description: str = Field(min_length=10)
    condition_code: str = Field(min_length=2, max_length=32)
    defects_disclosure: str | None = None
    included_items: str | None = None


class ReviewListingRequest(BaseModel):
    decision: str = Field(pattern="^(approved|changes_requested|rejected)$")
    reason: str = Field(min_length=3, max_length=200)


class StockAdjustmentRequest(BaseModel):
    quantity_delta: int
    reason: str = Field(min_length=3, max_length=200)


class ShipmentRequest(BaseModel):
    carrier_code: str = Field(min_length=2, max_length=60)
    tracking_number: str = Field(min_length=2, max_length=120)


@router.post("/seller/onboarding")
def seller_onboarding(payload: SellerOnboardingRequest, current=Depends(get_current_user), db: Session = Depends(get_session)):
    seller_name = payload.seller_name.strip()
    if len(seller_name) < 2:
        raise HTTPException(status_code=422, detail="Seller name must contain at least 2 visible characters")
    profile = db.execute(select(SellerProfile).where(SellerProfile.user_id == current.user.id)).scalar_one_or_none()
    if profile:
        raise HTTPException(status_code=409, detail="Seller profile already exists")
    profile = SellerProfile(
        user_id=current.user.id,
        seller_name=seller_name,
        onboarding_status="pending_review",
        contact_preferences=payload.contact_preferences,
        submitted_at=datetime.now(timezone.utc),
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return {"seller_profile_id": str(profile.id), "onboarding_status": profile.onboarding_status}


@router.post("/seller/listings")
def create_listing(payload: ListingRequest, current=Depends(get_current_user), db: Session = Depends(get_session)):
    seller = db.execute(select(SellerProfile).where(SellerProfile.user_id == current.user.id)).scalar_one_or_none()
    if seller is None:
        raise HTTPException(status_code=404, detail="Seller profile not found")
    if seller.onboarding_status != "active":
        raise HTTPException(status_code=403, detail="Seller onboarding is not active")
    category = db.get(Category, payload.category_id)
    if category is None or not category.is_active:
        raise HTTPException(status_code=404, detail="Category not found")
    title = payload.title.strip()
    description = payload.description.strip()
    condition_code = payload.condition_code.strip()
    if len(title) < 5 or len(description) < 10 or len(condition_code) < 2:
        raise HTTPException(status_code=422, detail="Listing title, description, and condition cannot be blank")
    listing = AuctionListing(
        seller_profile_id=seller.id,
        category_id=payload.category_id,
        title=title,
        description=description,
        condition_code=condition_code,
        defects_disclosure=payload.defects_disclosure,
        included_items=payload.included_items,
        status="draft",
        moderation_status="pending_review",
        submitted_at=datetime.now(timezone.utc),
    )
    db.add(listing)
    db.commit()
    db.refresh(listing)
    return {"listing_id": str(listing.id), "moderation_status": listing.moderation_status}


@router.get("/seller/listings")
def my_listings(current=Depends(get_current_user), db: Session = Depends(get_session)):
    seller = db.execute(select(SellerProfile).where(SellerProfile.user_id == current.user.id)).scalar_one_or_none()
    if seller is None:
        return {"items": []}
    listings = db.execute(select(AuctionListing).where(AuctionListing.seller_profile_id == seller.id).order_by(AuctionListing.created_at.desc())).scalars().all()
    return {"items": [{"id": str(x.id), "title": x.title, "status": x.status, "moderation_status": x.moderation_status} for x in listings]}


@router.post("/moderation/listings/{listing_id}/review")
def review_listing(listing_id: uuid.UUID, payload: ReviewListingRequest, current: CurrentUser = Depends(require_role("MODERATOR", "ADMIN")), db: Session = Depends(get_session)):
    listing = db.get(AuctionListing, listing_id)
    if listing is None:
        raise HTTPException(status_code=404, detail="Listing not found")
    now = datetime.now(timezone.utc)
    previous_status = listing.moderation_status
    listing.moderation_status = payload.decision
    if payload.decision == "approved":
        listing.status = "active"
        listing.approved_at = now
    elif payload.decision == "rejected":
        listing.status = "rejected"
    listing.updated_at = now
    latest_revision = db.execute(
        select(func.coalesce(func.max(ListingReview.revision_number), 0))
        .where(ListingReview.listing_id == listing.id)
    ).scalar_one()
    db.add(ListingReview(
        listing_id=listing.id,
        reviewer_user_id=current.user.id,
        decision=payload.decision,
        reason=payload.reason,
        revision_number=int(latest_revision) + 1,
        decided_at=now,
    ))
    db.add(AuditEvent(
        actor_user_id=current.user.id,
        action_code="AUCTION_LISTING_REVIEW",
        entity_type="auction_listing",
        entity_id=listing.id,
        before_data={"moderation_status": previous_status},
        after_data={"moderation_status": payload.decision},
        reason=payload.reason,
        occurred_at=now,
    ))
    db.commit()
    return {"listing_id": str(listing.id), "moderation_status": listing.moderation_status}


@router.post("/shop/inventory/{sku_id}/adjust")
def adjust_inventory(sku_id: uuid.UUID, payload: StockAdjustmentRequest, current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN")), db: Session = Depends(get_session)):
    if payload.quantity_delta == 0:
        raise HTTPException(status_code=422, detail="quantity_delta must not be zero")
    sku = db.get(BlindboxSku, sku_id)
    if sku is None:
        raise HTTPException(status_code=404, detail="SKU not found")
    inventory = db.execute(select(ShopInventory).where(ShopInventory.sku_id == sku_id).with_for_update()).scalar_one_or_none()
    if inventory is None:
        raise HTTPException(status_code=404, detail="Inventory record not found")
    new_on_hand = inventory.on_hand_qty + payload.quantity_delta
    if new_on_hand < inventory.reserved_qty:
        raise HTTPException(status_code=409, detail="Adjustment would be below reserved stock")
    inventory.on_hand_qty = new_on_hand
    inventory.version += 1
    db.add(AuditEvent(
        actor_user_id=current.user.id,
        action_code="SHOP_INVENTORY_ADJUST",
        entity_type="blindbox_sku",
        entity_id=sku.id,
        before_data={"on_hand_qty": new_on_hand - payload.quantity_delta},
        after_data={"on_hand_qty": new_on_hand},
        reason=payload.reason,
    ))
    db.commit()
    get_cache().delete_prefix("blindbox:catalog:")
    return {"sku_id": str(sku.id), "on_hand_qty": inventory.on_hand_qty, "available_qty": inventory.on_hand_qty - inventory.reserved_qty}


def _iso_utc(value: datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc).isoformat()
    return value.astimezone(timezone.utc).isoformat()


def _serialize_shop_orders_bulk(db: Session, orders: list[ShopOrder]) -> list[dict[str, object]]:
    if not orders:
        return []
    order_ids = [order.id for order in orders]
    buyer_ids = list({order.buyer_user_id for order in orders})

    buyers = {
        user.id: user
        for user in db.execute(select(User).where(User.id.in_(buyer_ids))).scalars().all()
    } if buyer_ids else {}

    order_items_map: dict[uuid.UUID, list[dict[str, object]]] = {oid: [] for oid in order_ids}
    for item in db.execute(
        select(ShopOrderItem).where(ShopOrderItem.shop_order_id.in_(order_ids))
    ).scalars().all():
        order_items_map[item.shop_order_id].append({
            "sku_id": str(item.sku_id),
            "sku_code": item.sku_code_snapshot,
            "title": item.product_title_snapshot,
            "unit_price_minor": int(item.unit_price_minor),
            "quantity": int(item.quantity),
            "line_total_minor": int(item.line_total_minor),
        })

    shipments_map = {
        shipment.shop_order_id: shipment
        for shipment in db.execute(
            select(Shipment).where(Shipment.shop_order_id.in_(order_ids))
        ).scalars().all()
        if shipment.shop_order_id is not None
    }

    output: list[dict[str, object]] = []
    for order in orders:
        buyer = buyers.get(order.buyer_user_id)
        shipment = shipments_map.get(order.id)
        line_items = order_items_map.get(order.id, [])
        output.append({
            "id": str(order.id),
            "order_number": order.order_number,
            "status": order.status,
            "payment_status": order.payment_status,
            "currency_code": order.currency_code,
            "subtotal_minor": int(order.subtotal_minor),
            "shipping_minor": int(order.shipping_minor),
            "discount_minor": int(order.discount_minor),
            "total_minor": int(order.total_minor),
            "buyer_id": str(order.buyer_user_id),
            "buyer_name": buyer.display_name if buyer else "Khách hàng H²H",
            "buyer_email": buyer.email_normalized if buyer else None,
            "shipping_address": order.shipping_address_snapshot,
            "item_count": sum(int(i["quantity"]) for i in line_items),
            "items": line_items,
            "shipment": (
                {
                    "shipment_id": str(shipment.id),
                    "carrier_code": shipment.carrier_code,
                    "tracking_number": shipment.tracking_number,
                    "status": shipment.status,
                }
                if shipment
                else None
            ),
            "placed_at": _iso_utc(order.placed_at),
            "created_at": _iso_utc(order.created_at),
        })
    return output


@router.get("/shop/orders")
def shop_operator_orders(current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN")), db: Session = Depends(get_session)):
    orders = db.execute(select(ShopOrder).order_by(ShopOrder.placed_at.desc(), ShopOrder.created_at.desc()).limit(100)).scalars().all()
    return {"items": _serialize_shop_orders_bulk(db, orders)}


@router.get("/categories")
def list_categories(response: Response, db: Session = Depends(get_session)):
    response.headers["Cache-Control"] = PUBLIC_STATIC_CACHE_CONTROL
    categories = db.execute(
        select(Category).where(Category.is_active == True).order_by(Category.name)
    ).scalars().all()
    return {"items": [{"id": str(x.id), "name": x.name, "slug": x.slug} for x in categories]}


@router.get("/buyer/orders")
def buyer_orders(current=Depends(get_current_user), db: Session = Depends(get_session)):
    orders = db.execute(
        select(ShopOrder)
        .where(ShopOrder.buyer_user_id == current.user.id)
        .order_by(ShopOrder.created_at.desc())
        .limit(100)
    ).scalars().all()
    return {"items": [{
        "id": str(x.id), "order_number": x.order_number, "status": x.status,
        "payment_status": x.payment_status, "total_minor": x.total_minor,
        "currency_code": x.currency_code,
    } for x in orders]}


@router.get("/moderation/listings")
def moderation_queue(current: CurrentUser = Depends(require_role("MODERATOR", "ADMIN")), db: Session = Depends(get_session)):
    listings = db.execute(
        select(AuctionListing)
        .where(AuctionListing.moderation_status == "pending_review")
        .order_by(AuctionListing.submitted_at.desc())
        .limit(100)
    ).scalars().all()
    return {"items": [{
        "id": str(x.id), "title": x.title, "description": x.description,
        "condition_code": x.condition_code, "defects_disclosure": x.defects_disclosure,
        "moderation_status": x.moderation_status,
    } for x in listings]}


@router.get("/shop/inventory")
def shop_inventory(current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN")), db: Session = Depends(get_session)):
    rows = db.execute(
        select(BlindboxSku, ShopInventory, BlindboxProduct)
        .join(BlindboxProduct, BlindboxProduct.id == BlindboxSku.product_id)
        .outerjoin(ShopInventory, ShopInventory.sku_id == BlindboxSku.id)
        .order_by(BlindboxSku.sku_code)
    ).all()
    items = []
    for sku, inventory, product in rows:
        on_hand = int(inventory.on_hand_qty) if inventory else 0
        reserved = int(inventory.reserved_qty) if inventory else 0
        available = max(on_hand - reserved, 0)
        stock_status = "critical" if available <= 2 else ("low" if available <= 5 else "healthy")
        disclosure = product.randomness_disclosure if isinstance(product.randomness_disclosure, dict) else {}
        image_url = disclosure.get("image_url") if isinstance(disclosure.get("image_url"), str) else None
        items.append({
            "sku_id": str(sku.id),
            "sku_code": sku.sku_code,
            "product_id": str(product.id),
            "product_title": product.title,
            "variant_label": sku.variant_label,
            "price_minor": int(sku.price_minor),
            "currency_code": sku.currency_code,
            "status": sku.status,
            "stock_status": stock_status,
            "on_hand_qty": on_hand,
            "reserved_qty": reserved,
            "available_qty": available,
            "image_url": image_url,
        })
    return {"items": items}


@router.post("/shop/orders/{order_id}/shipment")
def create_shop_shipment(order_id: uuid.UUID, payload: ShipmentRequest, current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN")), db: Session = Depends(get_session)):
    carrier_code = payload.carrier_code.strip()
    tracking_number = payload.tracking_number.strip()
    if len(carrier_code) < 2 or len(tracking_number) < 2:
        raise HTTPException(status_code=422, detail="Carrier code and tracking number cannot be blank")
    order = db.execute(select(ShopOrder).where(ShopOrder.id == order_id).with_for_update()).scalar_one_or_none()
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found")
    if order.status not in ("paid", "processing", "confirmed"):
        raise HTTPException(status_code=409, detail="Order is not ready for shipment")
    existing = db.execute(select(Shipment).where(Shipment.shop_order_id == order.id)).scalar_one_or_none()
    if existing:
        return {"shipment_id": str(existing.id), "tracking_number": existing.tracking_number, "status": existing.status, "idempotent": True}
    previous_status = order.status
    shipment = Shipment(
        shop_order_id=order.id,
        fulfillment_type="SHOP",
        carrier_code=carrier_code,
        tracking_number=tracking_number,
        status="ready_to_ship",
        shipping_fee_minor=order.shipping_minor,
        currency_code=order.currency_code,
    )
    db.add(shipment)
    order.status = "ready_to_ship"
    db.add(AuditEvent(
        actor_user_id=current.user.id,
        action_code="SHOP_SHIPMENT_CREATE",
        entity_type="shop_order",
        entity_id=order.id,
        before_data={"status": previous_status},
        after_data={"status": "ready_to_ship", "carrier_code": carrier_code, "tracking_number": tracking_number},
        reason=f"Tạo vận đơn {tracking_number} qua {carrier_code} cho đơn {order.order_number}",
        occurred_at=datetime.now(timezone.utc),
    ))
    db.commit()
    db.refresh(shipment)
    return {"shipment_id": str(shipment.id), "tracking_number": shipment.tracking_number, "status": shipment.status, "idempotent": False}


@router.get("/buyer/recommerce-orders", summary="List current buyer's secondhand marketplace orders")
def buyer_recommerce_orders(current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    orders = db.execute(
        select(RecommerceOrder)
        .where(RecommerceOrder.buyer_user_id == current.user.id)
        .order_by(RecommerceOrder.created_at.desc())
        .limit(100)
    ).scalars().all()
    return {
        "items": [
            {
                "id": str(x.id),
                "order_number": x.order_number,
                "status": x.status,
                "payment_status": x.payment_status,
                "payment_method": x.payment_method,
                "subtotal_minor": x.subtotal_minor,
                "shipping_minor": x.shipping_minor,
                "total_minor": x.total_minor,
                "currency_code": x.currency_code,
                "created_at": x.created_at.isoformat(),
            }
            for x in orders
        ]
    }


@router.get("/shop/recommerce-orders", summary="List secondhand marketplace orders for operations")
def shop_recommerce_orders(current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN")), db: Session = Depends(get_session)):
    orders = db.execute(
        select(RecommerceOrder).order_by(RecommerceOrder.created_at.desc()).limit(100)
    ).scalars().all()
    return {
        "items": [
            {
                "id": str(x.id),
                "order_number": x.order_number,
                "status": x.status,
                "payment_status": x.payment_status,
                "payment_method": x.payment_method,
                "total_minor": x.total_minor,
                "currency_code": x.currency_code,
                "created_at": x.created_at.isoformat(),
            }
            for x in orders
        ]
    }


@router.post("/admin/maintenance/release-expired-reservations", summary="Release expired unpaid stock reservations")
def trigger_release_expired_reservations(
    current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN")),
    db: Session = Depends(get_session),
):
    summary = release_expired_reservations(db)
    released_total = int(summary.get("shop_units_released", 0)) + int(summary.get("recommerce_units_released", 0))
    db.add(AuditEvent(
        actor_user_id=current.user.id,
        action_code="RESERVATION_SWEEP",
        entity_type="system",
        after_data=summary,
        reason=f"Giải phóng giữ chỗ hết hạn: {released_total} sản phẩm được hoàn về kho",
        occurred_at=datetime.now(timezone.utc),
    ))
    db.commit()
    return {"status": "ok", **summary}
