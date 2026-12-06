from __future__ import annotations

import logging
import sys
from pathlib import Path

from sqlalchemy import Engine, func, inspect, select, text
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401 - register all SQLAlchemy tables
from app.db.base import Base
from app.db.models.blindbox import BlindboxProduct, CollectorCardSet, ShopOrder
from app.db.models.identity import Role
from app.db.models.marketplace import AuctionRoom, RecommerceProduct
from app.db.models.operations import AuditEvent
from app.db.models.storefront import JournalPost
from app.db.session import get_engine


logger = logging.getLogger(__name__)
_API_ROOT = str(Path(__file__).resolve().parents[2])

PERFORMANCE_INDEX_DEFINITIONS: tuple[tuple[str, str, str], ...] = (
    # recommerce_products hot catalog filters/sorts & admin condition breakdown
    (
        "recommerce_products",
        "ix_recommerce_products_status_published_created",
        "CREATE INDEX IF NOT EXISTS ix_recommerce_products_status_published_created "
        "ON recommerce_products (status, published_at, created_at)",
    ),
    (
        "recommerce_products",
        "ix_recommerce_products_status_price_created",
        "CREATE INDEX IF NOT EXISTS ix_recommerce_products_status_price_created "
        "ON recommerce_products (status, price_minor ASC, created_at DESC)",
    ),
    (
        "recommerce_products",
        "ix_recommerce_products_status_category_price",
        "CREATE INDEX IF NOT EXISTS ix_recommerce_products_status_category_price "
        "ON recommerce_products (status, category_id, price_minor)",
    ),
    (
        "recommerce_products",
        "ix_recommerce_products_status_condition",
        "CREATE INDEX IF NOT EXISTS ix_recommerce_products_status_condition "
        "ON recommerce_products (status, condition_code)",
    ),
    # auction_listings moderation queue & status filters
    (
        "auction_listings",
        "ix_auction_listings_mod_submitted_updated",
        "CREATE INDEX IF NOT EXISTS ix_auction_listings_mod_submitted_updated "
        "ON auction_listings (moderation_status, submitted_at, updated_at)",
    ),
    (
        "auction_listings",
        "ix_auction_listings_status_moderation",
        "CREATE INDEX IF NOT EXISTS ix_auction_listings_status_moderation "
        "ON auction_listings (status, moderation_status)",
    ),
    # bids live room highest-bid & bid history sorts
    (
        "bids",
        "ix_bids_session_amount_seq",
        "CREATE INDEX IF NOT EXISTS ix_bids_session_amount_seq "
        "ON bids (auction_session_id, amount_minor DESC, sequence_number ASC)",
    ),
    (
        "bids",
        "ix_bids_session_accepted_seq",
        "CREATE INDEX IF NOT EXISTS ix_bids_session_accepted_seq "
        "ON bids (auction_session_id, accepted_at, sequence_number)",
    ),
    # shop_orders & recommerce_orders fulfillment sorts & reservation expiry sweeps
    (
        "shop_orders",
        "ix_shop_orders_status_placed_created",
        "CREATE INDEX IF NOT EXISTS ix_shop_orders_status_placed_created "
        "ON shop_orders (status, placed_at, created_at)",
    ),
    (
        "shop_orders",
        "ix_shop_orders_status_payment_due",
        "CREATE INDEX IF NOT EXISTS ix_shop_orders_status_payment_due "
        "ON shop_orders (status, payment_status, payment_due_at)",
    ),
    (
        "recommerce_orders",
        "ix_recommerce_orders_status_payment_due",
        "CREATE INDEX IF NOT EXISTS ix_recommerce_orders_status_payment_due "
        "ON recommerce_orders (status, payment_status, payment_due_at)",
    ),
    # audit_events admin feed & moderation fallback lookups
    (
        "audit_events",
        "ix_audit_events_occurred",
        "CREATE INDEX IF NOT EXISTS ix_audit_events_occurred "
        "ON audit_events (occurred_at)",
    ),
    (
        "audit_events",
        "ix_audit_events_action_occurred",
        "CREATE INDEX IF NOT EXISTS ix_audit_events_action_occurred "
        "ON audit_events (action_code, occurred_at)",
    ),
    (
        "audit_events",
        "ix_audit_events_entity_action_occurred",
        "CREATE INDEX IF NOT EXISTS ix_audit_events_entity_action_occurred "
        "ON audit_events (entity_type, action_code, entity_id, occurred_at)",
    ),
)


def ensure_performance_indexes(engine: Engine | None = None) -> int:
    """Idempotently create composite performance indexes on hot tables without breaking Alembic."""
    target_engine = engine or get_engine()
    applied = 0
    with target_engine.begin() as connection:
        existing_tables = set(inspect(connection).get_table_names())
        for table_name, _index_name, ddl in PERFORMANCE_INDEX_DEFINITIONS:
            if table_name in existing_tables:
                connection.execute(text(ddl))
                applied += 1
    return applied


def _is_demo_data_ready(db: Session) -> bool:
    active_blindboxes = db.execute(
        select(func.count()).select_from(BlindboxProduct).where(BlindboxProduct.status == "active")
    ).scalar_one()
    recommerce_count = db.execute(select(func.count()).select_from(RecommerceProduct)).scalar_one()
    room_count = db.execute(select(func.count()).select_from(AuctionRoom)).scalar_one()
    journal_count = db.execute(select(func.count()).select_from(JournalPost)).scalar_one()
    role_count = db.execute(select(func.count()).select_from(Role)).scalar_one()
    card_set_count = db.execute(select(func.count()).select_from(CollectorCardSet)).scalar_one()
    shop_order_count = db.execute(select(func.count()).select_from(ShopOrder)).scalar_one()
    audit_event_count = db.execute(select(func.count()).select_from(AuditEvent)).scalar_one()
    return (
        active_blindboxes >= 5
        and recommerce_count >= 200
        and room_count >= 5
        and journal_count >= 5
        and role_count >= 3
        and card_set_count >= 1
        and shop_order_count >= 5
        and audit_event_count >= 6
    )


def bootstrap_demo_database(engine: Engine | None = None, *, force: bool = False) -> dict[str, int | bool]:
    """Ensure schema exists and idempotently seed demo catalog/accounts on fresh deployments."""
    target_engine = engine or get_engine()
    Base.metadata.create_all(target_engine)
    ensure_performance_indexes(target_engine)

    with Session(target_engine) as db:
        if not force and _is_demo_data_ready(db):
            return {"seeded": False, "already_ready": True}

        if _API_ROOT not in sys.path:
            sys.path.insert(0, _API_ROOT)

        from scripts.seed_collector_cards import seed_collector_cards
        from scripts.seed_demo import (
            seed_auction_rooms,
            seed_auctions,
            seed_blindboxes,
            seed_journal,
            seed_journal_comments,
            seed_journal_engagement,
            seed_operations_demo,
            seed_reviews,
            seed_shopping_products,
            seed_staff_accounts,
        )

        counts: dict[str, int | bool] = {
            "seeded": True,
            "already_ready": False,
            "blindbox_changes": seed_blindboxes(db),
            "auction_changes": seed_auctions(db),
            "shopping_changes": seed_shopping_products(db),
            "room_changes": seed_auction_rooms(db),
            "journal_changes": seed_journal(db),
            "engagement_changes": seed_journal_engagement(db),
            "review_changes": seed_reviews(db),
            "comment_changes": seed_journal_comments(db),
            "staff_changes": seed_staff_accounts(db),
            "ops_changes": seed_operations_demo(db),
            "collector_card_changes": seed_collector_cards(db),
        }
        db.commit()

    logger.info("Demo database bootstrap complete: %s", counts)
    return counts
