from __future__ import annotations

import asyncio
import logging
from datetime import datetime, timezone

from sqlalchemy import select

from app.auction.router import process_auction_room_tick
from app.core.reservations import release_expired_reservations
from app.db.models.marketplace import AuctionRoom
from app.db.session import get_session_factory

logger = logging.getLogger(__name__)


def tick_active_rooms_once() -> None:
    session_factory = get_session_factory()
    with session_factory() as db:
        room_ids = db.execute(
            select(AuctionRoom.id).where(AuctionRoom.status.in_(("scheduled", "live")))
        ).scalars().all()

    for room_id in room_ids:
        try:
            with session_factory() as db:
                process_auction_room_tick(db, room_id, datetime.now(timezone.utc))
        except Exception:
            logger.exception("Failed to process auction room %s", room_id)


def release_expired_reservations_once() -> dict[str, int]:
    session_factory = get_session_factory()
    with session_factory() as db:
        return release_expired_reservations(db, datetime.now(timezone.utc))


async def run_auction_room_scheduler() -> None:
    iteration = 0
    while True:
        try:
            await asyncio.to_thread(tick_active_rooms_once)
            if iteration % 30 == 0:
                await asyncio.to_thread(release_expired_reservations_once)
        except Exception:
            logger.exception("Auction room scheduler iteration failed")
        iteration += 1
        await asyncio.sleep(1)
