from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.cache import PUBLIC_CATALOG_CACHE_CONTROL

from app.db.models.identity import User
from app.db.models.storefront import (
    JournalComment,
    JournalPost,
    JournalPostLike,
    JournalSubscription,
    SessionPass,
    UserWallet,
    WalletTransaction,
)
from app.db.session import get_session
from app.identity.auth import CurrentUser, get_current_user
from app.storefront.wallet import (
    available_pass_count,
    credit,
    debit,
    get_or_create_wallet,
)

router = APIRouter(prefix="/api/v1", tags=["storefront"])


class WalletAmountRequest(BaseModel):
    amount_minor: int = Field(gt=0, le=50_000_000)


class JournalCommentRequest(BaseModel):
    body: str = Field(min_length=2, max_length=1200)


@router.get("/journal", summary="List published journal posts")
def list_journal(
    response: Response,
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_session),
):
    response.headers["Cache-Control"] = PUBLIC_CATALOG_CACHE_CONTROL
    comment_sq = (
        select(JournalComment.post_id.label("post_id"), func.count(JournalComment.id).label("cnt"))
        .group_by(JournalComment.post_id)
        .subquery()
    )
    like_sq = (
        select(JournalPostLike.post_id.label("post_id"), func.count(JournalPostLike.id).label("cnt"))
        .group_by(JournalPostLike.post_id)
        .subquery()
    )
    subscriber_scalar = select(func.count(JournalSubscription.id)).scalar_subquery()
    rows = db.execute(
        select(
            JournalPost,
            func.coalesce(comment_sq.c.cnt, 0),
            func.coalesce(like_sq.c.cnt, 0),
            subscriber_scalar,
        )
        .outerjoin(comment_sq, comment_sq.c.post_id == JournalPost.id)
        .outerjoin(like_sq, like_sq.c.post_id == JournalPost.id)
        .where(JournalPost.status == "published")
        .order_by(JournalPost.published_at.desc().nullslast(), JournalPost.created_at.desc())
        .limit(limit)
        .offset(offset)
    ).all()
    subscriber_count = int(rows[0][3]) if rows else _subscriber_count(db)
    return {
        "items": [
            {
                "id": str(post.id),
                "slug": post.slug,
                "title": post.title,
                "body": post.body,
                "image_url": post.image_url,
                "published_at": post.published_at.isoformat() if post.published_at else None,
                "comment_count": int(comment_cnt or 0),
                "like_count": int(like_cnt or 0),
                "view_count": int(post.view_count or 0),
            }
            for post, comment_cnt, like_cnt, _sub_cnt in rows
        ],
        "subscriber_count": subscriber_count,
        "limit": limit,
        "offset": offset,
    }


@router.get("/journal/{post_id}/comments", summary="List comments on a journal post")
def list_journal_comments(
    post_id: uuid.UUID,
    response: Response,
    limit: int = Query(default=50, ge=1, le=200),
    db: Session = Depends(get_session),
):
    post_exists = db.execute(
        select(JournalPost.id).where(JournalPost.id == post_id, JournalPost.status == "published")
    ).scalar_one_or_none()
    if post_exists is None:
        raise HTTPException(status_code=404, detail="Journal post not found")
    response.headers["Cache-Control"] = PUBLIC_CATALOG_CACHE_CONTROL
    rows = db.execute(
        select(JournalComment, User.display_name)
        .join(User, User.id == JournalComment.user_id)
        .where(JournalComment.post_id == post_id)
        .order_by(JournalComment.created_at.asc())
        .limit(limit)
    ).all()
    return {
        "items": [
            {
                "id": str(comment.id),
                "body": comment.body,
                "author_name": author_name,
                "created_at": comment.created_at.isoformat(),
            }
            for comment, author_name in rows
        ]
    }


@router.post(
    "/journal/{post_id}/comments",
    status_code=status.HTTP_201_CREATED,
    summary="Comment on a journal post",
)
def create_journal_comment(
    post_id: uuid.UUID,
    payload: JournalCommentRequest,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    post = db.get(JournalPost, post_id)
    if post is None or post.status != "published":
        raise HTTPException(status_code=404, detail="Journal post not found")
    cleaned_body = payload.body.strip()
    if len(cleaned_body) < 2:
        raise HTTPException(status_code=422, detail="Comment must contain at least 2 visible characters")
    comment = JournalComment(
        post_id=post.id,
        user_id=current.user.id,
        body=cleaned_body,
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return {
        "id": str(comment.id),
        "body": comment.body,
        "author_name": current.user.display_name,
        "created_at": comment.created_at.isoformat(),
    }


def _subscriber_count(db: Session) -> int:
    return int(db.execute(select(func.count(JournalSubscription.id))).scalar_one())


@router.get("/journal/liked", summary="List journal posts liked by the current user")
def list_liked_journal_posts(
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    post_ids = db.execute(
        select(JournalPostLike.post_id).where(JournalPostLike.user_id == current.user.id)
    ).scalars().all()
    return {"post_ids": [str(post_id) for post_id in post_ids]}


@router.get("/journal/subscription", summary="Get the current user's journal subscription")
def get_journal_subscription(
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    subscribed = db.execute(
        select(JournalSubscription).where(JournalSubscription.user_id == current.user.id)
    ).scalar_one_or_none() is not None
    return {"subscribed": subscribed, "subscriber_count": _subscriber_count(db)}


@router.post("/journal/subscribe", summary="Subscribe to new journal posts")
def subscribe_journal(
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    existing = db.execute(
        select(JournalSubscription).where(JournalSubscription.user_id == current.user.id)
    ).scalar_one_or_none()
    if existing is None:
        db.add(JournalSubscription(user_id=current.user.id))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
    return {"subscribed": True, "subscriber_count": _subscriber_count(db)}


@router.delete("/journal/subscribe", summary="Unsubscribe from journal posts")
def unsubscribe_journal(
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    existing = db.execute(
        select(JournalSubscription).where(JournalSubscription.user_id == current.user.id)
    ).scalar_one_or_none()
    if existing is not None:
        db.delete(existing)
        db.commit()
    return {"subscribed": False, "subscriber_count": _subscriber_count(db)}


@router.post("/journal/{post_id}/like", summary="Toggle a like on a journal post")
def toggle_journal_like(
    post_id: uuid.UUID,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    post = db.get(JournalPost, post_id)
    if post is None or post.status != "published":
        raise HTTPException(status_code=404, detail="Journal post not found")
    existing = db.execute(
        select(JournalPostLike).where(
            JournalPostLike.post_id == post.id,
            JournalPostLike.user_id == current.user.id,
        )
    ).scalar_one_or_none()
    if existing is None:
        db.add(JournalPostLike(post_id=post.id, user_id=current.user.id))
        liked = True
    else:
        db.delete(existing)
        liked = False
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        liked = True
    like_count = db.execute(
        select(func.count(JournalPostLike.id)).where(JournalPostLike.post_id == post.id)
    ).scalar_one()
    return {"liked": liked, "like_count": int(like_count)}


@router.post("/journal/{post_id}/view", summary="Record a view on a journal post")
def record_journal_view(
    post_id: uuid.UUID,
    db: Session = Depends(get_session),
):
    result = db.execute(
        update(JournalPost)
        .where(JournalPost.id == post_id, JournalPost.status == "published")
        .values(view_count=func.coalesce(JournalPost.view_count, 0) + 1)
        .returning(JournalPost.view_count)
    ).scalar_one_or_none()
    if result is None:
        raise HTTPException(status_code=404, detail="Journal post not found")
    db.commit()
    return {"view_count": int(result)}


def _wallet_payload(db: Session, user_id, wallet: UserWallet | None = None) -> dict[str, object]:
    if wallet is not None:
        return {
            "balance_minor": wallet.balance_minor,
            "escrow_minor": wallet.escrow_minor,
            "currency_code": wallet.currency_code,
            "session_passes": available_pass_count(db, user_id),
        }

    pass_count_scalar = (
        select(func.count(SessionPass.id))
        .where(SessionPass.user_id == user_id, SessionPass.status == "available")
        .scalar_subquery()
    )
    row = db.execute(
        select(UserWallet, pass_count_scalar).where(UserWallet.user_id == user_id)
    ).one_or_none()
    if row is not None:
        existing_wallet, pass_count = row
        return {
            "balance_minor": existing_wallet.balance_minor,
            "escrow_minor": existing_wallet.escrow_minor,
            "currency_code": existing_wallet.currency_code,
            "session_passes": int(pass_count or 0),
        }

    created_wallet = get_or_create_wallet(db, user_id)
    db.commit()
    return {
        "balance_minor": created_wallet.balance_minor,
        "escrow_minor": created_wallet.escrow_minor,
        "currency_code": created_wallet.currency_code,
        "session_passes": available_pass_count(db, user_id),
    }


@router.get("/wallet", summary="Get the current user's wallet")
def get_wallet(current: CurrentUser = Depends(get_current_user), db: Session = Depends(get_session)):
    return _wallet_payload(db, current.user.id)


@router.post("/wallet/topup", summary="Top up the H2H wallet")
def top_up_wallet(
    payload: WalletAmountRequest,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    wallet = credit(
        db,
        current.user.id,
        payload.amount_minor,
        transaction_type="topup",
        description="Nạp tiền vào Ví H²H",
    )
    balance_minor = wallet.balance_minor
    escrow_minor = wallet.escrow_minor
    currency_code = wallet.currency_code
    db.commit()
    return {
        "balance_minor": balance_minor,
        "escrow_minor": escrow_minor,
        "currency_code": currency_code,
        "session_passes": available_pass_count(db, current.user.id),
    }


@router.post("/wallet/withdraw", summary="Withdraw from the H2H wallet")
def withdraw_wallet(
    payload: WalletAmountRequest,
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    wallet = debit(
        db,
        current.user.id,
        payload.amount_minor,
        transaction_type="withdraw",
        description="Rút tiền từ Ví H²H",
    )
    balance_minor = wallet.balance_minor
    escrow_minor = wallet.escrow_minor
    currency_code = wallet.currency_code
    db.commit()
    return {
        "balance_minor": balance_minor,
        "escrow_minor": escrow_minor,
        "currency_code": currency_code,
        "session_passes": available_pass_count(db, current.user.id),
    }


@router.get("/wallet/transactions", summary="List wallet transactions")
def list_wallet_transactions(
    limit: int = Query(default=50, ge=1, le=200),
    current: CurrentUser = Depends(get_current_user),
    db: Session = Depends(get_session),
):
    wallet = get_or_create_wallet(db, current.user.id)
    db.commit()
    transactions = db.execute(
        select(WalletTransaction)
        .where(WalletTransaction.wallet_id == wallet.id)
        .order_by(WalletTransaction.created_at.desc())
        .limit(limit)
    ).scalars().all()
    return {
        "items": [
            {
                "id": str(item.id),
                "transaction_type": item.transaction_type,
                "amount_minor": item.amount_minor,
                "balance_after_minor": item.balance_after_minor,
                "description": item.description,
                "reference_type": item.reference_type,
                "reference_id": str(item.reference_id) if item.reference_id else None,
                "created_at": item.created_at.isoformat(),
            }
            for item in transactions
        ]
    }
