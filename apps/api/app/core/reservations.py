from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.cache import get_cache
from app.db.models.auction import AuctionOrder
from app.db.models.blindbox import InventoryReservation, ShopInventory, ShopOrder
from app.db.models.marketplace import RecommerceOrder, RecommerceOrderItem, RecommerceProduct
from app.db.models.operations import PaymentAttempt


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def release_expired_reservations(db: Session, now: datetime | None = None) -> dict[str, int]:
    """Expire overdue unpaid orders and release their held stock safely."""
    current_time = _as_utc(now or datetime.now(timezone.utc))

    shop_orders_expired = 0
    shop_units_released = 0
    recommerce_orders_expired = 0
    recommerce_units_released = 0
    auction_orders_expired = 0

    # 1. Blindbox shop orders whose payment window has elapsed
    candidate_shop_orders = db.execute(
        select(ShopOrder)
        .where(
            ShopOrder.status == "awaiting_payment",
            ShopOrder.payment_status != "paid",
            ShopOrder.payment_due_at.is_not(None),
        )
        .with_for_update()
    ).scalars().all()

    for order in candidate_shop_orders:
        if order.payment_due_at is None or _as_utc(order.payment_due_at) >= current_time:
            continue

        reservations = db.execute(
            select(InventoryReservation)
            .where(
                InventoryReservation.shop_order_id == order.id,
                InventoryReservation.status == "active",
            )
            .order_by(InventoryReservation.sku_id)
            .with_for_update()
        ).scalars().all()

        for reservation in reservations:
            inventory = db.execute(
                select(ShopInventory)
                .where(ShopInventory.sku_id == reservation.sku_id)
                .with_for_update()
            ).scalar_one_or_none()
            if inventory is not None:
                release_qty = min(inventory.reserved_qty, reservation.quantity)
                if release_qty > 0:
                    inventory.reserved_qty -= release_qty
                    inventory.version += 1
                    shop_units_released += release_qty
            reservation.status = "expired"
            reservation.released_at = current_time

        attempts = db.execute(
            select(PaymentAttempt)
            .where(
                PaymentAttempt.shop_order_id == order.id,
                PaymentAttempt.status.in_(("created", "pending")),
            )
            .with_for_update()
        ).scalars().all()
        for attempt in attempts:
            attempt.status = "expired"

        order.status = "cancelled"
        order.payment_status = "expired"
        order.cancelled_at = current_time
        shop_orders_expired += 1

    # 1b. Safety net for any active Blindbox reservation past expires_at
    orphan_reservations = db.execute(
        select(InventoryReservation)
        .where(InventoryReservation.status == "active")
        .order_by(InventoryReservation.sku_id)
        .with_for_update()
    ).scalars().all()
    for reservation in orphan_reservations:
        if _as_utc(reservation.expires_at) >= current_time:
            continue
        inventory = db.execute(
            select(ShopInventory)
            .where(ShopInventory.sku_id == reservation.sku_id)
            .with_for_update()
        ).scalar_one_or_none()
        if inventory is not None:
            release_qty = min(inventory.reserved_qty, reservation.quantity)
            if release_qty > 0:
                inventory.reserved_qty -= release_qty
                inventory.version += 1
                shop_units_released += release_qty
        reservation.status = "expired"
        reservation.released_at = current_time

    # 2. Secondhand marketplace orders whose payment window has elapsed
    candidate_recommerce_orders = db.execute(
        select(RecommerceOrder)
        .where(
            RecommerceOrder.status == "awaiting_payment",
            RecommerceOrder.payment_status == "unpaid",
            RecommerceOrder.payment_due_at.is_not(None),
        )
        .with_for_update()
    ).scalars().all()

    for order in candidate_recommerce_orders:
        if order.payment_due_at is None or _as_utc(order.payment_due_at) >= current_time:
            continue

        order_items = db.execute(
            select(RecommerceOrderItem)
            .where(RecommerceOrderItem.order_id == order.id)
            .order_by(RecommerceOrderItem.product_id)
        ).scalars().all()

        for item in order_items:
            product = db.execute(
                select(RecommerceProduct)
                .where(RecommerceProduct.id == item.product_id)
                .with_for_update()
            ).scalar_one_or_none()
            if product is not None:
                release_qty = min(product.reserved_quantity, item.quantity)
                if release_qty > 0:
                    product.reserved_quantity -= release_qty
                    recommerce_units_released += release_qty

        attempts = db.execute(
            select(PaymentAttempt)
            .where(
                PaymentAttempt.recommerce_order_id == order.id,
                PaymentAttempt.status.in_(("created", "pending")),
            )
            .with_for_update()
        ).scalars().all()
        for attempt in attempts:
            attempt.status = "expired"

        order.status = "cancelled"
        order.payment_status = "expired"
        order.cancelled_at = current_time
        recommerce_orders_expired += 1

    # 3. Auction orders whose settlement deadline has elapsed
    candidate_auction_orders = db.execute(
        select(AuctionOrder)
        .where(
            AuctionOrder.status == "awaiting_payment",
            AuctionOrder.payment_status != "paid",
        )
        .with_for_update()
    ).scalars().all()

    for order in candidate_auction_orders:
        if _as_utc(order.payment_due_at) >= current_time:
            continue

        attempts = db.execute(
            select(PaymentAttempt)
            .where(
                PaymentAttempt.auction_order_id == order.id,
                PaymentAttempt.status.in_(("created", "pending")),
            )
            .with_for_update()
        ).scalars().all()
        for attempt in attempts:
            attempt.status = "expired"

        order.status = "expired"
        order.unpaid_expired_at = current_time
        auction_orders_expired += 1

    db.commit()

    if shop_units_released > 0 or shop_orders_expired > 0:
        get_cache().delete_prefix("blindbox:catalog:")

    return {
        "shop_orders_expired": shop_orders_expired,
        "shop_units_released": shop_units_released,
        "recommerce_orders_expired": recommerce_orders_expired,
        "recommerce_units_released": recommerce_units_released,
        "auction_orders_expired": auction_orders_expired,
    }
