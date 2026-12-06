#!/bin/sh
set -eu

export PORT="${PORT:-3000}"
export API_PORT="${API_PORT:-8000}"
export DATABASE_URL="${DATABASE_URL:-sqlite+pysqlite:////app/apps/api/demo.db}"
export AUTO_BOOTSTRAP_DEMO_DB="${AUTO_BOOTSTRAP_DEMO_DB:-true}"
export AUCTION_SCHEDULER_ENABLED="${AUCTION_SCHEDULER_ENABLED:-true}"
export API_PROXY_TARGET="http://127.0.0.1:${API_PORT}"

echo "[hype2hand] Starting FastAPI backend on 127.0.0.1:${API_PORT}..."
cd /app/apps/api
/opt/venv/bin/uvicorn app.main:app \
  --host 127.0.0.1 \
  --port "${API_PORT}" \
  --proxy-headers \
  --forwarded-allow-ips="*" &
API_PID=$!

cleanup() {
  echo "[hype2hand] Shutting down..."
  kill "${API_PID}" 2>/dev/null || true
}
trap cleanup INT TERM

echo "[hype2hand] Waiting for FastAPI readiness..."
READY=0
for _ in $(seq 1 60); do
  if /opt/venv/bin/python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:${API_PORT}/health/ready', timeout=2)" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 1
done

if [ "${READY}" -ne 1 ]; then
  echo "[hype2hand] FastAPI failed to become ready within 60s." >&2
  kill "${API_PID}" 2>/dev/null || true
  exit 1
fi

echo "[hype2hand] FastAPI ready. Starting Next.js production server on 0.0.0.0:${PORT}..."
cd /app/apps/web
exec ./node_modules/.bin/next start --hostname 0.0.0.0 --port "${PORT}"
