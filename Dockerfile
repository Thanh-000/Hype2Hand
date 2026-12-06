# Full-stack production image for Hype2Hand Personal (Next.js 16 + FastAPI + auto-seeded SQLite/PostgreSQL)
FROM node:22-slim AS web-builder

WORKDIR /app/apps/web
COPY apps/web/package.json apps/web/package-lock.json ./
RUN npm ci

COPY apps/web ./
ENV NEXT_TELEMETRY_DISABLED=1
ENV API_PROXY_TARGET=http://127.0.0.1:8000
RUN npm run build

FROM node:22-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production \
    PORT=3000 \
    API_PORT=8000 \
    API_PROXY_TARGET=http://127.0.0.1:8000 \
    AUTO_BOOTSTRAP_DEMO_DB=true \
    AUCTION_SCHEDULER_ENABLED=true

RUN apt-get update && apt-get install -y --no-install-recommends \
      python3 \
      python3-venv \
      python3-pip \
      ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY apps/api/requirements.txt /app/apps/api/requirements.txt
RUN python3 -m venv /opt/venv \
    && /opt/venv/bin/pip install --no-cache-dir --upgrade pip \
    && /opt/venv/bin/pip install --no-cache-dir -r /app/apps/api/requirements.txt

COPY apps/api /app/apps/api
COPY --from=web-builder /app/apps/web/package.json /app/apps/web/package-lock.json /app/apps/web/next.config.ts /app/apps/web/
COPY --from=web-builder /app/apps/web/node_modules /app/apps/web/node_modules
COPY --from=web-builder /app/apps/web/.next /app/apps/web/.next
COPY --from=web-builder /app/apps/web/public /app/apps/web/public
COPY docker-entrypoint.sh /app/docker-entrypoint.sh

RUN sed -i 's/\r$//' /app/docker-entrypoint.sh && chmod +x /app/docker-entrypoint.sh

EXPOSE 3000
CMD ["/app/docker-entrypoint.sh"]
