import asyncio
from contextlib import asynccontextmanager
import logging
import os

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.exc import SQLAlchemyError

from app.db.bootstrap import bootstrap_demo_database
from app.db.session import check_database_connection, get_session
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


@asynccontextmanager
async def lifespan(application: FastAPI):
    if _should_auto_bootstrap(application):
        try:
            bootstrap_result = bootstrap_demo_database()
            logger.info("Startup DB bootstrap status: %s", bootstrap_result)
        except Exception:
            logger.exception("Startup DB bootstrap failed")
            raise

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
def api_root() -> dict[str, str]:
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