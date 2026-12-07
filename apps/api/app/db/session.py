from __future__ import annotations

import logging
import os
import shutil
import tempfile
from collections.abc import Generator
from functools import lru_cache
from pathlib import Path

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import Session, sessionmaker


logger = logging.getLogger(__name__)
_API_ROOT = Path(__file__).resolve().parents[2]


def configure_sqlite_pragmas(engine: Engine) -> Engine:
    """Apply safe performance PRAGMAs to every SQLite DBAPI connection."""

    @event.listens_for(engine, "connect")
    def _set_sqlite_pragmas(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        try:
            cursor.execute("PRAGMA busy_timeout=5000")
            cursor.execute("PRAGMA synchronous=NORMAL")
            cursor.execute("PRAGMA cache_size=-16000")
            cursor.execute("PRAGMA temp_store=MEMORY")
            try:
                cursor.execute("PRAGMA journal_mode=WAL")
            except Exception as exc:
                logger.debug("Skipping SQLite WAL mode on non-writable connection: %s", exc)
        finally:
            cursor.close()

    return engine


def get_database_url() -> str:
    url = os.getenv("DATABASE_URL", "").strip()
    if not url:
        default_db = (_API_ROOT / "demo.db").resolve()
        if os.getenv("VERCEL"):
            tmp_db = Path(tempfile.gettempdir()) / "h2h_demo.db"
            tmp_db.parent.mkdir(parents=True, exist_ok=True)
            if default_db.exists() and not tmp_db.exists():
                shutil.copy2(default_db, tmp_db)
            return f"sqlite+pysqlite:///{tmp_db.as_posix()}"
        return f"sqlite+pysqlite:///{default_db.as_posix()}"
    if url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql+psycopg://", 1)
    if url.startswith("postgresql://"):
        return url.replace("postgresql://", "postgresql+psycopg://", 1)
    return url


@lru_cache(maxsize=1)
def get_engine() -> Engine:
    url = get_database_url()
    if url.startswith("sqlite"):
        engine = create_engine(
            url,
            connect_args={"check_same_thread": False},
        )
        return configure_sqlite_pragmas(engine)
    is_vercel = bool(os.getenv("VERCEL"))
    return create_engine(
        url,
        pool_pre_ping=True,
        pool_size=2 if is_vercel else 5,
        max_overflow=3 if is_vercel else 5,
        pool_recycle=240,
        pool_timeout=15,
        connect_args={"connect_timeout": 10},
    )


@lru_cache(maxsize=1)
def get_session_factory() -> sessionmaker[Session]:
    return sessionmaker(bind=get_engine(), autoflush=False, expire_on_commit=False)


def get_session() -> Generator[Session, None, None]:
    session = get_session_factory()()
    try:
        yield session
    finally:
        session.close()


def check_database_connection() -> bool:
    with get_engine().connect() as connection:
        return connection.execute(text("SELECT 1")).scalar_one() == 1
