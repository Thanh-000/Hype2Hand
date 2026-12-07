from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import secrets
import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models.identity import AuthSession, Role, User, UserRole
from app.db.session import get_session

router = APIRouter(prefix="/api/v1/auth", tags=["identity"])


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str = Field(min_length=8, max_length=128)
    display_name: str = Field(min_length=2, max_length=120)


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=320)
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user_id: uuid.UUID
    display_name: str
    roles: list[str]


def hash_password(password: str, salt: str | None = None) -> str:
    salt_value = salt or secrets.token_hex(16)
    derived = hashlib.pbkdf2_hmac("sha256", password.encode(), salt_value.encode(), 120_000)
    return f"pbkdf2_sha256$120000${salt_value}${derived.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algorithm, iterations, salt, digest = stored.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        candidate = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), int(iterations)).hex()
        return hmac.compare_digest(candidate, digest)
    except (ValueError, OverflowError):
        return False


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _roles(db: Session, user_id: uuid.UUID) -> list[str]:
    rows = db.execute(
        select(Role.code)
        .join(UserRole, UserRole.role_id == Role.id)
        .where(UserRole.user_id == user_id)
        .order_by(Role.code)
    ).scalars().all()
    return list(rows)


def _auth_token_secret() -> bytes:
    configured = os.getenv("AUTH_TOKEN_SECRET", "").strip()
    if configured:
        return configured.encode("utf-8")
    return b"h2h-vnuis-ine306002-hmac-signing-key-2026"


def _allow_stateless_session_fallback() -> bool:
    explicit = os.getenv("STATELESS_SESSION_FALLBACK", "").strip().lower()
    if explicit in {"1", "true", "yes", "on"}:
        return True
    if explicit in {"0", "false", "no", "off"}:
        return False
    return bool(os.getenv("VERCEL")) and not os.getenv("DATABASE_URL", "").strip()


def _sign_session_token(user: User, expires_at: datetime) -> str:
    payload = {
        "uid": str(user.id),
        "em": user.email_normalized,
        "dn": user.display_name,
        "exp": int(expires_at.timestamp()),
        "jti": secrets.token_hex(12),
    }
    encoded = base64.urlsafe_b64encode(
        json.dumps(payload, separators=(",", ":"), sort_keys=True).encode("utf-8")
    ).decode("ascii").rstrip("=")
    sig = hmac.new(_auth_token_secret(), encoded.encode("ascii"), hashlib.sha256).hexdigest()
    return f"h2h1.{encoded}.{sig}"


def _verify_signed_session_token(raw_token: str) -> dict[str, object] | None:
    parts = raw_token.split(".")
    if len(parts) != 3 or parts[0] != "h2h1":
        return None
    encoded, provided_sig = parts[1], parts[2]
    expected_sig = hmac.new(_auth_token_secret(), encoded.encode("ascii"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(provided_sig, expected_sig):
        return None
    try:
        padding = "=" * (-len(encoded) % 4)
        payload = json.loads(base64.urlsafe_b64decode(encoded + padding).decode("utf-8"))
    except Exception:
        return None
    if not isinstance(payload, dict) or not payload.get("uid") or not payload.get("exp"):
        return None
    return payload


def create_session(db: Session, user: User) -> str:
    expires_at = utc_now() + timedelta(days=7)
    raw_token = _sign_session_token(user, expires_at)
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    db.add(AuthSession(
        user_id=user.id,
        refresh_token_hash=token_hash,
        expires_at=expires_at,
    ))
    db.commit()
    return raw_token


def normalize_email(email: str) -> str:
    normalized = email.strip().lower()
    if "@" not in normalized or " " in normalized or normalized.startswith("@") or normalized.endswith("@"):
        raise HTTPException(status_code=422, detail="Valid email is required")
    local_part, _, domain_part = normalized.partition("@")
    if not local_part or "." not in domain_part or domain_part.startswith(".") or domain_part.endswith("."):
        raise HTTPException(status_code=422, detail="Valid email is required")
    return normalized


@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_session)):
    email = normalize_email(payload.email)
    display_name = payload.display_name.strip()
    if len(display_name) < 2:
        raise HTTPException(status_code=422, detail="Display name must contain at least 2 visible characters")
    existing = db.execute(select(User).where(User.email_normalized == email)).scalar_one_or_none()
    if existing:
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        email_normalized=email,
        email_display=payload.email.strip(),
        password_hash=hash_password(payload.password),
        display_name=display_name,
        account_status="active",
    )
    db.add(user)
    db.flush()
    token = create_session(db, user)
    return TokenResponse(access_token=token, user_id=user.id, display_name=user.display_name, roles=_roles(db, user.id))


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_session)):
    email = normalize_email(payload.email)
    user = db.execute(select(User).where(User.email_normalized == email)).scalar_one_or_none()
    if user is None or user.password_hash is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if user.account_status != "active":
        raise HTTPException(status_code=403, detail="Account is not active")
    token = create_session(db, user)
    return TokenResponse(access_token=token, user_id=user.id, display_name=user.display_name, roles=_roles(db, user.id))


class CurrentUser:
    def __init__(self, user: User, roles: list[str]):
        self.user = user
        self.roles = roles


def get_current_user(authorization: str | None = Header(default=None), db: Session = Depends(get_session)) -> CurrentUser:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Bearer access token required")
    raw_token = authorization.split(None, 1)[1].strip()
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    auth_rows = db.execute(
        select(AuthSession, User, Role.code)
        .join(User, User.id == AuthSession.user_id)
        .outerjoin(UserRole, UserRole.user_id == User.id)
        .outerjoin(Role, Role.id == UserRole.role_id)
        .where(AuthSession.refresh_token_hash == token_hash)
        .order_by(Role.code)
    ).all()

    if auth_rows:
        session, user, _ = auth_rows[0]
        if session.revoked_at is not None:
            raise HTTPException(status_code=401, detail="Invalid or revoked access token")
        expires_at = session.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at <= utc_now():
            raise HTTPException(status_code=401, detail="Access token expired")
        if user.account_status != "active":
            raise HTTPException(status_code=401, detail="Inactive account")
        roles = [role_code for _sess, _usr, role_code in auth_rows if role_code is not None]
        return CurrentUser(user, roles)

    if not _allow_stateless_session_fallback():
        raise HTTPException(status_code=401, detail="Invalid or revoked access token")

    claims = _verify_signed_session_token(raw_token)
    if claims is None:
        raise HTTPException(status_code=401, detail="Invalid or revoked access token")
    exp_ts = int(claims["exp"])
    expires_at = datetime.fromtimestamp(exp_ts, tz=timezone.utc)
    if expires_at <= utc_now():
        raise HTTPException(status_code=401, detail="Access token expired")
    try:
        uid = uuid.UUID(str(claims["uid"]))
    except ValueError as exc:
        raise HTTPException(status_code=401, detail="Invalid or revoked access token") from exc

    user = db.get(User, uid)
    email = str(claims.get("em") or "").strip().lower()
    if user is None and email:
        user = db.execute(select(User).where(User.email_normalized == email)).scalar_one_or_none()
    if user is None:
        if not email:
            raise HTTPException(status_code=401, detail="Inactive account")
        user = User(
            id=uid,
            email_normalized=email,
            email_display=email,
            password_hash=None,
            display_name=str(claims.get("dn") or email.split("@")[0])[:120],
            account_status="active",
        )
        db.add(user)
        db.flush()
    if user.account_status != "active":
        raise HTTPException(status_code=401, detail="Inactive account")

    db.add(AuthSession(
        user_id=user.id,
        refresh_token_hash=token_hash,
        expires_at=expires_at,
    ))
    try:
        db.commit()
    except Exception:
        db.rollback()
        user = db.get(User, user.id) or user
    return CurrentUser(user, _roles(db, user.id))


def require_role(*allowed_roles: str):
    def dependency(current: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not set(allowed_roles).intersection(current.roles):
            raise HTTPException(status_code=403, detail="Insufficient role")
        return current
    return dependency


@router.get("/me")
def me(current=Depends(get_current_user)):
    return {
        "user_id": str(current.user.id),
        "display_name": current.user.display_name,
        "email": current.user.email_normalized,
        "roles": current.roles,
    }


@router.post("/logout", status_code=204)
def logout(authorization: str | None = Header(default=None), db: Session = Depends(get_session)):
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Bearer access token required")
    raw_token = authorization.split(None, 1)[1].strip()
    token_hash = hashlib.sha256(raw_token.encode()).hexdigest()
    session = db.execute(select(AuthSession).where(AuthSession.refresh_token_hash == token_hash)).scalar_one_or_none()
    if session:
        session.revoked_at = utc_now()
        db.commit()
    elif _allow_stateless_session_fallback():
        claims = _verify_signed_session_token(raw_token)
        if claims is not None:
            try:
                uid = uuid.UUID(str(claims["uid"]))
                user = db.get(User, uid)
                if user is not None:
                    db.add(AuthSession(
                        user_id=user.id,
                        refresh_token_hash=token_hash,
                        expires_at=datetime.fromtimestamp(int(claims["exp"]), tz=timezone.utc),
                        revoked_at=utc_now(),
                    ))
                    db.commit()
            except Exception:
                db.rollback()
    return None
