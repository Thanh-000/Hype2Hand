<div align="center">

<img src="apps/web/public/favicon.svg" width="76" height="76" alt="Hype2Hand Verified BrandMark" />

<h1>Hype2Hand (H²H)</h1>

<p><strong>Curated Circular Re-commerce, 3D Tactile Blindboxes &amp; Transparent C2C Live Auctions</strong></p>

<p>
  Full-stack B2C + C2C marketplace platform uniting <strong>12-step UV-verified thrift</strong>,
  <strong>interactive Three.js PBR unboxing</strong>, <strong>server-authoritative sequential auctions</strong>,
  <strong>48h Escrow protection</strong>, and <strong>automated Decree 117/2025 tax compliance</strong>.
</p>

<p>
  <a href="https://hype2hand-web.vercel.app"><img src="https://img.shields.io/badge/Live_Storefront-hype2hand--web.vercel.app-BF4520?style=for-the-badge&logo=vercel&logoColor=white" alt="Live Storefront" /></a>
  <a href="https://hype2hand-api.vercel.app/docs"><img src="https://img.shields.io/badge/Live_API_Docs-Swagger_OpenAPI-1B7F5C?style=for-the-badge&logo=fastapi&logoColor=white" alt="Live API Docs" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16_App_Router-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Three.js-PBR_WebGL-049EF4?style=flat-square&logo=threedotjs&logoColor=white" alt="Three.js" />
  <img src="https://img.shields.io/badge/FastAPI-82_Endpoints-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
  <img src="https://img.shields.io/badge/Neon_Postgres-sin1_·_56_Tables-00E599?style=flat-square&logo=postgresql&logoColor=111827" alt="Neon Postgres" />
  <img src="https://img.shields.io/badge/Deploy-Vercel_+_Docker-2D3142?style=flat-square&logo=vercel&logoColor=white" alt="Vercel and Docker" />
</p>

<p>
  <a href="#visual-showcase">Showcase</a> ·
  <a href="#business-flywheel">Business Flywheel</a> ·
  <a href="#system-architecture">Architecture</a> ·
  <a href="#feature-matrix">Features</a> ·
  <a href="#performance-engineering">Performance</a> ·
  <a href="#local-development-quickstart">Quickstart</a> ·
  <a href="#demo-staff-rbac-roles">Demo RBAC</a> ·
  <a href="#legal-security--compliance">Compliance</a>
</p>

</div>

---

<a id="visual-showcase"></a>

## Visual Showcase

> Live production captures from [`hype2hand-web.vercel.app`](https://hype2hand-web.vercel.app) showcasing dual-theme rendering (**Warm Alabaster Light** & **Starry Night Dark**), bilingual `VI | EN` parity, interactive **Three.js PBR 3D**, the roaming **2D HypeFox Companion**, and the **3-Role RBAC Operations Suite**.

<table>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/showcase-home-light.webp" alt="Hype2Hand Storefront Hero, 3D Kraft Blindbox and Roaming HypeFox Companion in Light Mode" width="100%" />
      <br />
      <sub><strong>Storefront Hero · Light Mode (EN)</strong> — 3D Kraft Blindbox turntable, live auction card &amp; roaming 2D HypeFox</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/showcase-blindbox-3d.webp" alt="Interactive 3D PBR Kraft Blindbox Unboxing with Rising Foil Card and Disclosed Drop Odds in Dark Mode" width="100%" />
      <br />
      <sub><strong>3D Blindbox Studio · Starry Night Dark</strong> — 115° hinged unboxing, rising HypeFox card, 0₫ Free Pass &amp; 100% odds</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="docs/assets/showcase-auctions-3d.webp" alt="C2C Live Sequential Auctions 3D Ring Carousel in Dark Mode" width="100%" />
      <br />
      <sub><strong>C2C Auction Lobby · 3D Ring Carousel</strong> — 5 sequential rooms (4 lots · 15s), 48h Escrow &amp; HypeFox with gavel</sub>
    </td>
    <td width="50%" align="center">
      <img src="docs/assets/showcase-admin-rbac.webp" alt="Enterprise 3-Role RBAC Executive Overview Operations Console" width="100%" />
      <br />
      <sub><strong>Enterprise 3-Role RBAC Console</strong> — Multi-channel GMV, Decree 117/2025 tax telemetry &amp; 6 scoped workspaces</sub>
    </td>
  </tr>
</table>

---

<a id="business-flywheel"></a>

## Executive Overview & Core Business Flywheel

**Hype2Hand** addresses the two biggest friction points in Southeast Asian secondhand commerce — **counterfeit/hidden-flaw distrust** and **low buyer discovery** — by coupling a curated **B2C Blindbox E-tailer** with a high-trust **C2C Sequential Auction & Re-commerce Marketplace**.

```mermaid
flowchart LR
    B2C["1. B2C Verified Blindbox<br/>100% Disclosed Odds · 12-Step UV QC<br/>7-Day Hidden-Flaw Refund"]
    PASS["2. 0₫ Free Auction Pass<br/>Auto-Credited to H²H Wallet<br/>Waives 5% Room Entry Deposit"]
    AUC["3. C2C Sequential Live Auctions<br/>5 Rooms × 4 Lots · 15s Countdown<br/>3 × 5s Server Callouts · 10% Win Deposit"]
    ESCROW["4. 48h Escrow & 12-Step QC<br/>QR Inspection Passport · Cond Grading<br/>Row-Locked H²H Wallet Ledger"]
    TAX["5. Auto 1.5% Decree 117/2025 Tax<br/>Transparent Seller Payouts<br/>1-Click Circular Relist"]

    B2C --> PASS --> AUC --> ESCROW --> TAX
    TAX -. "Circular Re-supply" .-> B2C

    style B2C fill:#BF4520,stroke:#9E3616,color:#FFFFFF
    style PASS fill:#2D3142,stroke:#1F2333,color:#FFFFFF
    style AUC fill:#4F46E5,stroke:#3730A3,color:#FFFFFF
    style ESCROW fill:#1B7F5C,stroke:#145D45,color:#FFFFFF
    style TAX fill:#0F766E,stroke:#115E59,color:#FFFFFF
```

| Stage | Core Mechanism | Verified Business Rules |
| :--- | :--- | :--- |
| **B2C Verified Blindbox** | Curated pre-loved themes (`Streetwear & Vintage`, `Classic Sneakers`, `Modern Tech`, `Retro Tech`, `One-of-a-Kind Collectibles`) | `299,000₫–399,000₫` tiers · `≥110%` reference value · `100%` disclosed tier probabilities · `7-day` hidden-flaw refund · 64 collectible HypeFox cards (`Normal → Secret 3.2%`) |
| **0₫ Auction Pass Bridge** | Completed Blindbox checkout issues an active `Free Session Pass` into the buyer's H²H Wallet | Waives the standard `5%` refundable auction room entry deposit to `0₫`, driving zero-friction B2C → C2C conversion |
| **C2C Live Auctions** | Multi-lot sequential rooms (`5 rooms × 4 lots = 20 room lots` + `200` standalone listings) | Server-authoritative `15s` bid timer (`3 × 5s` gavel callouts) · `5%` room entry deposit (auto-refunded to non-winners & compliant winners) · `10%` winning lot deposit · Seller self-bidding blocked (`HTTP 403`) |
| **48h Escrow + 12-Step QC** | Physical hygiene/UV sanitization, measurements, macro defect log, Cond grading (`S / A / B / Upcycled`) & QR seal | Row-locked wallet ledger (`SELECT ... FOR UPDATE`) · `30,000₫` flat shipping (free `> 500,000₫`) · `48h` post-delivery inspection window |
| **Decree 117/2025 Tax Engine** | Interactive tax & fee calculator on `/policies` + real-time admin tax telemetry | Automatic `1.5%` C2C seller tax withholding (`98.5%` net during `0%` launch promo; `86.5%` net at standard `12%` platform fee) |

---

<a id="system-architecture"></a>

## System Architecture

Hype2Hand runs as a split-deployed cloud system co-located in **Singapore (`sin1`)** for low-latency database queries, with a single-container **Docker** option for portable self-hosting.

```mermaid
flowchart TB
    subgraph Clients["Client Surfaces (Desktop & Mobile 390px–1440px)"]
        Shopper["Shoppers & Collectors<br/>(VI / EN · Light / Starry Night Dark)"]
        Staff["Operations Staff<br/>(ADMIN · SHOP_OPERATOR · MODERATOR)"]
    end

    subgraph EdgeWeb["Vercel — Next.js 16 App Router (apps/web · sin1)"]
        Proxy["Same-Origin Rewrite Proxy<br/>(/api/* -> API_PROXY_TARGET)"]
        Routes["9 App Router Pages<br/>(/, /blindbox, /auctions, /marketplace,<br/>/checkout, /account, /journal, /policies, /admin)"]
        Studio3D["Lazy Three.js PBR Studio<br/>(Blindbox3DStage · AuctionRingCarousel3D ·<br/>TrustShield3DStage · RoomEnvironment IBL)"]
        UXLayer["UX Runtime Layer<br/>(Roaming 2D HypeFox · 3-State Cursors ·<br/>60fps Starlight Canvas · Bilingual Runtime)"]
    end

    subgraph ServerlessAPI["Vercel Serverless Python — FastAPI (apps/api · sin1)"]
        Gateway["ASGI Stack<br/>(NoStoreDefaultCache · GZip · CORS)"]
        AuthRBAC["Identity & RBAC<br/>(PBKDF2-SHA256 · Bearer Sessions · 3 Roles)"]
        Commerce["Commerce Engines<br/>(Blindbox · Marketplace · Cart · Reviews)"]
        AuctionEng["Sequential Auction Engine<br/>(Room Callouts · Deposits · Settlement)"]
        WalletOps["Row-Locked H²H Wallet & Sweeper<br/>(FOR UPDATE · Expired Reservation Release)"]
        Workflows["Operations & Audit Workflows<br/>(Moderation · Inventory · Shipments · Journal)"]
    end

    subgraph DataLayer["Authoritative Data & Optional Cache"]
        Neon[("Neon PostgreSQL (sin1)<br/>56 Tables · 9 Alembic Migrations")]
        Redis[("Optional Redis Cache<br/>Fail-Open · Prefix Invalidation")]
    end

    Shopper --> Routes
    Staff --> Routes
    Routes --> Studio3D
    Routes --> UXLayer
    Routes --> Proxy
    Proxy -->|"HTTPS JSON (GZip)"| Gateway
    Gateway --> AuthRBAC
    Gateway --> Commerce
    Gateway --> AuctionEng
    Gateway --> WalletOps
    Gateway --> Workflows
    AuthRBAC --> Neon
    Commerce --> Neon
    AuctionEng --> Neon
    WalletOps --> Neon
    Workflows --> Neon
    Commerce -. "Fail-Open Cache" .-> Redis
```

> Deep-dive engineering documentation: [System Architecture](docs/architecture/HYPE2HAND_SYSTEM_ARCHITECTURE.md) · [Database ERD (56 Tables)](docs/architecture/HYPE2HAND_DATABASE_ERD.md) · [End-to-End User Flows](docs/architecture/HYPE2HAND_USER_FLOWS_FINAL.md) · [Deployment Guide](docs/deploy/PERSONAL_DEPLOY.md) · [3D UI/UX Standard](design-system/hype2hand/3D_UIUX_STANDARD.md)

---

<a id="feature-matrix"></a>

## Feature Matrix

| Pillar | Capabilities & Engineering Details |
| :--- | :--- |
| **Dual Storefront & Commerce** | 9 App Router routes (`/`, `/blindbox`, `/auctions`, `/marketplace`, `/checkout`, `/account`, `/journal`, `/policies`, `/admin`); unified `CartProvider` + slide-over `CartDrawer`; shipping parity (`30,000₫`, free `> 500,000₫`); unified 3-channel order history & H²H Wallet ledger; 5-post Editorial Journal with likes, comments & subscriptions. |
| **Interactive 3D WebGL PBR** | **`Blindbox3DStage`**: 5-wall hollow Kraft box with procedural kraft-fiber/bump textures, `RoomEnvironment` IBL (zero `.glb`/`.hdr` downloads), 115° spring-hinged unboxing revealing iridescent `MeshPhysicalMaterial` Collector Card + Free Pass, 3D-to-DOM hotspots, keyboard navigation (`Arrows`/`Space`/`R`), `IntersectionObserver` + `visibilitychange` loop pause, and static-photo fallback.<br/>**`AuctionRingCarousel3D`**: 60fps draggable 3D room carousel.<br/>**`TrustShield3DStage`**: Continuous holographic 3D Escrow shield on `/policies`.<br/>**`CollectorCard3D`**: 180° flippable foil card with pointer glare & zero React re-renders per frame. |
| **3-State Custom Cursors** | Desktop fine-pointer system (`@media (hover: hover) and (pointer: fine)`) driven by `DynamicCursorController`: **State 1 (Normal)** standard OS cursor; **State 2 (Auction Gavel)** active on `/auctions` and all auction triggers with `:active` strike-hit animation; **State 3 (Chibi HypeFox)** active on `/blindbox` and all blindbox triggers with `:active` tap animation. Preserves `cursor: text` on inputs. |
| **2D Roaming HypeFox Companion** | Pure-SVG articulated 2D chibi mascot (`HypeFoxSprite2D` + `HypeFoxCompanion`) roaming along a non-blocking bottom rail (`pointer-events-none`), auto-swapping route props (mini Kraft Box on `/blindbox`, Gavel on `/auctions`, Magnifying Loupe elsewhere), rotating context-aware bilingual tips, opening an interactive CSKH guidance drawer with quick topics, collapsible via `sessionStorage`, and automatically hidden on `/admin`. |
| **Bilingual `VI \| EN` & Dual Theme** | Full Vietnamese / English switching (`BilingualRuntime` + dictionary) with zero diacritic leaks across UI and 3D canvas textures. Dual-theme engine (**Warm Alabaster Light** `#FAF9F6`/`#BF4520` ↔ **Starry Night Violet-Blue Dark** `#0A0F24`/`#7E82FF`) animated by a GPU-prebaked 60fps star-comet canvas transition (`prefers-reduced-motion` compliant). |
| **3-Role RBAC Operations Suite** | Server-enforced RBAC across 6 workspaces (`Executive Overview`, `Orders & Fulfillment`, `C2C Moderation`, `Warehouse & Blindbox Stock`, `Auction Operations`, `RBAC & Audit Trail`), featuring multi-channel GMV KPIs, Decree 117/2025 tax metrics, carrier dispatch workbench, one-click expired reservation sweeper, and immutable audit logs. |
| **Financial & Concurrency Hardening** | `SELECT ... FOR UPDATE` row locks on `UserWallet`, `Cart`, `ShopOrder`, `PaymentAttempt`, and `AuctionRoomParticipant`; anti-payment-bypass guard (`409 Conflict` blocking simulated bypass of wallet orders); strict `payment_due_at` enforcement across COD/Wallet/Auctions; automated `release_expired_reservations()` sweeper; bulk N+1 query elimination across catalog, cart, rooms, and inventory routers. |

---

<a id="performance-engineering"></a>

## Performance Engineering

> **Verified Live Production Benchmarks (2026-12-07):** Measured against live [`hype2hand-web.vercel.app`](https://hype2hand-web.vercel.app) and [`hype2hand-api.vercel.app`](https://hype2hand-api.vercel.app) in headless Chromium (`1440×900`, fresh browser contexts, cold + warm runs, `0` console/HTTP errors).

### Key Engineering Wins

- **Region Co-Location (`iad1` → `sin1`):** Pinned both Vercel Serverless FastAPI and Next.js Web to Singapore (`sin1`) alongside Neon PostgreSQL, eliminating ~240 ms per-query cross-ocean RTT.
- **SQL & Cold-Start Consolidation:** Reduced serverless cold-start DB bootstrap from **~57 DDL/count queries → 1 portable query**, consolidated hot-route SQL waterfalls (`/blindboxes` 3→1, `/journal` 4→1, `/auctions/rooms` 2→1, `/wallet` 4→1, `get_current_user` 3→1, `/admin/overview` 17→10), and added weak `ETag` / `304 Not Modified` + `s-maxage` / `stale-while-revalidate` strictly on public read-only endpoints (while preserving `Cache-Control: private, no-store` on auth, wallet, cart, checkout, live auctions, and admin routes).
- **13/13 Static & ISR Prerendering (`0` `ƒ Dynamic` routes):** Converted `/`, `/blindbox`, `/auctions`, `/marketplace`, and `/journal` to parallel Server Component ISR routes with zero client skeleton waterfalls, lazy-loaded `enDictionary.ts` (0 EN dictionary bytes on Vietnamese loads), progressive `IntersectionObserver`-gated Three.js chunks, `next/image` AVIF/WebP optimization, and 1-year immutable headers on `/images/*` and `/cursors/*`.

### Live API Benchmarks (`hype2hand-api.vercel.app`)

| Endpoint | Region (Before → After) | Cold TTFB (Before → After) | Warm TTFB (Before → After) | Server TTFB (Warm) | Caching & Headers |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `GET /health` | `iad1` → `sin1` | `372–441 ms` → `429 ms` | `370–596 ms` → **`187 ms`** | `275–502 ms` → **`96 ms`** | `no-store` preserved |
| `GET /api/v1/blindboxes` | `iad1` → `sin1` | `1,410 ms` → **`44 ms` srv** | `147–154 ms` → **`50 ms` srv** | `45 ms` → **`50 ms`** | `s-maxage=60, SWR=300`, weak `ETag` + `304` |
| `GET /api/v1/shopping/products` | `iad1` → `sin1` | `2,319 ms` → **`175 ms` (-92%, 13.3×)** | `138 ms` → **`136 ms`** (HIT) | `2,229 ms` cold → **`47 ms`** warm | `s-maxage=60, SWR=300`, weak `ETag` + `304` |
| `GET /api/v1/shopping/categories` | `iad1` → `sin1` | `1,515 ms` → **`49 ms` srv** | `1,020 ms` → **`151 ms` (-85%, 6.8×)** | `931 ms` → **`61 ms`** | `s-maxage=300, SWR=600` Edge HIT |
| `GET /api/v1/auctions/rooms` *(live DB)* | `iad1` → `sin1` | `1,498–2,408 ms` → **`219 ms` (6.8×–11×)** | `1,261–1,286 ms` → **`203 ms` (-84%, 6.3×)** | `1,148–1,181 ms` → **`111 ms` (-90%)** | `no-store` preserved · 1-query SQL + `sin1` DB |
| `GET /api/v1/journal` | `iad1` → `sin1` | `2,738 ms` → **`150 ms` (-95%, 18.2×)** | `664 ms` → **`139 ms` (-79%, 4.8×)** | `1,647 ms` cold → **`47 ms`** warm | `s-maxage=60, SWR=300`, weak `ETag` + `304` |

### Live Web Core Vitals & Payload (`hype2hand-web.vercel.app`, 1440×900)

| Route | Mode (Before → After) | Cold LCP (Before → After) | Warm LCP (Before → After) | Cold Total / Img KB (Before → After) | CLS (Before → After) |
| :--- | :--- | :---: | :---: | :---: | :---: |
| `/` (Home) | Dynamic `iad1` → **ISR 30s** | `2,396 ms` → **`1,776 ms` (-26%)** | `2,888 ms` → **`320 ms` (-89%, 9.0×)** | `895.5 / 170.5 KB` → `887.6 / 194.4 KB` *(JS `475.5` → **`422.7 KB`**)* | `0.000` → **`0.000`** |
| `/blindbox` | Static → **ISR 60s** | `2,160 ms` → **`692 ms` (-68%, 3.1×)** | `388 ms` → **`352 ms`** | `1,035.5 / 278.5 KB` → **`866.1 / 179.6 KB`** *(JS `508.8` → **`422.6 KB`**)* | `0.438` → **`0.055` (-87%)** |
| `/auctions` | Prerender → **ISR 30s** | `2,528 ms` → **`1,100 ms` (-56%)** | `2,576 ms` → **`288 ms` (-89%, 8.9×)** | `1,662.3 / 1,121.4 KB` → **`557.1 / 22.9 KB` (-67% tot, -98% img)** | `0.025` → **`0.003`** |
| `/marketplace` | Prerender → **ISR 60s** | `4,504 ms` → **`748 ms` (-83%, 6.0×)** | `392 ms` → **`288 ms` (-27%)** | `730.1 / 239.5 KB` → **`678.1 / 145.7 KB` (-39% img)** | `0.0004` → **`0.0000`** |
| `/journal` | Dynamic `iad1` → **ISR 60s** | `632 ms` → `672 ms` | `456 ms` → **`228 ms` (-50%, 2.0×)** | `531.1 / 35.1 KB` → `557.1 / 30.9 KB` *(Warm Load `570` → **`154 ms`**)* | `0.002` → **`0.0001`** |
| `/policies` | Static → **Static Prerender** | `440 ms` → `1,012 ms` *(1st cold)* | `312 ms` → **`300 ms`** | `879.8 / 232.4 KB` → **`761.7 / 76.6 KB` (-67% img)** | `0.009` → `0.010` |

> **Regression & Mobile QA:** `64/64` pytest pass · `13/13` Static/ISR build · `0` ESLint errors/warnings · `0` console/HTTP ≥400 errors across all live routes · `0` Vietnamese leaks in EN mode (including 3D WebGL canvas textures) · `0 px` horizontal overflow at `390×844` mobile across all 7 customer routes.

---

## Repository Structure

```text
hype2hand-personal/
├── apps/
│   ├── api/                        # FastAPI Serverless Backend (82 endpoints · 56 tables)
│   │   ├── app/
│   │   │   ├── admin/              # RBAC authorization & admin guard routes
│   │   │   ├── auction/            # Sequential rooms, live bids, deposits, settlement & scheduler
│   │   │   ├── blindbox/           # B2C Blindbox catalog, cart, checkout & 64 collector cards
│   │   │   ├── core/               # Shipping rules, fail-open Redis cache & reservation sweeper
│   │   │   ├── db/                 # SQLAlchemy 2 models, Postgres/SQLite session & auto-bootstrap
│   │   │   ├── identity/           # PBKDF2-SHA256 auth, bearer tokens & RBAC dependencies
│   │   │   ├── shopping/           # C2C Marketplace catalog, cart, checkout & verified reviews
│   │   │   ├── storefront/         # Row-locked H²H Wallet, Free Session Passes & Journal API
│   │   │   └── workflows/          # Moderation, inventory, shipments, audit trail & maintenance
│   │   ├── alembic/                # 9 versioned Alembic database migrations
│   │   ├── scripts/                # Idempotent demo catalog & collector card seeders
│   │   ├── tests/                  # 14 pytest modules (DB contracts, MVP flows, RBAC, hardening)
│   │   └── vercel.json             # Vercel Serverless Python runtime config
│   └── web/                        # Next.js 16 (App Router) + Tailwind CSS v4 + Three.js
│       ├── public/                 # BrandMark favicon, 3-state custom cursors & studio imagery
│       ├── src/
│       │   ├── app/                # 9 App Router routes (/, /blindbox, /auctions, /admin, ...)
│       │   ├── components/
│       │   │   ├── admin/          # 3-role RBAC Ops Shell, 6 workspaces & analytics charts
│       │   │   ├── mascot/         # Articulated 2D HypeFox sprite & roaming CSKH companion
│       │   │   ├── three/          # Blindbox3DStage, AuctionRingCarousel3D, TrustShield3DStage
│       │   │   └── ui/             # CollectorCard3D, TiltSurface, GlassSelect, SpotlightCarousel
│       │   └── lib/                # API client, Auth/Cart/Theme/I18n contexts & formatting
│       └── vercel.json             # Vercel Next.js production config
├── design-system/
│   └── hype2hand/                  # Unified Taste × UI/UX Pro Max Spec, 3D Standard & Tokens
├── docs/
│   ├── assets/                     # Optimized WebP visual showcase screenshots (<100 KB each)
│   ├── architecture/               # System Architecture, 56-Table ERD & User Flow Specs
│   └── deploy/                     # Vercel + Neon Postgres + Docker deployment guide
├── Dockerfile                      # Single-container full-stack production image
├── docker-entrypoint.sh            # Coordinated FastAPI + Next.js container bootstrapper
└── start-demo.ps1                  # 1-command local Windows full-stack launcher
```

---

<a id="local-development-quickstart"></a>

## Local Development Quickstart

### Option A — 1-Command Full-Stack Launcher (Windows PowerShell)

Automatically provisions the Python `.venv`, seeds the local SQLite database (`200+` items, `5` Blindboxes, `5` Auction Rooms, `64` Collector Cards, `3` Staff accounts), installs frontend dependencies, and launches both servers:

```powershell
.\start-demo.ps1
# Optional: wipe & freshly re-seed local SQLite demo database
.\start-demo.ps1 -ResetDb
```

- **Web Storefront:** `http://localhost:3000`
- **API Swagger UI:** `http://127.0.0.1:8000/docs`

### Option B — Manual Setup (`apps/api` + `apps/web`)

**1. Backend (FastAPI — Python 3.11+)**

```bash
cd apps/api
python -m venv .venv

# Windows PowerShell:
.\.venv\Scripts\pip.exe install -r requirements-dev.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000

# macOS / Linux:
# source .venv/bin/activate && pip install -r requirements-dev.txt
# uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

> Defaults to local SQLite (`demo.db`) with automatic idempotent seeding (`AUTO_BOOTSTRAP_DEMO_DB=true`). Set `DATABASE_URL=postgresql+psycopg://...` to connect to PostgreSQL / Neon.

**2. Frontend (Next.js 16 — Node.js 20+)**

```bash
cd apps/web
npm install
# Proxies /api/* to API_PROXY_TARGET (default: http://127.0.0.1:8000)
npm run dev
```

### Option C — Single-Container Docker Image

```bash
docker build -t hype2hand:latest .
docker run --rm -p 3000:3000 hype2hand:latest
```

---

## Testing & Quality Verification

```bash
# Backend automated test suite (64 tests across 14 pytest modules: DB contracts, MVPs, RBAC, wallet locking, perf & ETag/304)
cd apps/api
.\.venv\Scripts\pytest.exe -v

# Frontend static analysis & 13/13 static/ISR production build check
cd apps/web
npm run lint
npm run build
```

---

<a id="demo-staff-rbac-roles"></a>

## Demo Staff RBAC Roles

Access the enterprise operations console at [`/admin`](https://hype2hand-web.vercel.app/admin) (or `http://localhost:3000/admin`) with one-click demo role selection or the credentials below:

| Role | Email | Password | Authorized Workspaces |
| :--- | :--- | :--- | :--- |
| **`ADMIN`** | `admin@hype2hand.test` | `Admin@12345` | Executive Overview · Orders & Fulfillment · C2C Moderation · Warehouse & Blindbox Stock · Auction Operations · RBAC & Audit Trail |
| **`SHOP_OPERATOR`** | `operator@hype2hand.test` | `Operator@12345` | Warehouse Overview · Orders & Fulfillment (GHN/GHTK Dispatch) · Blindbox SKU Inventory · Auction Operations |
| **`MODERATOR`** | `moderator@hype2hand.test` | `Moderator@12345` | Moderation Overview · C2C Listing Review (Approve/Reject + Audit) · Auction Operations · Journal Moderation |

---

<a id="legal-security--compliance"></a>

## Legal, Security & Compliance Notes

- **Vietnam Decree `117/2025/NĐ-CP` (E-Commerce Tax Withholding):** Interactive tax simulator on [`/policies`](https://hype2hand-web.vercel.app/policies) and live C2C tax telemetry inside `/admin` compute the mandatory `1.5%` individual C2C seller tax withholding (`98.5%` net seller payout under `0%` launch promo; `86.5%` net under standard `12%` platform service fee).
- **Vietnam Law `91/2025/QH15` (Personal Data Protection):** Dedicated Privacy & Data Rights controls on `/policies` documenting explicit consent boundaries, data minimization, access/export workflows, and retention transparency.
- **Security Controls Implemented in Code:** `PBKDF2-SHA256` salted password hashing, Bearer token session management, server-enforced RBAC dependencies, SQL row-level locking (`SELECT ... FOR UPDATE`) on financial mutations, `Cache-Control: private, no-store` default middleware on authenticated/mutating endpoints, and strict `.gitignore` / `.dockerignore` secret hygiene.
- **Payment Scope Transparency:** `H²H Wallet` ledger debits/credits and `Cash on Delivery (COD)` run live against the relational database; external payment gateways (`VietQR`, `MoMo`, `ZaloPay`, `3DS`) operate via clearly labeled demo confirmation adapters pending live merchant PSP onboarding.

---

<div align="center">
  <sub>Built with craft by <strong>Hype2Hand Engineering</strong> · Next.js 16 · FastAPI · Three.js · Neon PostgreSQL · Vercel</sub>
</div>
