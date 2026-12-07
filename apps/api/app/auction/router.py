from __future__ import annotations

import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import exists, func, select
from sqlalchemy.orm import Session

from app.db.models.auction import AuctionListing, AuctionOrder, AuctionSession, Bid, ListingImage
from app.db.models.marketplace import (
    AuctionRoom,
    AuctionRoomCalloutEvent,
    AuctionRoomDepositEvent,
    AuctionRoomLot,
    AuctionRoomParticipant,
)
from app.db.models.identity import SellerProfile, User
from app.db.models.operations import PaymentAttempt
from app.db.session import get_session
from app.identity.auth import CurrentUser, get_current_user, require_role
from app.storefront.wallet import consume_pass, credit, debit


router = APIRouter(prefix="/api/v1/auctions", tags=["auctions"])


def utc_datetime(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def iso_utc(value: datetime | None) -> str | None:
    if value is None:
        return None
    return utc_datetime(value).isoformat()


def _listing_image_urls_bulk(db: Session, listing_ids: list[uuid.UUID]) -> dict[uuid.UUID, str | None]:
    if not listing_ids:
        return {}
    rows = db.execute(
        select(ListingImage.listing_id, ListingImage.image_url, ListingImage.object_key)
        .where(ListingImage.listing_id.in_(listing_ids))
        .order_by(ListingImage.listing_id, ListingImage.sort_order)
    ).all()
    urls: dict[uuid.UUID, str | None] = {}
    for listing_id, image_url, object_key in rows:
        if listing_id not in urls:
            urls[listing_id] = image_url or object_key
    return urls


def _listing_image_url(db: Session, listing_id: uuid.UUID) -> str | None:
    return _listing_image_urls_bulk(db, [listing_id]).get(listing_id)


class PlaceBidRequest(BaseModel):
    amount_minor: int = Field(gt=0)
    idempotency_key: str | None = Field(default=None, max_length=128)


class CreateAuctionRoomRequest(BaseModel):
    title: str = Field(min_length=3, max_length=200)
    description: str | None = Field(default=None, max_length=4000)
    auction_session_ids: list[uuid.UUID] = Field(min_length=3, max_length=50)
    entry_deposit_rate_bps: int = Field(default=500, ge=1, le=10000)
    lot_deposit_rate_bps: int = Field(default=1000, ge=1, le=10000)
    countdown_seconds: int = Field(default=15, ge=10, le=15)
    callout_interval_seconds: int = Field(default=5, ge=5, le=5)
    starts_at: datetime


def _room_advance(db: Session, room: AuctionRoom, now: datetime) -> None:
    next_lot = db.execute(
        select(AuctionRoomLot)
        .where(AuctionRoomLot.room_id == room.id, AuctionRoomLot.position > room.current_position)
        .order_by(AuctionRoomLot.position)
        .limit(1)
        .with_for_update()
    ).scalar_one_or_none()
    if next_lot is None:
        room.status = "completed"
        room.ends_at = now
        # Hold entry deposit only for winners with an unpaid product deposit.
        # Winners who settled their lot product deposit (status == "sold") receive
        # their entry deposit back when the room completes.
        unpaid_winner_ids = set(
            db.execute(
                select(AuctionRoomLot.winner_user_id).where(
                    AuctionRoomLot.room_id == room.id,
                    AuctionRoomLot.winner_user_id.is_not(None),
                    AuctionRoomLot.status == "awaiting_product_deposit",
                )
            ).scalars().all()
        )
        participants = db.execute(
            select(AuctionRoomParticipant)
            .where(
                AuctionRoomParticipant.room_id == room.id,
                AuctionRoomParticipant.status == "active",
                AuctionRoomParticipant.deposit_refunded_at.is_(None),
            )
            .with_for_update()
        ).scalars().all()
        for participant in participants:
            if participant.user_id in unpaid_winner_ids:
                continue
            participant.deposit_refunded_at = now
            participant.status = "refunded"
            if participant.entry_deposit_minor > 0:
                credit(
                    db,
                    participant.user_id,
                    participant.entry_deposit_minor,
                    transaction_type="room_entry_refund",
                    description=f"Hoàn cọc phòng đấu giá {room.title}",
                    reference_type="auction_room",
                    reference_id=room.id,
                )
                db.add(AuctionRoomDepositEvent(
                    participant_id=participant.id,
                    event_type="entry_refund",
                    amount_minor=participant.entry_deposit_minor,
                    status="confirmed",
                    reference_code=f"ROOM-REFUND-{secrets.token_hex(8).upper()}",
                ))
        return

    room.current_position = next_lot.position
    next_lot.status = "bidding"
    next_lot.callout_count = 0
    next_lot.callout_due_at = now + timedelta(seconds=room.callout_interval_seconds)
    auction = db.get(AuctionSession, next_lot.auction_session_id)
    auction.status = "live"
    auction.starts_at = now
    auction.ends_at = now + timedelta(seconds=room.countdown_seconds)


def _advance_room_if_entry_ready(db: Session, room: AuctionRoom, now: datetime) -> bool:
    if room.status not in {"scheduled", "live"} or now < utc_datetime(room.starts_at):
        return False
    if room.current_position > 0:
        return False
    # The session factory disables autoflush, so a participant marked active in
    # this transaction would otherwise be invisible to the count below.
    db.flush()
    ready = db.execute(
        select(func.count(AuctionRoomParticipant.id)).where(
            AuctionRoomParticipant.room_id == room.id,
            AuctionRoomParticipant.status == "active",
        )
    ).scalar_one()
    if ready == 0:
        return False
    room.status = "live"
    _room_advance(db, room, now)
    return True


@router.post("/rooms", status_code=status.HTTP_201_CREATED, summary="Create a sequential multi-lot auction room")
def create_auction_room(
    payload: CreateAuctionRoomRequest,
    current=Depends(require_role("MODERATOR", "ADMIN")),
    db: Session = Depends(get_session),
):
    cleaned_title = payload.title.strip()
    if len(cleaned_title) < 3:
        raise HTTPException(status_code=422, detail="Room title must contain at least 3 visible characters")
    if len(set(payload.auction_session_ids)) != len(payload.auction_session_ids):
        raise HTTPException(status_code=422, detail="Auction sessions must be unique")
    sessions = db.execute(
        select(AuctionSession)
        .where(AuctionSession.id.in_(payload.auction_session_ids))
        .with_for_update()
    ).scalars().all()
    if len(sessions) != len(payload.auction_session_ids):
        raise HTTPException(status_code=404, detail="One or more auction sessions were not found")
    for session in sessions:
        listing = db.get(AuctionListing, session.listing_id)
        if listing is None or listing.moderation_status != "approved":
            raise HTTPException(status_code=409, detail="Every room lot must be approved")
        existing = db.execute(
            select(AuctionRoomLot.id).where(AuctionRoomLot.auction_session_id == session.id)
        ).scalar_one_or_none()
        if existing:
            raise HTTPException(status_code=409, detail="Auction session already belongs to a room")
        existing_bids = db.execute(
            select(func.count(Bid.id)).where(Bid.auction_session_id == session.id)
        ).scalar_one()
        if existing_bids:
            raise HTTPException(status_code=409, detail="Auction sessions with accepted bids cannot be moved into a room")

    starts_at = utc_datetime(payload.starts_at)
    reference_value_minor = sum(session.starting_bid_minor for session in sessions)
    entry_deposit_minor = max(1, (reference_value_minor * payload.entry_deposit_rate_bps + 9999) // 10000)
    room = AuctionRoom(
        title=cleaned_title,
        description=payload.description,
        status="scheduled",
        entry_deposit_minor=entry_deposit_minor,
        entry_deposit_rate_bps=payload.entry_deposit_rate_bps,
        lot_deposit_rate_bps=payload.lot_deposit_rate_bps,
        countdown_seconds=payload.countdown_seconds,
        callout_interval_seconds=payload.callout_interval_seconds,
        current_position=0,
        starts_at=starts_at,
        created_by_user_id=current.user.id,
    )
    db.add(room)
    db.flush()
    sessions_by_id = {session.id: session for session in sessions}
    for position, session_id in enumerate(payload.auction_session_ids, start=1):
        session = sessions_by_id[session_id]
        session.status = "scheduled"
        session.starts_at = starts_at
        session.ends_at = starts_at + timedelta(seconds=payload.countdown_seconds)
        db.add(AuctionRoomLot(
            room_id=room.id,
            auction_session_id=session.id,
            position=position,
            status="queued",
        ))
    db.commit()
    return {
        "room_id": str(room.id), "title": room.title, "lot_count": len(sessions),
        "status": room.status, "entry_deposit_minor": room.entry_deposit_minor,
        "entry_deposit_rate_bps": room.entry_deposit_rate_bps,
    }


@router.get("/rooms")
def list_auction_rooms(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_session),
):
    lot_counts_sq = (
        select(
            AuctionRoomLot.room_id.label("room_id"),
            func.count(AuctionRoomLot.id).label("lot_count"),
        )
        .group_by(AuctionRoomLot.room_id)
        .subquery()
    )
    rows = db.execute(
        select(AuctionRoom, func.coalesce(lot_counts_sq.c.lot_count, 0))
        .outerjoin(lot_counts_sq, lot_counts_sq.c.room_id == AuctionRoom.id)
        .order_by(AuctionRoom.starts_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    items = [
        {
            "room_id": str(room.id), "title": room.title, "description": room.description,
            "status": room.status, "entry_deposit_minor": room.entry_deposit_minor,
            "entry_deposit_rate_bps": room.entry_deposit_rate_bps,
            "countdown_seconds": room.countdown_seconds,
            "callout_interval_seconds": room.callout_interval_seconds,
            "starts_at": iso_utc(room.starts_at), "ends_at": iso_utc(room.ends_at),
            "current_position": room.current_position, "lot_count": int(lot_count or 0),
        }
        for room, lot_count in rows
    ]
    return {"items": items, "limit": limit, "offset": offset}


@router.get("/rooms/{room_id}")
def get_auction_room(room_id: uuid.UUID, db: Session = Depends(get_session)):
    room = db.get(AuctionRoom, room_id)
    if room is None:
        raise HTTPException(status_code=404, detail="Auction room not found")
    # Read-through safety net: advance callouts and close lots even when the
    # background scheduler is disabled (single-instance demo deployments).
    # Skip unnecessary lock/write round-trips for upcoming scheduled rooms.
    now = datetime.now(timezone.utc)
    if room.status == "live" or (room.status == "scheduled" and now >= utc_datetime(room.starts_at)):
        process_auction_room_tick(db, room_id, now)
        room = db.get(AuctionRoom, room_id)

    lot_rows = db.execute(
        select(AuctionRoomLot, AuctionSession, AuctionListing, SellerProfile)
        .outerjoin(AuctionSession, AuctionSession.id == AuctionRoomLot.auction_session_id)
        .outerjoin(AuctionListing, AuctionListing.id == AuctionSession.listing_id)
        .outerjoin(SellerProfile, SellerProfile.id == AuctionListing.seller_profile_id)
        .where(AuctionRoomLot.room_id == room.id)
        .order_by(AuctionRoomLot.position)
    ).all()

    session_ids = [lot.auction_session_id for lot, *_ in lot_rows]
    lot_ids = [lot.id for lot, *_ in lot_rows]
    listing_ids = [listing.id for _, _, listing, _ in lot_rows if listing is not None]
    image_urls_by_listing = _listing_image_urls_bulk(db, listing_ids)

    highest_by_session: dict[uuid.UUID, tuple[uuid.UUID, int]] = {}
    if session_ids:
        ranked_bids = (
            select(
                Bid.auction_session_id.label("session_id"),
                Bid.id.label("bid_id"),
                Bid.amount_minor.label("amount_minor"),
                func.row_number()
                .over(
                    partition_by=Bid.auction_session_id,
                    order_by=(Bid.amount_minor.desc(), Bid.sequence_number.asc()),
                )
                .label("rn"),
            )
            .where(Bid.auction_session_id.in_(session_ids))
            .subquery()
        )
        for sid, bid_id, amount_minor in db.execute(
            select(ranked_bids.c.session_id, ranked_bids.c.bid_id, ranked_bids.c.amount_minor)
            .where(ranked_bids.c.rn == 1)
        ).all():
            highest_by_session[sid] = (bid_id, int(amount_minor))

    callouts_by_lot: dict[uuid.UUID, list[dict[str, object]]] = {lid: [] for lid in lot_ids}
    if lot_ids:
        for room_lot_id, seq_num, callout_cnt, bid_id, amount_minor, occurred_at in db.execute(
            select(
                AuctionRoomCalloutEvent.room_lot_id,
                AuctionRoomCalloutEvent.sequence_number,
                AuctionRoomCalloutEvent.callout_count,
                AuctionRoomCalloutEvent.bid_id,
                AuctionRoomCalloutEvent.amount_minor,
                AuctionRoomCalloutEvent.occurred_at,
            )
            .where(AuctionRoomCalloutEvent.room_lot_id.in_(lot_ids))
            .order_by(AuctionRoomCalloutEvent.room_lot_id, AuctionRoomCalloutEvent.sequence_number)
        ).all():
            callouts_by_lot[room_lot_id].append({
                "sequence_number": seq_num,
                "callout_count": callout_cnt,
                "bid_id": str(bid_id) if bid_id else None,
                "amount_minor": amount_minor,
                "occurred_at": iso_utc(occurred_at),
            })

    output = []
    for lot, session, listing, seller in lot_rows:
        seller_name = seller.seller_name if seller else None
        highest = highest_by_session.get(lot.auction_session_id)
        highest_id, highest_amount = highest if highest is not None else (None, None)
        output.append({
            "room_lot_id": str(lot.id), "position": lot.position, "status": lot.status,
            "title": listing.title if listing else "Unavailable lot",
            "description": listing.description if listing else "",
            "condition_code": listing.condition_code if listing else "unknown",
            "image_url": image_urls_by_listing.get(listing.id) if listing else None,
            "seller_name": seller_name,
            "auction_session_id": str(lot.auction_session_id),
            "current_bid_id": str(highest_id) if highest_id else None,
            "current_bid_minor": highest_amount,
            "minimum_bid_minor": (highest_amount + session.minimum_increment_minor) if (highest_amount is not None and session) else (session.starting_bid_minor if session else 0),
            "minimum_increment_minor": session.minimum_increment_minor if session else 0,
            "callout_count": lot.callout_count,
            "callout_due_at": iso_utc(lot.callout_due_at),
            "callouts": callouts_by_lot.get(lot.id, []),
            "ends_at": iso_utc(session.ends_at) if session else None,
            "winner_user_id": str(lot.winner_user_id) if lot.winner_user_id else None,
            "product_deposit_minor": lot.product_deposit_minor,
        })
    return {
        "room_id": str(room.id), "title": room.title, "description": room.description,
        "status": room.status, "entry_deposit_minor": room.entry_deposit_minor,
        "entry_deposit_rate_bps": room.entry_deposit_rate_bps,
        "countdown_seconds": room.countdown_seconds,
        "callout_interval_seconds": room.callout_interval_seconds,
        "current_position": room.current_position, "starts_at": iso_utc(room.starts_at),
        "ends_at": iso_utc(room.ends_at), "lots": output,
    }


@router.get("/rooms/{room_id}/me")
def get_my_auction_room_participation(
    room_id: uuid.UUID,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    participant = db.execute(select(AuctionRoomParticipant).where(
        AuctionRoomParticipant.room_id == room_id,
        AuctionRoomParticipant.user_id == current.user.id,
    )).scalar_one_or_none()
    if participant is None:
        return {"status": "not_joined", "entry_deposit_minor": 0}
    return {
        "participant_id": str(participant.id),
        "status": participant.status,
        "entry_deposit_minor": participant.entry_deposit_minor,
        "deposit_paid_at": iso_utc(participant.deposit_paid_at),
        "deposit_refunded_at": iso_utc(participant.deposit_refunded_at),
    }


@router.post("/rooms/{room_id}/join")
def join_auction_room(room_id: uuid.UUID, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    room = db.execute(select(AuctionRoom).where(AuctionRoom.id == room_id).with_for_update()).scalar_one_or_none()
    if room is None:
        raise HTTPException(status_code=404, detail="Auction room not found")
    if room.status not in {"scheduled", "live"}:
        raise HTTPException(status_code=409, detail="Auction room is not accepting participants")
    participant = db.execute(select(AuctionRoomParticipant).where(
        AuctionRoomParticipant.room_id == room.id,
        AuctionRoomParticipant.user_id == current.user.id,
    )).scalar_one_or_none()
    if participant is not None:
        db.commit()
        db.refresh(participant)
        return {
            "participant_id": str(participant.id),
            "status": participant.status,
            "entry_deposit_minor": participant.entry_deposit_minor,
            "confirmation_required": participant.status == "deposit_pending",
        }

    now = datetime.now(timezone.utc)
    session_pass = consume_pass(db, current.user.id)
    if session_pass is not None:
        participant = AuctionRoomParticipant(
            room_id=room.id,
            user_id=current.user.id,
            entry_deposit_minor=0,
            status="active",
            deposit_paid_at=now,
        )
        db.add(participant)
        db.flush()
        _advance_room_if_entry_ready(db, room, now)
        db.commit()
        db.refresh(participant)
        return {
            "participant_id": str(participant.id),
            "status": participant.status,
            "entry_deposit_minor": 0,
            "confirmation_required": False,
            "session_pass_used": True,
        }

    participant = AuctionRoomParticipant(
        room_id=room.id,
        user_id=current.user.id,
        entry_deposit_minor=room.entry_deposit_minor,
        status="deposit_pending" if room.entry_deposit_minor else "active",
        deposit_paid_at=now if room.entry_deposit_minor == 0 else None,
    )
    db.add(participant)
    db.flush()
    if room.entry_deposit_minor == 0:
        _advance_room_if_entry_ready(db, room, now)
    db.commit()
    db.refresh(participant)
    return {
        "participant_id": str(participant.id),
        "status": participant.status,
        "entry_deposit_minor": participant.entry_deposit_minor,
        "confirmation_required": participant.status == "deposit_pending",
    }


@router.post("/rooms/{room_id}/entry-deposit/confirm")
def confirm_room_entry_deposit(room_id: uuid.UUID, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    room = db.execute(select(AuctionRoom).where(AuctionRoom.id == room_id).with_for_update()).scalar_one_or_none()
    if room is None:
        raise HTTPException(status_code=404, detail="Auction room not found")
    participant = db.execute(select(AuctionRoomParticipant).where(
        AuctionRoomParticipant.room_id == room.id,
        AuctionRoomParticipant.user_id == current.user.id,
    ).with_for_update()).scalar_one_or_none()
    if participant is None:
        raise HTTPException(status_code=404, detail="Room participant not found")
    if participant.status == "active":
        return {"participant_id": str(participant.id), "status": participant.status, "idempotent": True}
    if participant.status != "deposit_pending":
        raise HTTPException(status_code=409, detail="Entry deposit cannot be confirmed")
    now = datetime.now(timezone.utc)
    if participant.entry_deposit_minor:
        debit(
            db,
            current.user.id,
            participant.entry_deposit_minor,
            transaction_type="room_entry_deposit",
            description=f"Cọc vào phòng đấu giá {room.title}",
            reference_type="auction_room",
            reference_id=room.id,
        )
        db.add(AuctionRoomDepositEvent(
            participant_id=participant.id,
            event_type="entry_deposit",
            amount_minor=participant.entry_deposit_minor,
            status="confirmed",
            reference_code=f"ROOM-ENTRY-{secrets.token_hex(8).upper()}",
        ))
    participant.status = "active"
    participant.deposit_paid_at = now
    _advance_room_if_entry_ready(db, room, now)
    db.commit()
    return {"participant_id": str(participant.id), "status": participant.status, "payment_mode": "wallet"}


@router.post("/rooms/{room_id}/entry-deposit/refund")
def refund_room_entry_deposit(room_id: uuid.UUID, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    room = db.execute(select(AuctionRoom).where(AuctionRoom.id == room_id).with_for_update()).scalar_one_or_none()
    if room is None:
        raise HTTPException(status_code=404, detail="Auction room not found")
    participant = db.execute(select(AuctionRoomParticipant).where(
        AuctionRoomParticipant.room_id == room.id,
        AuctionRoomParticipant.user_id == current.user.id,
    ).with_for_update()).scalar_one_or_none()
    if participant is None:
        raise HTTPException(status_code=404, detail="Room participant not found")
    if participant.deposit_refunded_at is not None or participant.status == "refunded":
        return {"participant_id": str(participant.id), "status": participant.status, "refunded_minor": 0, "idempotent": True}
    if room.status != "completed":
        raise HTTPException(status_code=409, detail="Phòng đấu giá chưa kết thúc")
    unpaid_won_lot = db.execute(
        select(func.count(AuctionRoomLot.id)).where(
            AuctionRoomLot.room_id == room.id,
            AuctionRoomLot.winner_user_id == current.user.id,
            AuctionRoomLot.status == "awaiting_product_deposit",
        )
    ).scalar_one()
    if unpaid_won_lot:
        raise HTTPException(status_code=409, detail="Cần hoàn tất cọc sản phẩm lô thắng trước khi hoàn cọc phiên")
    now = datetime.now(timezone.utc)
    refunded_minor = participant.entry_deposit_minor
    participant.deposit_refunded_at = now
    participant.status = "refunded"
    if refunded_minor > 0:
        credit(
            db,
            current.user.id,
            refunded_minor,
            transaction_type="room_entry_refund",
            description=f"Hoàn cọc phòng đấu giá {room.title}",
            reference_type="auction_room",
            reference_id=room.id,
        )
        db.add(AuctionRoomDepositEvent(
            participant_id=participant.id,
            event_type="entry_refund",
            amount_minor=refunded_minor,
            status="confirmed",
            reference_code=f"ROOM-REFUND-{secrets.token_hex(8).upper()}",
        ))
    db.commit()
    return {"participant_id": str(participant.id), "status": participant.status, "refunded_minor": refunded_minor}


@router.post("/rooms/{room_id}/tick")
def tick_auction_room(room_id: uuid.UUID, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    room = db.execute(select(AuctionRoom).where(AuctionRoom.id == room_id).with_for_update()).scalar_one_or_none()
    if room is None:
        raise HTTPException(status_code=404, detail="Auction room not found")
    participant = db.execute(select(AuctionRoomParticipant).where(
        AuctionRoomParticipant.room_id == room.id,
        AuctionRoomParticipant.user_id == current.user.id,
        AuctionRoomParticipant.status == "active",
    )).scalar_one_or_none()
    if participant is None:
        raise HTTPException(status_code=403, detail="Join the room and confirm entry deposit first")
    return process_auction_room_tick(db, room_id)


def process_auction_room_tick(db: Session, room_id: uuid.UUID, now: datetime | None = None) -> dict[str, object] | None:
    room = db.execute(select(AuctionRoom).where(AuctionRoom.id == room_id).with_for_update()).scalar_one_or_none()
    if room is None or room.status not in {"scheduled", "live"}:
        return None
    now = now or datetime.now(timezone.utc)
    mutated = False
    if room.status == "scheduled":
        mutated = _advance_room_if_entry_ready(db, room, now)
    lot = db.execute(select(AuctionRoomLot).where(
        AuctionRoomLot.room_id == room.id,
        AuctionRoomLot.position == room.current_position,
    ).with_for_update()).scalar_one_or_none() if room.current_position else None
    event = None
    if lot is not None and lot.status == "bidding" and lot.callout_due_at:
        session = db.get(AuctionSession, lot.auction_session_id)
        if lot.callout_count < 3 and now >= utc_datetime(lot.callout_due_at):
            sequence_number = db.execute(
                select(func.coalesce(func.max(AuctionRoomCalloutEvent.sequence_number), 0))
                .where(AuctionRoomCalloutEvent.room_lot_id == lot.id)
            ).scalar_one()
            while lot.callout_count < 3 and now >= utc_datetime(lot.callout_due_at):
                callout_at = utc_datetime(lot.callout_due_at)
                lot.callout_count += 1
                highest_at_call = db.execute(
                    select(Bid).where(
                        Bid.auction_session_id == session.id,
                        Bid.accepted_at <= callout_at,
                    ).order_by(Bid.amount_minor.desc(), Bid.sequence_number.asc()).limit(1)
                ).scalar_one_or_none()
                # Increment locally: the session disables autoflush, so re-querying
                # MAX() inside the loop would reuse the same sequence number.
                sequence_number += 1
                callout_amount = highest_at_call.amount_minor if highest_at_call else session.starting_bid_minor
                db.add(AuctionRoomCalloutEvent(
                    room_lot_id=lot.id,
                    sequence_number=sequence_number,
                    callout_count=lot.callout_count,
                    bid_id=highest_at_call.id if highest_at_call else None,
                    amount_minor=callout_amount,
                    occurred_at=callout_at,
                ))
                event = {
                    "type": "callout",
                    "callout_count": lot.callout_count,
                    "amount_minor": callout_amount,
                    "sequence_number": sequence_number,
                }
                lot.callout_due_at = callout_at + timedelta(seconds=room.callout_interval_seconds)
                mutated = True

        if now >= utc_datetime(session.ends_at) and lot.callout_count >= 3:
            highest = db.execute(select(Bid).where(Bid.auction_session_id == session.id)
                .order_by(Bid.amount_minor.desc(), Bid.sequence_number.asc()).limit(1)).scalar_one_or_none()
            if highest is None:
                lot.status = "ended_no_bids"
                session.status = "ended_no_bids"
                session.settled_at = now
                event = {"type": "lot_closed_no_bids", "callout_count": 3}
                _room_advance(db, room, now)
            else:
                lot.status = "awaiting_product_deposit"
                lot.winner_user_id = highest.bidder_user_id
                lot.winning_bid_id = highest.id
                lot.product_deposit_minor = max(1, (highest.amount_minor * room.lot_deposit_rate_bps + 9999) // 10000)
                session.status = "ended_with_winner"
                session.settled_at = now
                event = {"type": "lot_won", "callout_count": 3, "winner_user_id": str(highest.bidder_user_id), "winning_amount_minor": highest.amount_minor, "product_deposit_minor": lot.product_deposit_minor}
            mutated = True

    result = {
        "room_id": str(room.id),
        "room_status": room.status,
        "current_position": room.current_position,
        "event": event,
    }
    if mutated:
        db.commit()
    else:
        db.rollback()
    return result


@router.post("/rooms/{room_id}/lots/{position}/product-deposit/confirm")
def confirm_lot_product_deposit(room_id: uuid.UUID, position: int, current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    room = db.execute(select(AuctionRoom).where(AuctionRoom.id == room_id).with_for_update()).scalar_one_or_none()
    lot = db.execute(select(AuctionRoomLot).where(
        AuctionRoomLot.room_id == room_id, AuctionRoomLot.position == position,
    ).with_for_update()).scalar_one_or_none()
    if room is None or lot is None:
        raise HTTPException(status_code=404, detail="Room lot not found")
    if lot.winner_user_id != current.user.id:
        raise HTTPException(status_code=404, detail="Room lot not found")
    if lot.status == "sold":
        return {"room_lot_id": str(lot.id), "status": lot.status, "idempotent": True}
    if lot.status != "awaiting_product_deposit" or not lot.product_deposit_minor:
        raise HTTPException(status_code=409, detail="Lot is not awaiting winner deposit")
    participant = db.execute(select(AuctionRoomParticipant).where(
        AuctionRoomParticipant.room_id == room.id,
        AuctionRoomParticipant.user_id == current.user.id,
    ).with_for_update()).scalar_one()
    now = datetime.now(timezone.utc)
    debit(
        db,
        current.user.id,
        lot.product_deposit_minor,
        transaction_type="room_product_deposit",
        description=f"Cọc sản phẩm thắng lô {lot.position} · {room.title}",
        reference_type="auction_room",
        reference_id=room.id,
    )
    db.add(AuctionRoomDepositEvent(
        participant_id=participant.id, room_lot_id=lot.id,
        event_type="product_deposit", amount_minor=lot.product_deposit_minor,
        status="confirmed", reference_code=f"ROOM-LOT-{secrets.token_hex(8).upper()}",
    ))
    session = db.get(AuctionSession, lot.auction_session_id)
    listing = db.get(AuctionListing, session.listing_id)
    seller = db.get(SellerProfile, listing.seller_profile_id)
    winning_bid = db.get(Bid, lot.winning_bid_id)
    if session is None or listing is None or seller is None or winning_bid is None:
        raise HTTPException(status_code=409, detail="Winning lot records are incomplete")
    order = AuctionOrder(
        order_number=f"AUC-ROOM-{now.strftime('%Y%m%d')}-{secrets.token_hex(4).upper()}",
        auction_session_id=session.id,
        winning_bid_id=winning_bid.id,
        buyer_user_id=current.user.id,
        seller_profile_id=seller.id,
        status="awaiting_payment",
        payment_status="deposit_paid",
        currency_code=session.currency_code,
        winning_amount_minor=winning_bid.amount_minor,
        buyer_fee_minor=0,
        shipping_quote_minor=0,
        total_due_minor=winning_bid.amount_minor,
        deposit_paid_minor=lot.product_deposit_minor,
        payment_due_at=now + timedelta(hours=24),
        awarded_at=now,
    )
    db.add(order)
    db.flush()
    db.add(PaymentAttempt(
        auction_order_id=order.id,
        attempt_number=1,
        provider_code="SIMULATED",
        status="created",
        amount_minor=max(order.total_due_minor - order.deposit_paid_minor, 0),
        currency_code=order.currency_code,
        idempotency_key=f"h2h-auction-room-{order.id}-1",
    ))
    lot.status = "sold"
    lot.sold_at = now
    _room_advance(db, room, now)
    db.commit()
    return {
        "room_lot_id": str(lot.id), "status": lot.status,
        "next_position": room.current_position, "payment_mode": "confirmed",
        "auction_order_id": str(order.id), "remaining_due_minor": max(order.total_due_minor - order.deposit_paid_minor, 0),
    }


@router.get("/orders/me", summary="List current buyer's won auction orders")
def list_my_auction_orders(
    limit: int = Query(default=50, ge=1, le=100),
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    orders = db.execute(
        select(AuctionOrder)
        .where(AuctionOrder.buyer_user_id == current.user.id)
        .order_by(AuctionOrder.created_at.desc())
        .limit(limit)
    ).scalars().all()
    session_ids = [o.auction_session_id for o in orders]
    sessions_by_id = {
        s.id: s
        for s in db.execute(select(AuctionSession).where(AuctionSession.id.in_(session_ids))).scalars().all()
    } if session_ids else {}
    listing_ids = [s.listing_id for s in sessions_by_id.values()]
    listings_by_id = {
        row.id: row
        for row in db.execute(select(AuctionListing).where(AuctionListing.id.in_(listing_ids))).scalars().all()
    } if listing_ids else {}

    items = []
    for order in orders:
        session = sessions_by_id.get(order.auction_session_id)
        listing = listings_by_id.get(session.listing_id) if session else None
        items.append({
            "order_id": str(order.id),
            "order_number": order.order_number,
            "auction_session_id": str(order.auction_session_id),
            "listing_title": listing.title if listing else "Auction item",
            "status": order.status,
            "payment_status": order.payment_status,
            "currency_code": order.currency_code,
            "winning_amount_minor": order.winning_amount_minor,
            "deposit_paid_minor": order.deposit_paid_minor,
            "total_due_minor": order.total_due_minor,
            "remaining_due_minor": max(order.total_due_minor - order.deposit_paid_minor, 0),
            "payment_due_at": iso_utc(order.payment_due_at),
            "paid_at": iso_utc(order.paid_at),
        })
    return {"items": items}


@router.post("/orders/{order_id}/pay-wallet", summary="Settle remaining auction order balance via H2H wallet")
def pay_auction_order_with_wallet(
    order_id: uuid.UUID,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    order = db.execute(
        select(AuctionOrder).where(AuctionOrder.id == order_id).with_for_update()
    ).scalar_one_or_none()
    if order is None or order.buyer_user_id != current.user.id:
        raise HTTPException(status_code=404, detail="Auction order not found")
    if order.payment_status == "paid" and order.status == "paid":
        return {
            "order_id": str(order.id), "order_number": order.order_number,
            "order_status": order.status, "payment_status": order.payment_status,
            "amount_charged_minor": 0, "idempotent": True,
        }
    if order.status != "awaiting_payment":
        raise HTTPException(status_code=409, detail="Auction order is not awaiting payment")

    now = datetime.now(timezone.utc)
    if now > utc_datetime(order.payment_due_at):
        raise HTTPException(status_code=409, detail="Auction order payment window has expired")

    remaining_minor = max(order.total_due_minor - order.deposit_paid_minor, 0)
    if remaining_minor > 0:
        debit(
            db,
            current.user.id,
            remaining_minor,
            transaction_type="auction_balance",
            description=f"Thanh toán số dư đấu giá {order.order_number}",
            reference_type="auction_order",
            reference_id=order.id,
        )

    attempt = db.execute(
        select(PaymentAttempt)
        .where(PaymentAttempt.auction_order_id == order.id)
        .order_by(PaymentAttempt.attempt_number.desc())
        .with_for_update()
    ).scalars().first()
    if attempt is not None:
        attempt.status = "succeeded"
        attempt.confirmed_at = now

    order.status = "paid"
    order.payment_status = "paid"
    order.paid_at = now
    db.commit()
    return {
        "order_id": str(order.id), "order_number": order.order_number,
        "order_status": order.status, "payment_status": order.payment_status,
        "amount_charged_minor": remaining_minor, "payment_method": "wallet", "idempotent": False,
    }


@router.get("", summary="List auction sessions")
def list_auctions(
    db: Session = Depends(get_session),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
):
    now = datetime.now(timezone.utc)
    bid_stats_sq = (
        select(
            Bid.auction_session_id.label("session_id"),
            func.max(Bid.amount_minor).label("max_bid"),
            func.count(Bid.id).label("bid_cnt"),
        )
        .group_by(Bid.auction_session_id)
        .subquery()
    )
    in_room_exists = exists(
        select(1).where(AuctionRoomLot.auction_session_id == AuctionSession.id)
    )
    rows = db.execute(
        select(
            AuctionSession,
            AuctionListing,
            SellerProfile,
            bid_stats_sq.c.max_bid,
            func.coalesce(bid_stats_sq.c.bid_cnt, 0),
        )
        .join(AuctionListing, AuctionListing.id == AuctionSession.listing_id)
        .outerjoin(SellerProfile, SellerProfile.id == AuctionListing.seller_profile_id)
        .outerjoin(bid_stats_sq, bid_stats_sq.c.session_id == AuctionSession.id)
        .where(AuctionListing.moderation_status == "approved")
        .where(~in_room_exists)
        .order_by(AuctionSession.ends_at.asc())
        .limit(limit)
        .offset(offset)
    ).all()
    if not rows:
        return {"items": [], "limit": limit, "offset": offset}

    listing_ids = [listing.id for _session, listing, *_ in rows]
    image_urls_by_listing = _listing_image_urls_bulk(db, listing_ids)

    items = []
    for session, listing, seller, highest, bid_cnt in rows:
        bid_count = int(bid_cnt or 0)
        current_amount = highest if highest is not None else session.starting_bid_minor
        minimum_bid = current_amount + session.minimum_increment_minor if highest is not None else session.starting_bid_minor

        effective_status = session.status
        starts_at = utc_datetime(session.starts_at)
        ends_at = utc_datetime(session.ends_at)
        if starts_at <= now < ends_at and effective_status == "scheduled":
            effective_status = "live"
        elif now >= ends_at:
            effective_status = "ended"

        items.append({
            "auction_session_id": str(session.id),
            "listing_id": str(listing.id),
            "title": listing.title,
            "description": listing.description,
            "condition_code": listing.condition_code,
            "defects_disclosure": listing.defects_disclosure,
            "included_items": listing.included_items,
            "image_url": image_urls_by_listing.get(listing.id),
            "seller_name": seller.seller_name if seller else None,
            "status": effective_status,
            "currency_code": session.currency_code,
            "starting_bid_minor": session.starting_bid_minor,
            "current_bid_minor": highest,
            "minimum_bid_minor": minimum_bid,
            "minimum_increment_minor": session.minimum_increment_minor,
            "bid_count": bid_count,
            "starts_at": iso_utc(session.starts_at),
            "ends_at": iso_utc(session.ends_at),
        })
    return {"items": items, "limit": limit, "offset": offset}


@router.get("/{auction_session_id}", summary="Get one auction session")
def get_auction(auction_session_id: uuid.UUID, db: Session = Depends(get_session)):
    session = db.get(AuctionSession, auction_session_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Auction session not found")
    listing = db.get(AuctionListing, session.listing_id)
    if listing is None:
        raise HTTPException(status_code=404, detail="Auction listing not found")
    seller = db.get(SellerProfile, listing.seller_profile_id)

    bids = db.execute(
        select(Bid).where(Bid.auction_session_id == session.id).order_by(Bid.accepted_at.desc(), Bid.sequence_number.desc())
    ).scalars().all()
    highest = bids[0] if bids else None
    now = datetime.now(timezone.utc)

    effective_status = session.status
    starts_at = utc_datetime(session.starts_at)
    ends_at = utc_datetime(session.ends_at)
    if starts_at <= now < ends_at and effective_status == "scheduled":
        effective_status = "live"
    elif now >= ends_at:
        effective_status = "ended"

    minimum_bid = (
        highest.amount_minor + session.minimum_increment_minor
        if highest is not None
        else session.starting_bid_minor
    )

    history = [{
        "bid_id": str(bid.id),
        "amount_minor": bid.amount_minor,
        "sequence_number": bid.sequence_number,
        "accepted_at": iso_utc(bid.accepted_at),
    } for bid in bids]

    return {
        "auction_session_id": str(session.id),
        "listing_id": str(listing.id),
        "title": listing.title,
        "description": listing.description,
        "condition_code": listing.condition_code,
        "defects_disclosure": listing.defects_disclosure,
        "included_items": listing.included_items,
        "provenance_note": listing.provenance_note,
        "image_url": _listing_image_url(db, listing.id),
        "seller_name": seller.seller_name if seller else None,
        "status": effective_status,
        "currency_code": session.currency_code,
        "starting_bid_minor": session.starting_bid_minor,
        "current_bid_minor": highest.amount_minor if highest else None,
        "minimum_bid_minor": minimum_bid,
        "minimum_increment_minor": session.minimum_increment_minor,
        "starts_at": iso_utc(session.starts_at),
        "ends_at": iso_utc(session.ends_at),
        "bid_history": history,
    }


@router.post("/{auction_session_id}/bids", status_code=status.HTTP_201_CREATED, summary="Place an immutable bid")
def place_bid(
    auction_session_id: uuid.UUID,
    payload: PlaceBidRequest,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    session = db.execute(
        select(AuctionSession)
        .where(AuctionSession.id == auction_session_id)
        .with_for_update()
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Auction session not found")

    listing = db.get(AuctionListing, session.listing_id)
    if listing is None or listing.moderation_status != "approved":
        raise HTTPException(status_code=409, detail="Auction listing is not approved")

    room_lot = db.execute(
        select(AuctionRoomLot).where(AuctionRoomLot.auction_session_id == session.id).with_for_update()
    ).scalar_one_or_none()
    room: AuctionRoom | None = None
    if room_lot is not None:
        room = db.execute(
            select(AuctionRoom).where(AuctionRoom.id == room_lot.room_id).with_for_update()
        ).scalar_one_or_none()
        participant = db.execute(
            select(AuctionRoomParticipant).where(
                AuctionRoomParticipant.room_id == room_lot.room_id,
                AuctionRoomParticipant.user_id == current.user.id,
                AuctionRoomParticipant.status == "active",
            )
        ).scalar_one_or_none()
        if room is None or room.status != "live" or room.current_position != room_lot.position or room_lot.status != "bidding":
            raise HTTPException(status_code=409, detail="This lot is not currently accepting bids")
        if participant is None:
            raise HTTPException(status_code=403, detail="Join the room and confirm entry deposit before bidding")

    bidder = current.user
    bidder_user_id = bidder.id
    if bidder.account_status != "active":
        raise HTTPException(status_code=404, detail="Active bidder account not found")

    seller = db.get(SellerProfile, listing.seller_profile_id)
    if seller is not None and seller.user_id == bidder_user_id:
        raise HTTPException(status_code=403, detail="Sellers cannot bid on their own listing")

    if payload.idempotency_key:
        existing = db.execute(
            select(Bid).where(
                Bid.auction_session_id == session.id,
                Bid.bidder_user_id == bidder_user_id,
                Bid.idempotency_key == payload.idempotency_key,
            )
        ).scalar_one_or_none()
        if existing:
            return {
                "accepted": True,
                "idempotent": True,
                "bid_id": str(existing.id),
                "amount_minor": existing.amount_minor,
            }

    now = datetime.now(timezone.utc)
    starts_at = utc_datetime(session.starts_at)
    ends_at = utc_datetime(session.ends_at)
    if now < starts_at:
        raise HTTPException(status_code=409, detail="Auction has not started")
    if now >= ends_at:
        raise HTTPException(status_code=409, detail="Auction has ended")

    highest = db.execute(
        select(Bid)
        .where(Bid.auction_session_id == session.id)
        .order_by(Bid.amount_minor.desc(), Bid.accepted_at.asc(), Bid.sequence_number.asc())
        .limit(1)
    ).scalar_one_or_none()

    minimum_bid = (
        highest.amount_minor + session.minimum_increment_minor
        if highest is not None
        else session.starting_bid_minor
    )
    if payload.amount_minor < minimum_bid:
        raise HTTPException(
            status_code=422,
            detail={"minimum_bid_minor": minimum_bid, "current_bid_minor": highest.amount_minor if highest else None},
        )

    sequence_number = db.execute(
        select(func.coalesce(func.max(Bid.sequence_number), 0) + 1)
        .where(Bid.auction_session_id == session.id)
    ).scalar_one()

    bid = Bid(
        auction_session_id=session.id,
        bidder_user_id=bidder_user_id,
        amount_minor=payload.amount_minor,
        currency_code=session.currency_code,
        sequence_number=sequence_number,
        idempotency_key=payload.idempotency_key,
        accepted_at=now,
    )
    db.add(bid)
    db.flush()

    if room is not None and room_lot is not None:
        session.ends_at = now + timedelta(seconds=room.countdown_seconds)
        room_lot.callout_count = 0
        room_lot.callout_due_at = now + timedelta(seconds=room.callout_interval_seconds)

    # Room lots use the room's own countdown + callout cycle. Applying the
    # single-session anti-sniping extension here would override the 10-15s
    # countdown with a much longer window.
    if room is None and session.anti_sniping_window_seconds > 0:
        remaining = (ends_at - now).total_seconds()
        if 0 < remaining <= session.anti_sniping_window_seconds:
            base_end = max(ends_at, now)
            session.ends_at = base_end + timedelta(seconds=session.anti_sniping_extension_seconds)

    db.commit()
    db.refresh(bid)
    return {
        "accepted": True,
        "idempotent": False,
        "bid_id": str(bid.id),
        "amount_minor": bid.amount_minor,
        "minimum_next_bid_minor": bid.amount_minor + session.minimum_increment_minor,
    }


@router.post("/{auction_session_id}/settle", summary="Settle ended auction")
def settle_auction(
    auction_session_id: uuid.UUID,
    current=Depends(require_role("MODERATOR", "ADMIN")),
    db: Session = Depends(get_session),
):
    session = db.execute(
        select(AuctionSession)
        .where(AuctionSession.id == auction_session_id)
        .with_for_update()
    ).scalar_one_or_none()
    if session is None:
        raise HTTPException(status_code=404, detail="Auction session not found")

    existing = db.execute(
        select(AuctionOrder).where(AuctionOrder.auction_session_id == session.id)
    ).scalar_one_or_none()
    if existing:
        return {
            "settled": True,
            "idempotent": True,
            "auction_order_id": str(existing.id),
            "winning_bid_id": str(existing.winning_bid_id),
        }

    now = datetime.now(timezone.utc)
    if now < utc_datetime(session.ends_at):
        raise HTTPException(status_code=409, detail="Auction has not ended")

    highest = db.execute(
        select(Bid)
        .where(Bid.auction_session_id == session.id)
        .order_by(Bid.amount_minor.desc(), Bid.accepted_at.asc(), Bid.sequence_number.asc())
        .limit(1)
    ).scalar_one_or_none()

    if highest is None:
        session.status = "ended_no_bids"
        session.settled_at = now
        db.commit()
        return {"settled": True, "winner": None, "status": session.status}

    listing = db.get(AuctionListing, session.listing_id)
    seller = db.get(SellerProfile, listing.seller_profile_id)
    winner = db.get(User, highest.bidder_user_id)
    if winner is None:
        raise HTTPException(status_code=409, detail="Winning bidder account missing")

    deadline = now + timedelta(hours=24)
    order_number = f"AUC-{datetime.now(timezone.utc).strftime('%Y%m%d')}-{secrets.token_hex(4).upper()}"
    order = AuctionOrder(
        order_number=order_number,
        auction_session_id=session.id,
        winning_bid_id=highest.id,
        buyer_user_id=winner.id,
        seller_profile_id=seller.id,
        status="awaiting_payment",
        payment_status="unpaid",
        currency_code=session.currency_code,
        winning_amount_minor=highest.amount_minor,
        buyer_fee_minor=0,
        shipping_quote_minor=0,
        total_due_minor=highest.amount_minor,
        payment_due_at=deadline,
        awarded_at=now,
    )
    db.add(order)
    db.flush()

    attempt = PaymentAttempt(
        auction_order_id=order.id,
        attempt_number=1,
        provider_code="SIMULATED",
        status="created",
        amount_minor=order.total_due_minor,
        currency_code=order.currency_code,
        idempotency_key=f"h2h-auction-{order.id}-1",
    )
    db.add(attempt)
    session.status = "ended_with_winner"
    session.settled_at = now
    db.commit()
    db.refresh(order)

    return {
        "settled": True,
        "idempotent": False,
        "auction_order_id": str(order.id),
        "winning_bid_id": str(highest.id),
        "winner_user_id": str(winner.id),
        "payment_deadline": deadline.isoformat(),
    }
