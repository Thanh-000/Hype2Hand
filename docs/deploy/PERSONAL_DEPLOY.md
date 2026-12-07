# Hype2Hand — Production Deployment Guide

This guide covers deploying **Hype2Hand** across its primary cloud topology (**Vercel + Neon PostgreSQL**) as well as single-container self-hosting via **Docker** and 1-command local development.

---

## Live Production Topology

| Service | Host | Region | Production URL |
| :--- | :--- | :---: | :--- |
| **Storefront Web** (`apps/web`) | Vercel (Next.js 16 App Router) | Singapore (`sin1`) / Edge | `https://hype2hand-web.vercel.app` |
| **Core REST API** (`apps/api`) | Vercel Serverless Python (FastAPI) | Singapore (`sin1`) | `https://hype2hand-api.vercel.app` |
| **Primary Database** | Neon PostgreSQL (Serverless) | Singapore (`sin1`) | Configured via `DATABASE_URL` |

### Built-In Zero-Touch Bootstrapping

- **Idempotent Auto-Bootstrap (`apps/api/app/db/bootstrap.py`):** When `AUTO_BOOTSTRAP_DEMO_DB=true`, FastAPI initializes schema tables and idempotently seeds the demo catalog (5 Blindboxes / 7 SKUs, 64 Collector Cards, 5 Sequential Auction Rooms × 4 Lots + 200 standalone auction listings, 200 verified Marketplace items with 600 images & 300 reviews, 5 Editorial Journal posts, and 3 RBAC demo staff accounts).
- **Same-Origin API Proxy (`apps/web/next.config.ts`):** Browser calls target `/api/:path*` on the storefront origin and Next.js proxies them to `API_PROXY_TARGET`, avoiding cross-origin preflight overhead and mixed-content issues.
- **Security Headers & Cache Discipline:** Non-catalog API routes default to `Cache-Control: private, no-store`; public read-only catalog routes leverage short cache headers with GZip compression.

---

## Option 1 — Split Cloud Production (Vercel + Neon PostgreSQL — Recommended)

### 1. Provision Neon PostgreSQL (`sin1`)
Create a Neon project in **Asia Pacific (Singapore / `sin1`)** to co-locate compute and storage for low-latency queries, then copy the pooled PostgreSQL connection string (`postgresql+psycopg://...`).

### 2. Deploy Backend (`apps/api`) on Vercel
- **Root Directory:** `apps/api` (configured via [`apps/api/vercel.json`](../../apps/api/vercel.json))
- **Environment Variables:**
  - `DATABASE_URL` — Neon PostgreSQL connection string (`postgresql+psycopg://...`)
  - `AUTO_BOOTSTRAP_DEMO_DB=true` *(or `false` after initial seed/migrations)*
  - `CORS_ORIGINS=https://hype2hand-web.vercel.app,http://localhost:3000`
- **Health Check:** `GET /health` and `GET /health/ready`

### 3. Deploy Frontend (`apps/web`) on Vercel
- **Root Directory:** `apps/web` (configured via [`apps/web/vercel.json`](../../apps/web/vercel.json))
- **Environment Variables:**
  - `API_PROXY_TARGET=https://hype2hand-api.vercel.app`
  - `NEXT_PUBLIC_SITE_URL=https://hype2hand-web.vercel.app`
  - Keep `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_API_URL` empty so browser traffic remains same-origin via Next.js rewrites.

---

## Option 2 — Single-Container Full-Stack Self-Hosting (Docker)

The root [`Dockerfile`](../../Dockerfile) and [`docker-entrypoint.sh`](../../docker-entrypoint.sh) package both Next.js 16 and FastAPI inside one container (ideal for VPS, Fly.io, Cloud Run, or self-hosted demos):

```bash
docker build -t hype2hand:latest .
docker run --rm -p 3000:3000 \
  -e AUTO_BOOTSTRAP_DEMO_DB=true \
  -e AUCTION_SCHEDULER_ENABLED=true \
  hype2hand:latest
```

Optional: pass `-e DATABASE_URL=postgresql+psycopg://...` to persist data on PostgreSQL instead of the container's local SQLite database.

---

## Option 3 — Local Windows 1-Command Quickstart

```powershell
.\start-demo.ps1
# Or reset & re-seed local SQLite demo database:
.\start-demo.ps1 -ResetDb
```

Starts FastAPI (`http://127.0.0.1:8000/docs`) and Next.js 16 (`http://localhost:3000`) automatically with pre-seeded demo data.
