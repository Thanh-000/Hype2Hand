from __future__ import annotations

import logging
import sys
from pathlib import Path

from sqlalchemy import Engine, func, select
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
