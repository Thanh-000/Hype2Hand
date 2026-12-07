from __future__ import annotations

import logging
import sys
from pathlib import Path

from sqlalchemy import Engine, bindparam, inspect, text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401 - register all SQLAlchemy tables
from app.db.base import Base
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
    # recommerce_reviews rating breakdown index-only scan
    (
        "recommerce_reviews",
        "ix_recommerce_reviews_product_stars",
        "CREATE INDEX IF NOT EXISTS ix_recommerce_reviews_product_stars "
        "ON recommerce_reviews (product_id, stars)",
    ),
    # journal_post_likes user lookup (/api/v1/journal/liked)
    (
        "journal_post_likes",
        "ix_journal_post_likes_user_post",
        "CREATE INDEX IF NOT EXISTS ix_journal_post_likes_user_post "
        "ON journal_post_likes (user_id, post_id)",
    ),
    # auction_rooms public listing sort (ORDER BY starts_at DESC)
    (
        "auction_rooms",
        "ix_auction_rooms_starts_at",
        "CREATE INDEX IF NOT EXISTS ix_auction_rooms_starts_at "
        "ON auction_rooms (starts_at DESC)",
    ),
)

_PERFORMANCE_INDEX_NAMES: tuple[str, ...] = tuple(
    index_name for _table, index_name, _ddl in PERFORMANCE_INDEX_DEFINITIONS
)


def _fetch_existing_perf_indexes(connection, dialect_name: str) -> set[str] | None:
    if dialect_name == "postgresql":
        stmt = text(
            "SELECT indexname FROM pg_indexes "
            "WHERE schemaname = current_schema() AND indexname IN :idx_names"
        ).bindparams(bindparam("idx_names", expanding=True))
        rows = connection.execute(stmt, {"idx_names": list(_PERFORMANCE_INDEX_NAMES)}).scalars().all()
        return set(rows)
    if dialect_name == "sqlite":
        stmt = text(
            "SELECT name FROM sqlite_master WHERE type = 'index' AND name IN :idx_names"
        ).bindparams(bindparam("idx_names", expanding=True))
        rows = connection.execute(stmt, {"idx_names": list(_PERFORMANCE_INDEX_NAMES)}).scalars().all()
        return set(rows)
    return None


def ensure_performance_indexes(engine: Engine | None = None) -> int:
    """Idempotently create composite performance indexes on hot tables without breaking Alembic."""
    target_engine = engine or get_engine()
    dialect_name = target_engine.dialect.name
    with target_engine.connect() as read_conn:
        existing_indexes = _fetch_existing_perf_indexes(read_conn, dialect_name)
    if existing_indexes is not None and len(existing_indexes) == len(_PERFORMANCE_INDEX_NAMES):
        return len(PERFORMANCE_INDEX_DEFINITIONS)

    applied = 0
    with target_engine.begin() as connection:
        existing_tables = set(inspect(connection).get_table_names())
        for table_name, index_name, ddl in PERFORMANCE_INDEX_DEFINITIONS:
            if table_name in existing_tables:
                if existing_indexes is None or index_name not in existing_indexes:
                    connection.execute(text(ddl))
                applied += 1
    return applied


def _is_bootstrapped_fast(engine: Engine) -> bool:
    """Single-query cold-start probe checking tables, demo data, and performance indexes."""
    dialect_name = engine.dialect.name
    if dialect_name == "postgresql":
        idx_subquery = (
            "SELECT COUNT(*) FROM pg_indexes "
            "WHERE schemaname = current_schema() AND indexname IN :idx_names"
        )
        tbl_subquery = (
            "SELECT COUNT(*) FROM information_schema.tables "
            "WHERE table_schema = current_schema() AND table_type = 'BASE TABLE'"
        )
    elif dialect_name == "sqlite":
        idx_subquery = (
            "SELECT COUNT(*) FROM sqlite_master "
            "WHERE type = 'index' AND name IN :idx_names"
        )
        tbl_subquery = "SELECT COUNT(*) FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
    else:
        return False

    probe_sql = text(
        "SELECT "
        "(SELECT COUNT(*) FROM blindbox_products WHERE status = 'active'), "
        "(SELECT COUNT(*) FROM recommerce_products), "
        "(SELECT COUNT(*) FROM auction_rooms), "
        "(SELECT COUNT(*) FROM journal_posts), "
        "(SELECT COUNT(*) FROM roles), "
        "(SELECT COUNT(*) FROM collector_card_sets), "
        "(SELECT COUNT(*) FROM shop_orders), "
        "(SELECT COUNT(*) FROM audit_events), "
        f"({idx_subquery}), "
        f"({tbl_subquery})"
    ).bindparams(bindparam("idx_names", expanding=True))
    try:
        with engine.connect() as conn:
            row = conn.execute(probe_sql, {"idx_names": list(_PERFORMANCE_INDEX_NAMES)}).one()
    except SQLAlchemyError:
        return False

    return (
        int(row[0]) >= 5
        and int(row[1]) >= 200
        and int(row[2]) >= 5
        and int(row[3]) >= 5
        and int(row[4]) >= 3
        and int(row[5]) >= 1
        and int(row[6]) >= 5
        and int(row[7]) >= 6
        and int(row[8]) >= len(_PERFORMANCE_INDEX_NAMES)
        and int(row[9]) >= len(Base.metadata.tables)
    )


def _is_demo_data_ready(db: Session) -> bool:
    row = db.execute(
        text(
            "SELECT "
            "(SELECT COUNT(*) FROM blindbox_products WHERE status = 'active'), "
            "(SELECT COUNT(*) FROM recommerce_products), "
            "(SELECT COUNT(*) FROM auction_rooms), "
            "(SELECT COUNT(*) FROM journal_posts), "
            "(SELECT COUNT(*) FROM roles), "
            "(SELECT COUNT(*) FROM collector_card_sets), "
            "(SELECT COUNT(*) FROM shop_orders), "
            "(SELECT COUNT(*) FROM audit_events)"
        )
    ).one()
    return (
        int(row[0]) >= 5
        and int(row[1]) >= 200
        and int(row[2]) >= 5
        and int(row[3]) >= 5
        and int(row[4]) >= 3
        and int(row[5]) >= 1
        and int(row[6]) >= 5
        and int(row[7]) >= 6
    )


def bootstrap_demo_database(engine: Engine | None = None, *, force: bool = False) -> dict[str, int | bool]:
    """Ensure schema exists and idempotently seed demo catalog/accounts on fresh deployments."""
    target_engine = engine or get_engine()
    if not force and _is_bootstrapped_fast(target_engine):
        return {"seeded": False, "already_ready": True}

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
