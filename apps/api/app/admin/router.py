from __future__ import annotations

import uuid
from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query
from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session

from app.db.models.auction import (
    AuctionListing,
    AuctionOrder,
    AuctionSession,
    Bid,
    ListingImage,
    ListingReview,
)
from app.db.models.blindbox import (
    BlindboxProduct,
    BlindboxSku,
    Category,
    ShopInventory,
    ShopOrder,
    ShopOrderItem,
)
from app.db.models.identity import Role, SellerProfile, User, UserRole
from app.db.models.marketplace import (
    AuctionRoom,
    AuctionRoomLot,
    AuctionRoomParticipant,
    RecommerceOrder,
    RecommerceOrderItem,
    RecommerceProduct,
    RecommerceReview,
)
from app.db.models.operations import AuditEvent, Shipment
from app.db.models.storefront import (
    JournalComment,
    JournalPost,
    JournalPostLike,
    JournalSubscription,
    SessionPass,
    UserWallet,
)
from app.db.session import get_session
from app.identity.auth import CurrentUser, require_role

router = APIRouter(prefix="/api/v1", tags=["admin"])


CONDITION_GRADE_MAP: dict[str, tuple[str, float, int]] = {
    "new": ("Mới 10/10", 10.0, 0),
    "used_like_new": ("Cond 9.5/10", 9.5, 1),
    "used_good": ("Cond 9/10", 9.0, 2),
    "used_85": ("Cond 8.5/10", 8.5, 3),
    "used_fair": ("Cond 8/10", 8.0, 4),
    "upcycled": ("Upcycled", 9.0, 5),
    "used_poor": ("Cond 7/10", 7.0, 6),
}

DECREE_117_C2C_TAX_RATE = 0.015
EXCLUDED_GMV_STATUSES = ("cancelled", "expired")
LOW_STOCK_THRESHOLD = 5
CRITICAL_STOCK_THRESHOLD = 2


def _iso_utc(value: datetime | None) -> str | None:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc).isoformat()
    return value.astimezone(timezone.utc).isoformat()


def _condition_grade(code: str | None) -> str:
    if not code:
        return "Cond 9/10"
    entry = CONDITION_GRADE_MAP.get(code)
    return entry[0] if entry else code


def _primary_role(roles: list[str]) -> str:
    if "ADMIN" in roles:
        return "ADMIN"
    if "SHOP_OPERATOR" in roles:
        return "SHOP_OPERATOR"
    if "MODERATOR" in roles:
        return "MODERATOR"
    return roles[0] if roles else "MEMBER"


def _stock_health(available_qty: int) -> str:
    if available_qty <= CRITICAL_STOCK_THRESHOLD:
        return "critical"
    if available_qty <= LOW_STOCK_THRESHOLD:
        return "low"
    return "healthy"


# ---------------------------------------------------------------------------
# Existing RBAC authorization checks (kept 100% backwards-compatible)
# ---------------------------------------------------------------------------


@router.get("/shop/authorization-check")
def shop_authorization(current: CurrentUser = Depends(require_role("SHOP_OPERATOR", "ADMIN"))):
    return {"authorized": True, "area": "SHOP_OPERATOR", "user_id": str(current.user.id), "roles": current.roles}


@router.get("/moderation/authorization-check")
def moderation_authorization(current: CurrentUser = Depends(require_role("MODERATOR", "ADMIN"))):
    return {"authorized": True, "area": "MODERATOR", "user_id": str(current.user.id), "roles": current.roles}


@router.get("/admin/authorization-check")
def admin_authorization(current: CurrentUser = Depends(require_role("ADMIN"))):
    return {"authorized": True, "area": "ADMIN", "user_id": str(current.user.id), "roles": current.roles}


# ---------------------------------------------------------------------------
# Role-aware Operations & Analytics Overview
# ---------------------------------------------------------------------------


@router.get("/admin/overview", summary="Role-aware operations overview KPIs and charts")
def admin_overview(
    current: CurrentUser = Depends(require_role("ADMIN", "SHOP_OPERATOR", "MODERATOR")),
    db: Session = Depends(get_session),
):
    roles = list(current.roles)
    is_admin = "ADMIN" in roles
    can_shop = is_admin or "SHOP_OPERATOR" in roles

    # 1. Blindbox B2C orders & GMV
    bb_status_rows = db.execute(
        select(
            ShopOrder.status,
            func.count(ShopOrder.id),
            func.coalesce(func.sum(ShopOrder.total_minor), 0),
        ).group_by(ShopOrder.status)
    ).all()
    blindbox_orders = 0
    blindbox_ready_to_dispatch = 0
    blindbox_gmv_minor = 0
    status_counter: Counter[str] = Counter()
    for order_status, cnt, total_sum in bb_status_rows:
        cnt_int = int(cnt or 0)
        blindbox_orders += cnt_int
        status_counter[str(order_status)] += cnt_int
        if order_status in ("paid", "processing", "confirmed"):
            blindbox_ready_to_dispatch += cnt_int
        if order_status not in EXCLUDED_GMV_STATUSES:
            blindbox_gmv_minor += int(total_sum or 0)

    # 2. Marketplace C2C orders & GMV
    rc_status_rows = db.execute(
        select(
            RecommerceOrder.status,
            func.count(RecommerceOrder.id),
            func.coalesce(func.sum(RecommerceOrder.total_minor), 0),
        ).group_by(RecommerceOrder.status)
    ).all()
    marketplace_orders = 0
    marketplace_gmv_minor = 0
    for order_status, cnt, total_sum in rc_status_rows:
        cnt_int = int(cnt or 0)
        marketplace_orders += cnt_int
        status_counter[str(order_status)] += cnt_int
        if order_status not in EXCLUDED_GMV_STATUSES:
            marketplace_gmv_minor += int(total_sum or 0)

    # 3. Auction rooms, lots, bids & orders
    room_status_counts = dict(
        db.execute(
            select(AuctionRoom.status, func.count(AuctionRoom.id)).group_by(AuctionRoom.status)
        ).all()
    )
    auction_rooms_total = sum(int(v or 0) for v in room_status_counts.values())
    auction_rooms_live = int(room_status_counts.get("live", 0))

    lot_status_counts = dict(
        db.execute(
            select(AuctionRoomLot.status, func.count(AuctionRoomLot.id)).group_by(AuctionRoomLot.status)
        ).all()
    )
    auction_lots_total = sum(int(v or 0) for v in lot_status_counts.values())
    auction_lots_active = sum(
        int(cnt or 0)
        for lot_status, cnt in lot_status_counts.items()
        if lot_status in ("queued", "bidding", "awaiting_product_deposit")
    )

    # Combined single-round-trip scalar KPIs (bids, reviews, subscribers, and admin counts)
    scalar_cols = [
        select(func.count(Bid.id)).scalar_subquery(),
        select(func.avg(RecommerceReview.stars)).scalar_subquery(),
        select(func.count(RecommerceReview.id)).scalar_subquery(),
        select(func.count(JournalSubscription.id)).scalar_subquery(),
    ]
    if is_admin:
        scalar_cols.extend([
            select(func.count(User.id)).scalar_subquery(),
            select(func.count(AuditEvent.id)).scalar_subquery(),
        ])
    scalar_row = db.execute(select(*scalar_cols)).one()
    auction_bids_total = int(scalar_row[0] or 0)
    marketplace_avg_rating = round(float(scalar_row[1] or 0.0), 2)
    marketplace_review_count = int(scalar_row[2] or 0)
    journal_subscribers = int(scalar_row[3] or 0)
    total_users: int | None = int(scalar_row[4] or 0) if is_admin else None
    total_audit_events: int | None = int(scalar_row[5] or 0) if is_admin else None

    ao_status_rows = db.execute(
        select(
            AuctionOrder.status,
            func.count(AuctionOrder.id),
            func.coalesce(func.sum(AuctionOrder.total_due_minor), 0),
        ).group_by(AuctionOrder.status)
    ).all()
    auction_orders = 0
    auction_gmv_minor = 0
    for order_status, cnt, total_sum in ao_status_rows:
        cnt_int = int(cnt or 0)
        auction_orders += cnt_int
        status_counter[str(order_status)] += cnt_int
        if order_status not in EXCLUDED_GMV_STATUSES:
            auction_gmv_minor += int(total_sum or 0)

    combined_gmv_minor = blindbox_gmv_minor + marketplace_gmv_minor + auction_gmv_minor
    c2c_gmv_minor = marketplace_gmv_minor + auction_gmv_minor
    estimated_decree_117_tax_minor = round(c2c_gmv_minor * DECREE_117_C2C_TAX_RATE)

    # 4. Blindbox SKU stock levels (bulk single query)
    sku_rows = db.execute(
        select(BlindboxSku, ShopInventory, BlindboxProduct)
        .join(BlindboxProduct, BlindboxProduct.id == BlindboxSku.product_id)
        .outerjoin(ShopInventory, ShopInventory.sku_id == BlindboxSku.id)
        .where(BlindboxSku.status == "active")
        .order_by(BlindboxSku.sku_code)
    ).all()
    blindbox_sku_count = len(sku_rows)
    blindbox_units_on_hand = 0
    blindbox_units_reserved = 0
    blindbox_units_available = 0
    low_stock_sku_count = 0
    sku_stock_levels: list[dict[str, object]] = []
    for sku, inv, product in sku_rows:
        on_hand = int(inv.on_hand_qty) if inv else 0
        reserved = int(inv.reserved_qty) if inv else 0
        available = max(on_hand - reserved, 0)
        health = _stock_health(available)
        blindbox_units_on_hand += on_hand
        blindbox_units_reserved += reserved
        blindbox_units_available += available
        if available <= LOW_STOCK_THRESHOLD:
            low_stock_sku_count += 1
        if can_shop:
            sku_stock_levels.append({
                "sku_id": str(sku.id),
                "sku_code": sku.sku_code,
                "title": product.title,
                "variant": sku.variant_label,
                "stock": available,
                "on_hand_qty": on_hand,
                "reserved_qty": reserved,
                "available_qty": available,
                "price_minor": int(sku.price_minor),
                "status": health,
                "sku_status": sku.status,
            })

    # 5. C2C listings moderation breakdown
    listing_mod_counts = dict(
        db.execute(
            select(AuctionListing.moderation_status, func.count(AuctionListing.id))
            .group_by(AuctionListing.moderation_status)
        ).all()
    )
    listings_pending = int(listing_mod_counts.get("pending_review", 0))
    listings_approved = int(listing_mod_counts.get("approved", 0))
    listings_rejected = int(listing_mod_counts.get("rejected", 0))
    listings_changes_requested = int(listing_mod_counts.get("changes_requested", 0))

    # 6. Marketplace catalog by category, condition distribution & reviews
    category_rows = db.execute(
        select(
            Category.slug,
            Category.name,
            func.count(RecommerceProduct.id),
            func.coalesce(func.sum(RecommerceProduct.stock_quantity), 0),
            func.coalesce(func.avg(RecommerceProduct.price_minor), 0),
        )
        .outerjoin(
            RecommerceProduct,
            (RecommerceProduct.category_id == Category.id) & (RecommerceProduct.status == "active"),
        )
        .where(Category.is_active.is_(True))
        .group_by(Category.id, Category.slug, Category.name)
        .order_by(func.count(RecommerceProduct.id).desc(), Category.name.asc())
    ).all()
    inventory_by_category = [
        {
            "category_slug": str(slug),
            "category": str(name),
            "items": int(item_cnt or 0),
            "stock_units": int(stock_sum or 0),
            "avg_price_minor": int(round(float(avg_price or 0))),
        }
        for slug, name, item_cnt, stock_sum, avg_price in category_rows
    ]
    marketplace_items_active = sum(entry["items"] for entry in inventory_by_category)

    cond_rows = db.execute(
        select(RecommerceProduct.condition_code, func.count(RecommerceProduct.id))
        .where(RecommerceProduct.status == "active")
        .group_by(RecommerceProduct.condition_code)
    ).all()
    weighted_cond_total = 0.0
    weighted_cond_count = 0
    condition_entries: list[tuple[int, dict[str, object]]] = []
    for cond_code, cnt in cond_rows:
        cnt_int = int(cnt or 0)
        grade, score, order_key = CONDITION_GRADE_MAP.get(str(cond_code), (str(cond_code), 8.5, 99))
        weighted_cond_total += score * cnt_int
        weighted_cond_count += cnt_int
        condition_entries.append((
            order_key,
            {
                "condition_code": str(cond_code),
                "grade": grade,
                "count": cnt_int,
            },
        ))
    condition_entries.sort(key=lambda pair: pair[0])
    condition_distribution = [item for _, item in condition_entries]
    marketplace_avg_cond_score = (
        round(weighted_cond_total / weighted_cond_count, 2) if weighted_cond_count > 0 else 0.0
    )

    # 7. Journal stats & post summary (single joined query)
    likes_sq = (
        select(JournalPostLike.post_id.label("post_id"), func.count(JournalPostLike.id).label("cnt"))
        .group_by(JournalPostLike.post_id)
        .subquery()
    )
    comments_sq = (
        select(JournalComment.post_id.label("post_id"), func.count(JournalComment.id).label("cnt"))
        .group_by(JournalComment.post_id)
        .subquery()
    )
    journal_rows = db.execute(
        select(
            JournalPost,
            func.coalesce(likes_sq.c.cnt, 0),
            func.coalesce(comments_sq.c.cnt, 0),
        )
        .outerjoin(likes_sq, likes_sq.c.post_id == JournalPost.id)
        .outerjoin(comments_sq, comments_sq.c.post_id == JournalPost.id)
        .where(JournalPost.status == "published")
        .order_by(JournalPost.published_at.desc(), JournalPost.created_at.desc())
    ).all()
    journal_posts_count = len(journal_rows)
    journal_views = sum(int(post.view_count or 0) for post, _, _ in journal_rows)
    journal_likes = sum(int(like_cnt or 0) for _, like_cnt, _ in journal_rows)
    journal_comments = sum(int(comment_cnt or 0) for _, _, comment_cnt in journal_rows)
    journal_summary = [
        {
            "id": str(post.id),
            "slug": post.slug,
            "title": post.title,
            "image_url": post.image_url,
            "view_count": int(post.view_count or 0),
            "like_count": int(like_cnt or 0),
            "comment_count": int(comment_cnt or 0),
            "published_at": _iso_utc(post.published_at),
        }
        for post, like_cnt, comment_cnt in journal_rows
    ]

    revenue_by_channel = [
        {
            "channel_key": "blindbox_b2c",
            "channel": "Blindbox B2C",
            "orders": blindbox_orders,
            "gmv_minor": blindbox_gmv_minor,
        },
        {
            "channel_key": "marketplace_c2c",
            "channel": "Sàn 2Hand C2C",
            "orders": marketplace_orders,
            "gmv_minor": marketplace_gmv_minor,
        },
        {
            "channel_key": "auctions_c2c",
            "channel": "Đấu giá C2C",
            "orders": auction_orders,
            "gmv_minor": auction_gmv_minor,
        },
    ]
    orders_by_status = [
        {"status": status_name, "count": count_val}
        for status_name, count_val in sorted(status_counter.items(), key=lambda pair: (-pair[1], pair[0]))
    ]

    return {
        "generated_at": _iso_utc(datetime.now(timezone.utc)),
        "role_scope": roles,
        "primary_role": _primary_role(roles),
        "kpis": {
            "blindbox_orders": blindbox_orders,
            "blindbox_ready_to_dispatch": blindbox_ready_to_dispatch,
            "blindbox_gmv_minor": blindbox_gmv_minor,
            "marketplace_orders": marketplace_orders,
            "marketplace_gmv_minor": marketplace_gmv_minor,
            "auction_rooms_total": auction_rooms_total,
            "auction_rooms_live": auction_rooms_live,
            "auction_lots_total": auction_lots_total,
            "auction_lots_active": auction_lots_active,
            "auction_bids_total": auction_bids_total,
            "auction_orders": auction_orders,
            "auction_gmv_minor": auction_gmv_minor,
            "combined_gmv_minor": combined_gmv_minor,
            "c2c_gmv_minor": c2c_gmv_minor,
            "estimated_decree_117_tax_minor": estimated_decree_117_tax_minor,
            "blindbox_sku_count": blindbox_sku_count,
            "blindbox_units_on_hand": blindbox_units_on_hand,
            "blindbox_units_reserved": blindbox_units_reserved,
            "blindbox_units_available": blindbox_units_available,
            "low_stock_sku_count": low_stock_sku_count,
            "listings_pending": listings_pending,
            "listings_approved": listings_approved,
            "listings_rejected": listings_rejected,
            "listings_changes_requested": listings_changes_requested,
            "marketplace_items_active": marketplace_items_active,
            "marketplace_avg_rating": marketplace_avg_rating,
            "marketplace_review_count": marketplace_review_count,
            "marketplace_avg_cond_score": marketplace_avg_cond_score,
            "journal_posts": journal_posts_count,
            "journal_likes": journal_likes,
            "journal_views": journal_views,
            "journal_comments": journal_comments,
            "journal_subscribers": journal_subscribers,
            "total_users": total_users,
            "total_audit_events": total_audit_events,
        },
        "charts": {
            "revenue_by_channel": revenue_by_channel,
            "orders_by_status": orders_by_status,
            "inventory_by_category": inventory_by_category,
            "condition_distribution": condition_distribution,
            "sku_stock_levels": sku_stock_levels,
        },
        "journal_summary": journal_summary,
    }


# ---------------------------------------------------------------------------
# Blindbox B2C Orders & Inventory (ADMIN & SHOP_OPERATOR ONLY)
# ---------------------------------------------------------------------------


@router.get("/admin/orders", summary="Filterable Blindbox B2C orders for fulfillment operations")
def admin_blindbox_orders(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current: CurrentUser = Depends(require_role("ADMIN", "SHOP_OPERATOR")),
    db: Session = Depends(get_session),
):
    filters = []
    if status and status != "all":
        filters.append(ShopOrder.status == status)
    if q and q.strip():
        needle = f"%{q.strip()}%"
        matching_item_orders = select(ShopOrderItem.shop_order_id).where(
            or_(
                ShopOrderItem.product_title_snapshot.ilike(needle),
                ShopOrderItem.sku_code_snapshot.ilike(needle),
            )
        )
        filters.append(
            or_(
                ShopOrder.order_number.ilike(needle),
                User.display_name.ilike(needle),
                User.email_normalized.ilike(needle),
                ShopOrder.id.in_(matching_item_orders),
            )
        )

    base_stmt = select(ShopOrder, User).outerjoin(User, User.id == ShopOrder.buyer_user_id)
    if filters:
        base_stmt = base_stmt.where(*filters)

    total = int(
        db.execute(
            select(func.count(ShopOrder.id))
            .outerjoin(User, User.id == ShopOrder.buyer_user_id)
            .where(*filters)
        ).scalar_one()
        or 0
    )
    status_counts = {
        str(k): int(v or 0)
        for k, v in db.execute(
            select(ShopOrder.status, func.count(ShopOrder.id)).group_by(ShopOrder.status)
        ).all()
    }

    rows = db.execute(
        base_stmt.order_by(ShopOrder.placed_at.desc(), ShopOrder.created_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    order_ids = [order.id for order, _ in rows]

    items_by_order: dict[uuid.UUID, list[dict[str, object]]] = {oid: [] for oid in order_ids}
    if order_ids:
        for item in db.execute(
            select(ShopOrderItem).where(ShopOrderItem.shop_order_id.in_(order_ids))
        ).scalars().all():
            items_by_order[item.shop_order_id].append({
                "sku_id": str(item.sku_id),
                "sku_code": item.sku_code_snapshot,
                "title": item.product_title_snapshot,
                "unit_price_minor": int(item.unit_price_minor),
                "quantity": int(item.quantity),
                "line_total_minor": int(item.line_total_minor),
            })

    shipments_by_order = {
        shipment.shop_order_id: shipment
        for shipment in db.execute(
            select(Shipment).where(Shipment.shop_order_id.in_(order_ids))
        ).scalars().all()
        if shipment.shop_order_id is not None
    } if order_ids else {}

    result_items = []
    for order, buyer in rows:
        line_items = items_by_order.get(order.id, [])
        shipment = shipments_by_order.get(order.id)
        result_items.append({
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

    return {
        "items": result_items,
        "total": total,
        "limit": limit,
        "offset": offset,
        "status_counts": status_counts,
    }


@router.get("/admin/inventory", summary="Blindbox SKU warehouse inventory overview")
def admin_inventory(
    current: CurrentUser = Depends(require_role("ADMIN", "SHOP_OPERATOR")),
    db: Session = Depends(get_session),
):
    rows = db.execute(
        select(BlindboxSku, ShopInventory, BlindboxProduct)
        .join(BlindboxProduct, BlindboxProduct.id == BlindboxSku.product_id)
        .outerjoin(ShopInventory, ShopInventory.sku_id == BlindboxSku.id)
        .where(BlindboxSku.status == "active")
        .order_by(BlindboxSku.sku_code)
    ).all()
    items = []
    total_on_hand = 0
    total_reserved = 0
    total_available = 0
    low_stock_count = 0
    for sku, inv, product in rows:
        on_hand = int(inv.on_hand_qty) if inv else 0
        reserved = int(inv.reserved_qty) if inv else 0
        available = max(on_hand - reserved, 0)
        health = _stock_health(available)
        total_on_hand += on_hand
        total_reserved += reserved
        total_available += available
        if available <= LOW_STOCK_THRESHOLD:
            low_stock_count += 1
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
            "stock_status": health,
            "on_hand_qty": on_hand,
            "reserved_qty": reserved,
            "available_qty": available,
            "image_url": image_url,
        })
    return {
        "items": items,
        "summary": {
            "sku_count": len(items),
            "total_on_hand": total_on_hand,
            "total_reserved": total_reserved,
            "total_available": total_available,
            "low_stock_count": low_stock_count,
        },
    }


# ---------------------------------------------------------------------------
# Marketplace C2C Orders (ADMIN & SHOP_OPERATOR ONLY)
# ---------------------------------------------------------------------------


@router.get("/admin/marketplace-orders", summary="Filterable secondhand marketplace orders")
def admin_marketplace_orders(
    status: str | None = Query(default=None),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=30, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current: CurrentUser = Depends(require_role("ADMIN", "SHOP_OPERATOR")),
    db: Session = Depends(get_session),
):
    filters = []
    if status and status != "all":
        filters.append(RecommerceOrder.status == status)
    if q and q.strip():
        needle = f"%{q.strip()}%"
        matching_item_orders = select(RecommerceOrderItem.order_id).where(
            RecommerceOrderItem.product_title_snapshot.ilike(needle)
        )
        filters.append(
            or_(
                RecommerceOrder.order_number.ilike(needle),
                User.display_name.ilike(needle),
                User.email_normalized.ilike(needle),
                RecommerceOrder.id.in_(matching_item_orders),
            )
        )

    total = int(
        db.execute(
            select(func.count(RecommerceOrder.id))
            .outerjoin(User, User.id == RecommerceOrder.buyer_user_id)
            .where(*filters)
        ).scalar_one()
        or 0
    )
    status_counts = {
        str(k): int(v or 0)
        for k, v in db.execute(
            select(RecommerceOrder.status, func.count(RecommerceOrder.id)).group_by(RecommerceOrder.status)
        ).all()
    }

    rows = db.execute(
        select(RecommerceOrder, User)
        .outerjoin(User, User.id == RecommerceOrder.buyer_user_id)
        .where(*filters)
        .order_by(RecommerceOrder.created_at.desc(), RecommerceOrder.order_number.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    order_ids = [order.id for order, _ in rows]

    items_by_order: dict[uuid.UUID, list[dict[str, object]]] = {oid: [] for oid in order_ids}
    if order_ids:
        for item in db.execute(
            select(RecommerceOrderItem).where(RecommerceOrderItem.order_id.in_(order_ids))
        ).scalars().all():
            items_by_order[item.order_id].append({
                "product_id": str(item.product_id),
                "title": item.product_title_snapshot,
                "condition_code": item.condition_snapshot,
                "condition_grade": _condition_grade(item.condition_snapshot),
                "unit_price_minor": int(item.unit_price_minor),
                "quantity": int(item.quantity),
                "line_total_minor": int(item.line_total_minor),
            })

    items = []
    for order, buyer in rows:
        line_items = items_by_order.get(order.id, [])
        items.append({
            "id": str(order.id),
            "order_number": order.order_number,
            "status": order.status,
            "payment_status": order.payment_status,
            "payment_method": order.payment_method,
            "currency_code": order.currency_code,
            "subtotal_minor": int(order.subtotal_minor),
            "shipping_minor": int(order.shipping_minor),
            "total_minor": int(order.total_minor),
            "buyer_id": str(order.buyer_user_id),
            "buyer_name": buyer.display_name if buyer else "Khách hàng H²H",
            "buyer_email": buyer.email_normalized if buyer else None,
            "shipping_address": order.shipping_address_snapshot,
            "item_count": sum(int(i["quantity"]) for i in line_items),
            "items": line_items,
            "paid_at": _iso_utc(order.paid_at),
            "created_at": _iso_utc(order.created_at),
        })

    return {
        "items": items,
        "total": total,
        "limit": limit,
        "offset": offset,
        "status_counts": status_counts,
    }


# ---------------------------------------------------------------------------
# C2C Listing Moderation Queue & History (ADMIN & MODERATOR ONLY)
# ---------------------------------------------------------------------------


@router.get("/admin/listings", summary="C2C listing moderation queue and review history")
def admin_listings(
    status: str = Query(
        default="all",
        pattern="^(all|pending|pending_review|approved|rejected|changes_requested)$",
    ),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=40, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    current: CurrentUser = Depends(require_role("ADMIN", "MODERATOR")),
    db: Session = Depends(get_session),
):
    filters = []
    if status in ("pending", "pending_review"):
        filters.append(AuctionListing.moderation_status == "pending_review")
    elif status == "approved":
        filters.append(AuctionListing.moderation_status == "approved")
    elif status == "rejected":
        filters.append(AuctionListing.moderation_status == "rejected")
    elif status == "changes_requested":
        filters.append(AuctionListing.moderation_status == "changes_requested")

    if q and q.strip():
        needle = f"%{q.strip()}%"
        filters.append(
            or_(
                AuctionListing.title.ilike(needle),
                SellerProfile.seller_name.ilike(needle),
                Category.name.ilike(needle),
            )
        )

    raw_counts = {
        str(k): int(v or 0)
        for k, v in db.execute(
            select(AuctionListing.moderation_status, func.count(AuctionListing.id))
            .group_by(AuctionListing.moderation_status)
        ).all()
    }
    counts = {
        "all": sum(raw_counts.values()),
        "pending": raw_counts.get("pending_review", 0),
        "approved": raw_counts.get("approved", 0),
        "rejected": raw_counts.get("rejected", 0),
        "changes_requested": raw_counts.get("changes_requested", 0),
    }

    total = int(
        db.execute(
            select(func.count(AuctionListing.id))
            .join(SellerProfile, SellerProfile.id == AuctionListing.seller_profile_id)
            .join(Category, Category.id == AuctionListing.category_id)
            .where(*filters)
        ).scalar_one()
        or 0
    )

    priority_order = case(
        (AuctionListing.moderation_status == "pending_review", 0),
        (AuctionListing.moderation_status == "changes_requested", 1),
        (AuctionListing.moderation_status == "rejected", 2),
        else_=3,
    )
    rows = db.execute(
        select(AuctionListing, SellerProfile, User, Category, AuctionSession)
        .join(SellerProfile, SellerProfile.id == AuctionListing.seller_profile_id)
        .join(User, User.id == SellerProfile.user_id)
        .join(Category, Category.id == AuctionListing.category_id)
        .outerjoin(AuctionSession, AuctionSession.listing_id == AuctionListing.id)
        .where(*filters)
        .order_by(
            priority_order.asc(),
            AuctionListing.submitted_at.desc(),
            AuctionListing.updated_at.desc(),
            AuctionListing.created_at.desc(),
        )
        .limit(limit)
        .offset(offset)
    ).all()

    listing_ids = [listing.id for listing, *_ in rows]

    # Bulk primary photos
    image_map: dict[uuid.UUID, str | None] = {}
    if listing_ids:
        for img in db.execute(
            select(ListingImage)
            .where(ListingImage.listing_id.in_(listing_ids))
            .order_by(ListingImage.listing_id, ListingImage.sort_order)
        ).scalars().all():
            if img.listing_id not in image_map:
                image_map[img.listing_id] = img.image_url or img.object_key

    # Bulk latest ListingReview per listing
    review_map: dict[uuid.UUID, tuple[str | None, str | None, datetime | None]] = {}
    if listing_ids:
        for review, reviewer_name in db.execute(
            select(ListingReview, User.display_name)
            .outerjoin(User, User.id == ListingReview.reviewer_user_id)
            .where(ListingReview.listing_id.in_(listing_ids))
            .order_by(ListingReview.decided_at.desc(), ListingReview.revision_number.desc())
        ).all():
            if review.listing_id not in review_map:
                review_map[review.listing_id] = (review.reason, reviewer_name, review.decided_at)

        # Fallback to AuditEvent(action_code="AUCTION_LISTING_REVIEW") for any reviewed listing lacking ListingReview
        missing_review_ids = [lid for lid in listing_ids if lid not in review_map]
        if missing_review_ids:
            for audit, actor_name in db.execute(
                select(AuditEvent, User.display_name)
                .outerjoin(User, User.id == AuditEvent.actor_user_id)
                .where(
                    AuditEvent.entity_type == "auction_listing",
                    AuditEvent.action_code == "AUCTION_LISTING_REVIEW",
                    AuditEvent.entity_id.in_(missing_review_ids),
                )
                .order_by(AuditEvent.occurred_at.desc())
            ).all():
                if audit.entity_id is not None and audit.entity_id not in review_map:
                    review_map[audit.entity_id] = (audit.reason, actor_name, audit.occurred_at)

    items = []
    for listing, seller, seller_user, category, session in rows:
        mod_reason, reviewed_by, reviewed_at = review_map.get(listing.id, (None, None, None))
        items.append({
            "id": str(listing.id),
            "title": listing.title,
            "description": listing.description,
            "image_url": image_map.get(listing.id),
            "category_id": str(category.id),
            "category_name": category.name,
            "category_slug": category.slug,
            "seller_profile_id": str(seller.id),
            "seller_name": seller.seller_name,
            "seller_display_name": seller_user.display_name,
            "condition_code": listing.condition_code,
            "condition_grade": _condition_grade(listing.condition_code),
            "defects_disclosure": listing.defects_disclosure,
            "included_items": listing.included_items,
            "provenance_note": listing.provenance_note,
            "asking_price_minor": int(session.starting_bid_minor) if session else None,
            "currency_code": session.currency_code if session else "VND",
            "status": listing.status,
            "moderation_status": listing.moderation_status,
            "moderation_reason": mod_reason,
            "reviewed_by_name": reviewed_by,
            "reviewed_at": _iso_utc(reviewed_at),
            "submitted_at": _iso_utc(listing.submitted_at),
            "approved_at": _iso_utc(listing.approved_at),
            "created_at": _iso_utc(listing.created_at),
        })

    return {
        "items": items,
        "total": total,
        "limit": limit,
        "offset": offset,
        "counts": counts,
    }


# ---------------------------------------------------------------------------
# Auction Rooms & Lots Operational Overview (ADMIN, SHOP_OPERATOR, MODERATOR)
# ---------------------------------------------------------------------------


@router.get("/admin/auctions/overview", summary="Operational overview of auction rooms and lots")
def admin_auctions_overview(
    current: CurrentUser = Depends(require_role("ADMIN", "SHOP_OPERATOR", "MODERATOR")),
    db: Session = Depends(get_session),
):
    rooms = db.execute(
        select(AuctionRoom).order_by(AuctionRoom.title.asc(), AuctionRoom.starts_at.asc())
    ).scalars().all()
    room_ids = [room.id for room in rooms]
    room_title_map = {room.id: room.title for room in rooms}

    participant_counts = dict(
        db.execute(
            select(AuctionRoomParticipant.room_id, func.count(AuctionRoomParticipant.id))
            .where(AuctionRoomParticipant.room_id.in_(room_ids))
            .group_by(AuctionRoomParticipant.room_id)
        ).all()
    ) if room_ids else {}

    lot_rows = db.execute(
        select(AuctionRoomLot, AuctionSession, AuctionListing, Category, SellerProfile)
        .join(AuctionSession, AuctionSession.id == AuctionRoomLot.auction_session_id)
        .join(AuctionListing, AuctionListing.id == AuctionSession.listing_id)
        .join(Category, Category.id == AuctionListing.category_id)
        .join(SellerProfile, SellerProfile.id == AuctionListing.seller_profile_id)
        .where(AuctionRoomLot.room_id.in_(room_ids))
        .order_by(AuctionRoomLot.room_id, AuctionRoomLot.position.asc())
    ).all() if room_ids else []

    session_ids = [session.id for _, session, *_ in lot_rows]
    listing_ids = [listing.id for _, _, listing, *_ in lot_rows]
    winner_ids = list({lot.winner_user_id for lot, *_ in lot_rows if lot.winner_user_id is not None})

    bid_stats: dict[uuid.UUID, tuple[int, int | None]] = {}
    if session_ids:
        for sid, cnt, max_amt in db.execute(
            select(Bid.auction_session_id, func.count(Bid.id), func.max(Bid.amount_minor))
            .where(Bid.auction_session_id.in_(session_ids))
            .group_by(Bid.auction_session_id)
        ).all():
            bid_stats[sid] = (int(cnt or 0), int(max_amt) if max_amt is not None else None)

    image_map: dict[uuid.UUID, str | None] = {}
    if listing_ids:
        for img in db.execute(
            select(ListingImage)
            .where(ListingImage.listing_id.in_(listing_ids))
            .order_by(ListingImage.listing_id, ListingImage.sort_order)
        ).scalars().all():
            if img.listing_id not in image_map:
                image_map[img.listing_id] = img.image_url or img.object_key

    winners_map = {
        uid: name
        for uid, name in db.execute(
            select(User.id, User.display_name).where(User.id.in_(winner_ids))
        ).all()
    } if winner_ids else {}

    lots_by_room: dict[uuid.UUID, list[dict[str, object]]] = {rid: [] for rid in room_ids}
    flat_lots: list[dict[str, object]] = []
    lots_sold = 0
    for lot, session, listing, category, seller in lot_rows:
        bids_cnt, highest_bid = bid_stats.get(session.id, (0, None))
        current_bid = highest_bid if highest_bid is not None else int(session.starting_bid_minor)
        if lot.status == "sold":
            lots_sold += 1
        lot_payload = {
            "lot_id": str(lot.id),
            "room_id": str(lot.room_id),
            "room_title": room_title_map.get(lot.room_id, ""),
            "auction_session_id": str(session.id),
            "listing_id": str(listing.id),
            "position": int(lot.position),
            "title": listing.title,
            "category_name": category.name,
            "seller_name": seller.seller_name,
            "condition_code": listing.condition_code,
            "condition_grade": _condition_grade(listing.condition_code),
            "image_url": image_map.get(listing.id),
            "status": lot.status,
            "session_status": session.status,
            "starting_bid_minor": int(session.starting_bid_minor),
            "current_bid_minor": int(current_bid),
            "minimum_increment_minor": int(session.minimum_increment_minor),
            "bids_count": bids_cnt,
            "callout_count": int(lot.callout_count),
            "product_deposit_minor": int(lot.product_deposit_minor) if lot.product_deposit_minor is not None else None,
            "winner_name": winners_map.get(lot.winner_user_id) if lot.winner_user_id else None,
            "sold_at": _iso_utc(lot.sold_at),
        }
        lots_by_room[lot.room_id].append(lot_payload)
        flat_lots.append(lot_payload)

    room_payloads = []
    rooms_live = 0
    rooms_scheduled = 0
    rooms_completed = 0
    for room in rooms:
        if room.status == "live":
            rooms_live += 1
        elif room.status == "completed":
            rooms_completed += 1
        else:
            rooms_scheduled += 1
        room_lots = lots_by_room.get(room.id, [])
        room_bids = sum(int(item["bids_count"]) for item in room_lots)
        active_lot = next(
            (
                item
                for item in room_lots
                if item["status"] in ("bidding", "awaiting_product_deposit")
                or (room.current_position > 0 and item["position"] == room.current_position)
            ),
            room_lots[0] if room_lots else None,
        )
        room_payloads.append({
            "room_id": str(room.id),
            "title": room.title,
            "description": room.description,
            "status": room.status,
            "currency_code": room.currency_code,
            "entry_deposit_minor": int(room.entry_deposit_minor),
            "entry_deposit_rate_bps": int(room.entry_deposit_rate_bps),
            "lot_deposit_rate_bps": int(room.lot_deposit_rate_bps),
            "countdown_seconds": int(room.countdown_seconds),
            "callout_interval_seconds": int(room.callout_interval_seconds),
            "current_position": int(room.current_position),
            "lot_count": len(room_lots),
            "participant_count": int(participant_counts.get(room.id, 0)),
            "total_bids": room_bids,
            "starts_at": _iso_utc(room.starts_at),
            "ends_at": _iso_utc(room.ends_at),
            "active_lot": (
                {
                    "lot_id": active_lot["lot_id"],
                    "position": active_lot["position"],
                    "title": active_lot["title"],
                    "status": active_lot["status"],
                    "current_bid_minor": active_lot["current_bid_minor"],
                    "bids_count": active_lot["bids_count"],
                }
                if active_lot
                else None
            ),
            "lots": room_lots,
        })

    total_bids_all = int(db.execute(select(func.count(Bid.id))).scalar_one() or 0)
    auction_orders_count, auction_gmv_minor = db.execute(
        select(
            func.count(AuctionOrder.id),
            func.coalesce(func.sum(AuctionOrder.total_due_minor), 0),
        ).where(~AuctionOrder.status.in_(EXCLUDED_GMV_STATUSES))
    ).one()

    return {
        "summary": {
            "rooms_total": len(rooms),
            "rooms_live": rooms_live,
            "rooms_scheduled": rooms_scheduled,
            "rooms_completed": rooms_completed,
            "lots_total": len(flat_lots),
            "lots_sold": lots_sold,
            "total_bids": total_bids_all,
            "total_participants": sum(int(v or 0) for v in participant_counts.values()),
            "auction_orders_count": int(auction_orders_count or 0),
            "auction_gmv_minor": int(auction_gmv_minor or 0),
        },
        "rooms": room_payloads,
        "lots": flat_lots,
    }


# ---------------------------------------------------------------------------
# Immutable Audit Events & RBAC User Directory (ADMIN ONLY)
# ---------------------------------------------------------------------------


@router.get("/admin/audit-events", summary="Recent immutable operational audit log")
def admin_audit_events(
    limit: int = Query(default=40, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    action_code: str | None = Query(default=None, max_length=80),
    current: CurrentUser = Depends(require_role("ADMIN")),
    db: Session = Depends(get_session),
):
    filters = []
    if action_code and action_code != "all":
        filters.append(AuditEvent.action_code == action_code)

    total = int(
        db.execute(select(func.count(AuditEvent.id)).where(*filters)).scalar_one() or 0
    )
    rows = db.execute(
        select(AuditEvent, User)
        .outerjoin(User, User.id == AuditEvent.actor_user_id)
        .where(*filters)
        .order_by(AuditEvent.occurred_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()

    items = [
        {
            "id": str(event.id),
            "actor_user_id": str(event.actor_user_id) if event.actor_user_id else None,
            "actor_name": actor.display_name if actor else "Hệ thống H²H",
            "actor_email": actor.email_normalized if actor else None,
            "action_code": event.action_code,
            "entity_type": event.entity_type,
            "entity_id": str(event.entity_id) if event.entity_id else None,
            "before_data": event.before_data,
            "after_data": event.after_data,
            "reason": event.reason,
            "occurred_at": _iso_utc(event.occurred_at),
        }
        for event, actor in rows
    ]
    return {"items": items, "total": total, "limit": limit, "offset": offset}


@router.get("/admin/users", summary="User directory for RBAC governance")
def admin_users(
    role: str | None = Query(default=None, max_length=40),
    q: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current: CurrentUser = Depends(require_role("ADMIN")),
    db: Session = Depends(get_session),
):
    filters = []
    normalized_role = role.strip().upper() if role and role.strip() else None
    if normalized_role and normalized_role != "ALL":
        if normalized_role in ("MEMBER", "BUYER"):
            staff_user_ids = select(UserRole.user_id).distinct()
            filters.append(~User.id.in_(staff_user_ids))
        elif normalized_role == "STAFF":
            staff_user_ids = select(UserRole.user_id).distinct()
            filters.append(User.id.in_(staff_user_ids))
        else:
            role_user_ids = (
                select(UserRole.user_id)
                .join(Role, Role.id == UserRole.role_id)
                .where(Role.code == normalized_role)
            )
            filters.append(User.id.in_(role_user_ids))

    if q and q.strip():
        needle = f"%{q.strip()}%"
        filters.append(
            or_(
                User.display_name.ilike(needle),
                User.email_normalized.ilike(needle),
            )
        )

    total = int(db.execute(select(func.count(User.id)).where(*filters)).scalar_one() or 0)

    # Role counts summary (2 compact queries)
    all_users_count = int(db.execute(select(func.count(User.id))).scalar_one() or 0)
    per_role_rows = db.execute(
        select(Role.code, func.count(UserRole.user_id))
        .join(UserRole, UserRole.role_id == Role.id)
        .group_by(Role.code)
    ).all()
    staff_distinct_count = int(
        db.execute(select(func.count(func.distinct(UserRole.user_id)))).scalar_one() or 0
    )
    role_counts = {
        "all": all_users_count,
        "ADMIN": 0,
        "SHOP_OPERATOR": 0,
        "MODERATOR": 0,
        "MEMBER": max(all_users_count - staff_distinct_count, 0),
    }
    for code, cnt in per_role_rows:
        role_counts[str(code)] = int(cnt or 0)

    users = db.execute(
        select(User)
        .where(*filters)
        .order_by(User.created_at.desc(), User.email_normalized.asc())
        .limit(limit)
        .offset(offset)
    ).scalars().all()
    user_ids = [u.id for u in users]

    roles_by_user: dict[uuid.UUID, list[str]] = {uid: [] for uid in user_ids}
    if user_ids:
        for uid, role_code in db.execute(
            select(UserRole.user_id, Role.code)
            .join(Role, Role.id == UserRole.role_id)
            .where(UserRole.user_id.in_(user_ids))
            .order_by(Role.code)
        ).all():
            roles_by_user[uid].append(str(role_code))

    wallets_by_user = {
        wallet.user_id: wallet
        for wallet in db.execute(
            select(UserWallet).where(UserWallet.user_id.in_(user_ids))
        ).scalars().all()
    } if user_ids else {}

    passes_by_user = dict(
        db.execute(
            select(SessionPass.user_id, func.count(SessionPass.id))
            .where(SessionPass.user_id.in_(user_ids), SessionPass.status == "available")
            .group_by(SessionPass.user_id)
        ).all()
    ) if user_ids else {}

    sellers_by_user = {
        seller.user_id: seller
        for seller in db.execute(
            select(SellerProfile).where(SellerProfile.user_id.in_(user_ids))
        ).scalars().all()
    } if user_ids else {}

    items = []
    for user in users:
        wallet = wallets_by_user.get(user.id)
        seller = sellers_by_user.get(user.id)
        items.append({
            "id": str(user.id),
            "display_name": user.display_name,
            "email": user.email_normalized,
            "account_status": user.account_status,
            "roles": roles_by_user.get(user.id, []),
            "wallet_balance_minor": int(wallet.balance_minor) if wallet else 0,
            "wallet_escrow_minor": int(wallet.escrow_minor) if wallet else 0,
            "available_session_passes": int(passes_by_user.get(user.id, 0)),
            "is_seller": seller is not None,
            "seller_status": seller.onboarding_status if seller else None,
            "created_at": _iso_utc(user.created_at),
        })

    return {
        "items": items,
        "total": total,
        "limit": limit,
        "offset": offset,
        "role_counts": role_counts,
    }
