# Hype2Hand Personal — Public Deployment Guide

> **Strict Boundary:** This deployment guide applies strictly to the standalone personal repository `hype2hand-personal`. **Never** push to `luong006/E-commerce` or modify `tmdtcki`.

---

## Automatic Production Readiness (Built-In)

The codebase is pre-configured so a brand-new public deployment boots cleanly with zero manual DB steps:

- **Auto DB Bootstrap (`apps/api/app/db/bootstrap.py`, `apps/api/app/main.py`):** When `AUTO_BOOTSTRAP_DEMO_DB=true` (default), FastAPI creates all tables and idempotently seeds:
  - **5 active Blindboxes** (7 SKUs) + **64 Collector Cards** (`h2h-lucky-64`)
  - **5 sequential Auction Rooms** (20 lots + 200 standalone auction listings/sessions)
  - **200 Marketplace items** (600 images + 300 verified reviews)
  - **5 Editorial Journal articles** (likes, comments, subscriptions)
  - **3 Demo Staff Accounts**:
    - `admin@hype2hand.test` / `Admin@12345` (`ADMIN`)
    - `operator@hype2hand.test` / `Operator@12345` (`SHOP_OPERATOR`)
    - `moderator@hype2hand.test` / `Moderator@12345` (`MODERATOR`)
- **Same-Origin API Proxy (`apps/web/next.config.ts`, `apps/web/src/lib/api.ts`):** All browser calls go to `/api/:path*` on the same HTTPS origin and Next.js proxies them to `API_PROXY_TARGET` (`http://127.0.0.1:8000` by default), eliminating CORS and mixed-content issues.
- **CORS Regex (`apps/api/app/main.py`):** Allows `localhost:3000`, `127.0.0.1:3000`, plus `https://*.(trycloudflare.com|vercel.app|onrender.com|up.railway.app)` via `CORS_ORIGIN_REGEX`.

---

## Option 1 — Instant Live Public HTTPS Demo (Cloudflare Quick Tunnel, Zero Account Needed)

Run the included production launcher from the root of `hype2hand-personal`:

```powershell
.\start-prod-tunnel.ps1
```

This builds Next.js 16 in production mode, starts FastAPI (`127.0.0.1:8000`) + Next.js production server (`127.0.0.1:3000`), and opens an instant public `https://<random>.trycloudflare.com` URL.

---

## Option 2 — Permanent Free HTTPS Cloud Hosting (Render Blueprint — Recommended 1-Click)

Uses the root [`Dockerfile`](../../Dockerfile) and [`render.yaml`](../../render.yaml) to deploy **both** Next.js 16 and FastAPI together under one permanent `https://hype2hand-personal.onrender.com` URL (with automatic demo DB seeding on startup):

1. Create a **new personal GitHub repository** (e.g., `https://github.com/<your-personal-username>/hype2hand-personal`).
2. Push `hype2hand-personal` to your personal repo:
   ```powershell
   git remote add origin https://github.com/<your-personal-username>/hype2hand-personal.git
   git push -u origin main
   ```
3. Sign in to [Render](https://dashboard.render.com/) -> **New +** -> **Blueprint** -> connect `<your-personal-username>/hype2hand-personal`.
4. Render detects `render.yaml` automatically and deploys `hype2hand-personal` with health check `/health/ready`.
5. *(Optional)* Attach a Render PostgreSQL database and set `DATABASE_URL` in Render Environment Variables for persistent storage across container restarts.

---

## Option 3 — Permanent Split Cloud Hosting (Vercel Frontend + Render/Railway Backend)

### Backend (`apps/api`) on Render or Railway
- Root Directory: `apps/api` (or Dockerfile `apps/api/Dockerfile`)
- Environment Variables:
  - `AUTO_BOOTSTRAP_DEMO_DB=true`
  - `AUCTION_SCHEDULER_ENABLED=true`
  - `DATABASE_URL=<optional Render/Neon/Supabase PostgreSQL URL; defaults to SQLite demo.db>`
  - `CORS_ORIGINS=https://<your-vercel-app>.vercel.app`
- Health check path: `/health/ready`

### Frontend (`apps/web`) on Vercel
- Root Directory: `apps/web` (`apps/web/vercel.json` is already configured)
- Environment Variables:
  - `API_PROXY_TARGET=https://<your-personal-api>.onrender.com`
  - `NEXT_PUBLIC_SITE_URL=https://<your-vercel-app>.vercel.app`
  - Leave `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_API_URL` **empty** so browser requests stay same-origin via Next.js rewrites.

---

## Option 4 — Permanent Railway Deployment (1-Click Docker)

Push to your personal GitHub repo, open [Railway](https://railway.com/) -> **New Project** -> **Deploy from GitHub repo**. Railway automatically uses [`railway.json`](../../railway.json) and the root [`Dockerfile`](../../Dockerfile).
