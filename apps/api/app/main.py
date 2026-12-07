import asyncio
from contextlib import asynccontextmanager
import hashlib
import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy.exc import SQLAlchemyError
from starlette.datastructures import Headers, MutableHeaders
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.cache import PRIVATE_NO_STORE_CACHE_CONTROL, PUBLIC_STATIC_CACHE_CONTROL
from app.db.bootstrap import bootstrap_demo_database, ensure_performance_indexes
from app.db.session import check_database_connection, get_engine, get_session
from app.blindbox.router import router as blindbox_router
from app.auction.router import router as auction_router
from app.identity.auth import router as identity_router
from app.admin.router import router as admin_router
from app.workflows.router import router as workflows_router
from app.shopping.router import router as shopping_router
from app.storefront.router import router as storefront_router
from app.auction.scheduler import run_auction_room_scheduler


load_dotenv()
logger = logging.getLogger(__name__)


def _should_auto_bootstrap(application: FastAPI) -> bool:
    mode = os.getenv("AUTO_BOOTSTRAP_DEMO_DB", "true").strip().lower()
    if mode in {"0", "false", "no", "off"}:
        return False
    if get_session in application.dependency_overrides:
        return False
    if os.getenv("PYTEST_CURRENT_TEST") and mode != "force":
        return False
    return True


def _etag_matches(if_none_match: str | None, etag: str) -> bool:
    if not if_none_match:
        return False
    target = etag.strip()
    target_value = target[2:] if target.startswith("W/") else target
    for raw_candidate in if_none_match.split(","):
        candidate = raw_candidate.strip()
        if candidate == "*":
            return True
        candidate_value = candidate[2:] if candidate.startswith("W/") else candidate
        if candidate_value == target_value:
            return True
    return False


class NoStoreDefaultCacheMiddleware:
    """Default all non-catalog API responses to no-store, and attach weak ETags to public catalog GETs."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        method = scope.get("method", "GET").upper()
        if_none_match = Headers(scope=scope).get("if-none-match") if method == "GET" else None
        buffering_public_get = False
        buffered_start: Message | None = None
        body_chunks: list[bytes] = []

        async def send_wrapper(message: Message) -> None:
            nonlocal buffering_public_get, buffered_start
            msg_type = message["type"]
            if msg_type == "http.response.start":
                headers = MutableHeaders(scope=message)
                status_code = int(message.get("status", 200))
                cache_control = headers.get("cache-control")
                if method != "GET" or status_code >= 400 or cache_control is None:
                    headers["Cache-Control"] = PRIVATE_NO_STORE_CACHE_CONTROL
                    await send(message)
                    return

                cc_lower = cache_control.lower()
                if status_code == 200 and "public" in cc_lower and "no-store" not in cc_lower:
                    buffering_public_get = True
                    buffered_start = message
                    return

                await send(message)
                return

            if msg_type == "http.response.body" and buffering_public_get:
                chunk = message.get("body", b"")
                if chunk:
                    body_chunks.append(chunk)
                if message.get("more_body", False):
                    return

                full_body = b"".join(body_chunks)
                assert buffered_start is not None
                headers = MutableHeaders(scope=buffered_start)
                etag = headers.get("etag")
                if not etag:
                    etag = f'W/"{hashlib.sha256(full_body).hexdigest()[:16]}"'
                    headers["ETag"] = etag

                if _etag_matches(if_none_match, etag):
                    if "content-length" in headers:
                        del headers["content-length"]
                    if "content-type" in headers:
                        del headers["content-type"]
                    await send({
                        "type": "http.response.start",
                        "status": 304,
                        "headers": headers.raw,
                    })
                    await send({
                        "type": "http.response.body",
                        "body": b"",
                        "more_body": False,
                    })
                    return

                await send(buffered_start)
                await send({
                    "type": "http.response.body",
                    "body": full_body,
                    "more_body": False,
                })
                return

            await send(message)

        await self.app(scope, receive, send_wrapper)


@asynccontextmanager
async def lifespan(application: FastAPI):
    if _should_auto_bootstrap(application):
        try:
            bootstrap_result = bootstrap_demo_database()
            logger.info("Startup DB bootstrap status: %s", bootstrap_result)
        except Exception:
            logger.exception("Startup DB bootstrap failed")
            raise
    elif get_session not in application.dependency_overrides and not os.getenv("PYTEST_CURRENT_TEST"):
        try:
            ensure_performance_indexes(get_engine())
        except Exception:
            logger.exception("Startup performance index check failed")

    scheduler_task = None
    if os.getenv("AUCTION_SCHEDULER_ENABLED", "false").strip().lower() == "true":
        scheduler_task = asyncio.create_task(run_auction_room_scheduler())
        logger.info("Auction room scheduler enabled")
    try:
        yield
    finally:
        if scheduler_task is not None:
            scheduler_task.cancel()
            try:
                await scheduler_task
            except asyncio.CancelledError:
                pass

app = FastAPI(
    title="Hype2Hand API",
    version="0.1.0",
    description="API starter for the Hype2Hand marketplace.",
    lifespan=lifespan,
)

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000",
    ).split(",")
    if origin.strip()
]
allowed_origin_regex = os.getenv(
    "CORS_ORIGIN_REGEX",
    r"^https://[a-zA-Z0-9-]+\.(trycloudflare\.com|vercel\.app|onrender\.com|up\.railway\.app)$",
).strip() or None

app.add_middleware(NoStoreDefaultCacheMiddleware)
app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_origin_regex=allowed_origin_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.get("/health", tags=["health"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "hype2hand-api"}


@app.get("/health/ready", tags=["health"])
def readiness_check() -> dict[str, str]:
    try:
        check_database_connection()
    except (RuntimeError, SQLAlchemyError) as error:
        raise HTTPException(status_code=503, detail="database is not ready") from error
    return {"status": "ready", "service": "hype2hand-api", "database": "ok"}


@app.get("/api/v1", tags=["meta"])
def api_root(response: Response) -> dict[str, str]:
    response.headers["Cache-Control"] = PUBLIC_STATIC_CACHE_CONTROL
    return {
        "name": "Hype2Hand API",
        "version": "v1",
        "docs": "/docs",
    }


app.include_router(blindbox_router)
app.include_router(auction_router)
app.include_router(identity_router)
app.include_router(admin_router)
app.include_router(workflows_router)
app.include_router(shopping_router)
app.include_router(storefront_router)