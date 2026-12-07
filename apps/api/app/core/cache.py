from __future__ import annotations

import json
import os
from functools import lru_cache
from typing import Any


PUBLIC_CATALOG_CACHE_CONTROL = "public, max-age=30, s-maxage=60, stale-while-revalidate=300"
PUBLIC_STATIC_CACHE_CONTROL = "public, max-age=60, s-maxage=300, stale-while-revalidate=600"
PRIVATE_NO_STORE_CACHE_CONTROL = "no-store"


class CacheAdapter:
    def __init__(self) -> None:
        self._redis = None
        url = os.getenv("REDIS_URL", "").strip()
        if url:
            try:
                import redis
                self._redis = redis.Redis.from_url(url, decode_responses=True, socket_connect_timeout=1, socket_timeout=1)
            except Exception:
                self._redis = None

    def get_json(self, key: str) -> Any | None:
        if self._redis is None:
            return None
        try:
            value = self._redis.get(key)
            return json.loads(value) if value else None
        except Exception:
            return None

    def set_json(self, key: str, value: Any, ttl_seconds: int) -> None:
        if self._redis is None:
            return
        try:
            self._redis.setex(key, ttl_seconds, json.dumps(value, ensure_ascii=False, default=str))
        except Exception:
            return

    def delete(self, *keys: str) -> None:
        if self._redis is None or not keys:
            return
        try:
            self._redis.delete(*keys)
        except Exception:
            return

    def delete_prefix(self, prefix: str) -> int:
        if self._redis is None or not prefix:
            return 0
        try:
            keys = list(self._redis.scan_iter(match=f"{prefix}*", count=100))
            if not keys:
                return 0
            return int(self._redis.delete(*keys))
        except Exception:
            return 0


@lru_cache(maxsize=1)
def get_cache() -> CacheAdapter:
    return CacheAdapter()
