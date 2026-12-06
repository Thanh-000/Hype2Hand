# Hype2Hand — Personal Redesign & Backend Engineering Edition

Repository cá nhân độc lập (tách hoàn toàn khỏi luồng nhóm chính) nâng cấp toàn diện **UI/UX** theo khung chuẩn kết hợp **`Leonxlnx/taste-skill` (`tasteskill 2.5.1`)** và **`nextlevelbuilder/ui-ux-pro-max-skill`**, đồng thời rà soát, chuẩn hóa kiến trúc và gia cố **Backend (FastAPI + SQLAlchemy 2 + PostgreSQL/SQLite)** kèm bộ kiểm thử tự động toàn diện.

## 1. Cấu trúc Repository gọn sạch

```text
hype2hand-personal/
├── apps/
│   ├── api/                  # FastAPI Backend (modular domain routers + Alembic + Pytest)
│   │   ├── app/
│   │   │   ├── admin/        # RBAC authorization check endpoints
│   │   │   ├── auction/      # Standalone + sequential auction rooms, bids, settlement & scheduler
│   │   │   ├── blindbox/     # Blindbox catalog, guest carts, checkout, collector cards
│   │   │   ├── core/         # Shipping rules, fail-open Redis cache + prefix invalidation, reservation sweeper
│   │   │   ├── db/           # SQLAlchemy 2 models & conditional PostgreSQL/SQLite session factory
│   │   │   ├── identity/     # PBKDF2-SHA256 auth, bearer sessions, RBAC dependencies
│   │   │   ├── shopping/     # Secondhand C2C/recommerce catalog, cart, checkout & verified reviews
│   │   │   ├── storefront/   # H2H Wallet (row-locked ledger), Session Passes & Journal engagement
│   │   │   └── workflows/    # Seller onboarding, moderation audit, inventory, shipments, ops maintenance
│   │   ├── alembic/          # Database migrations
│   │   ├── scripts/          # Idempotent demo & collector card seeders
│   │   ├── tests/            # 11 pytest modules covering DB contracts, MVPs, hardening & seeded E2E smoke
│   │   └── pyproject.toml    # Pytest configuration
│   └── web/                  # Next.js 16 (App Router) + Tailwind CSS v4 frontend
├── design-system/
│   └── hype2hand/            # Unified Design System (MASTER.md, tokens.json, tokens.css, spec)
└── docs/
    ├── architecture/         # ERD, System Architecture, User Flows
    └── deploy/               # Render rollout guide
```

## 2. Nâng cấp & Gia cố Backend (`apps/api`)

### Bảo mật, Tính toàn vẹn tài chính & Concurrency
- **Khóa dòng ví & giao dịch (`storefront/wallet.py`):** `SELECT ... FOR UPDATE` trên `get_or_create_wallet(..., for_update=True)` trong `credit()` và `debit()` ngăn double-spend và lệch số dư.
- **Chặn payment bypass (`blindbox/router.py`, `shopping/router.py`):** Chặn đơn `payment_method == "wallet"` ở `/payment-attempts/{id}/simulate` và `/shopping/orders/{id}/confirm` (`409 Conflict`), bắt buộc đi qua endpoint `/pay-wallet`.
- **Kiểm soát hết hạn & tự động giải phóng giữ chỗ tồn kho (`core/reservations.py`, `auction/scheduler.py`, `workflows/router.py`):**
  - Kiểm tra nghiêm `payment_due_at` trên tất cả endpoint thanh toán/xác nhận (kể cả COD).
  - Bộ quét `release_expired_reservations()` tự động hủy đơn quá hạn ở cả 3 kênh (Blindbox, Secondhand, Auction), trả `reserved_qty` / `reserved_quantity` về kho, cập nhật `InventoryReservation` & `PaymentAttempt` thành `expired`, chạy định kỳ trong scheduler và có endpoint `POST /api/v1/admin/maintenance/release-expired-reservations` (RBAC `SHOP_OPERATOR` / `ADMIN`).
- **Hoàn thiện vòng đời tài chính Đấu giá (`auction/router.py`):**
  - Chặn người bán tự đặt giá trên món hàng của mình (`403`).
  - Chuẩn hóa hoàn cọc vào phòng 5%: tự động hoàn khi đóng phòng cho người tham gia và người thắng đã hoàn tất cọc sản phẩm 10% (`status == "sold"`), nhưng **giữ lại** đối với người thắng chưa nộp cọc sản phẩm (`awaiting_product_deposit`).
  - Bổ sung `GET /api/v1/auctions/orders/me` và `POST /api/v1/auctions/orders/{order_id}/pay-wallet` (idempotent) để người thắng thanh toán số dư còn lại bằng Ví H²H.
- **Khóa cạnh tranh giỏ hàng & thanh toán:** Khóa `Cart`, `ShopOrder`, `PaymentAttempt`, `AuctionRoomParticipant` bằng `with_for_update()` và rollback sạch khi có ngoại lệ.

### Hiệu năng, Cache & Chất lượng dữ liệu
- **Khử toàn diện truy vấn N+1:** Tối ưu truy vấn hàng loạt (`in_` / `GROUP BY` / `outerjoin`) trên `shopping/router.py` (`_product_payloads_bulk`, `get_shopping_cart`), `blindbox/router.py` (`list_products`, `list_collector_collection`), `auction/router.py` (`list_auctions`, `list_auction_rooms`, `get_auction_room`), và `workflows/router.py` (`shop_inventory`).
- **Xóa cache tự động (`core/cache.py`):** Bổ sung `delete_prefix("blindbox:catalog:")` fail-open, tự động làm mới cache danh mục mỗi khi tồn kho Blindbox biến động.
- **Ràng buộc dữ liệu & nghiệp vụ vận hành (`identity/auth.py`, `workflows/router.py`, `storefront/router.py`):**
  - Chặn chuỗi toàn khoảng trắng và email sai định dạng; cập nhật `view_count` nguyên tử ở cấp SQL; bắt `IntegrityError` ở like/subscribe.
  - Sửa `review_listing()` lưu đúng `before_data` và chuyển `status = "rejected"`; xác thực `category_id` tồn tại (`404`); cho phép tạo vận đơn cả với đơn COD đã xác nhận (`confirmed`) và chuyển `order.status = "ready_to_ship"`.
  - Bổ sung `GET /api/v1/buyer/recommerce-orders` và `GET /api/v1/shop/recommerce-orders`.

## 3. Nâng cấp UI/UX & 3D Web chuyên nghiệp (`apps/web` & `design-system/hype2hand/`)

- **Chuẩn thiết kế hợp nhất 5 bộ kỹ năng (`design-system/hype2hand/3D_UIUX_STANDARD.md`):** Kết hợp `Taste-Skill 2.5.1` × `UI/UX Pro Max` × `Flaeren/immersive-3d-web` × `CloudAI-X/threejs-skills` × `3d-website-architect`.
- **Sân khấu 3D WebGL PBR hộp Blindbox (`components/three/Blindbox3DStage.tsx`):**
  - Mô hình 3D hộp Kraft rỗng 5 mặt chân thực (không dùng hình khối 3D vô nghĩa), texture sợi giấy Kraft + bump map sinh thủ tục, ánh sáng mềm studio bằng `RoomEnvironment` IBL (0 file `.glb`/`.hdr` nặng chặn tải trang), bản lề mở nắp 115° làm nổi thẻ sưu tầm `MeshPhysicalMaterial` (`iridescence` + `clearcoat`) và vé Free Pass bên trong.
  - Kéo xoay 360° có quán tính giảm chấn, điều khiển phím mũi tên + `Space`/`R`, 3 điểm hotspot chiếu tọa độ 3D lên DOM (0 React re-render/frame), lazy-load qua `next/dynamic({ ssr: false })` để trang Checkout/Account/Admin không gánh 1 byte WebGL, tự tạm dừng khi cuộn khuất màn hình (`IntersectionObserver`) hoặc ẩn tab, hỗ trợ `prefers-reduced-motion` và nút chuyển ảnh tĩnh.
- **Thẻ sưu tầm 3D Holographic lật 2 mặt (`components/ui/CollectorCard3D.tsx`):** Chuyển đổi 3 hạng thẻ (`Rare 25%`, `Legendary 12.5%`, `Secret 3.2%`), ánh phản chiếu theo con trỏ không gây re-render và lật 180° xem chứng nhận kiểm định 12 bước.
- **Chiều sâu xúc giác & Vi tương tác nhất quán (`components/ui/TiltSurface.tsx`, `styles.css`):** Dùng chung đường cong `--ease-out-expo`, gạch chân điều hướng GPU `scaleX()`, ánh quét nhẹ riêng cho 1 nút Hero CTA duy nhất, và nghiêng 3D kiềm chế (`4°–4.5°`) trên thẻ Blindbox, bục trưng bày đấu giá và ảnh kiểm định đồ cũ.
- **Typography & Hệ màu chống AI-slop:** `Bricolage Grotesque` + `Be Vietnam Pro` (`16px`) + `JetBrains Mono` (`tabular-nums`); Alabaster (`#FAF9F6`), Soft Sand (`#F2F0EB`), Navy Slate (`#2D3142`), Rust Orange (`#BF4520`), Verified Emerald (`#1B7F5C`).
- **Đồng bộ nghiệp vụ FE ↔ BE:** Phí vận chuyển `30.000₫` (miễn phí đơn trên `500.000₫`), giỏ hàng thật (`CartProvider` + `CartDrawer`), khôi phục trạng thái vé đấu giá, sao kê Ví H²H trực tiếp từ API, và WCAG 2.2 AA.

## 4. Chạy & Kiểm thử cục bộ

### Khởi chạy nhanh 1 lệnh (Full-Stack BE + FE + Seed 200+ sản phẩm)

```powershell
.\start-demo.ps1
# Hoặc nạp lại dữ liệu demo từ đầu:
.\start-demo.ps1 -ResetDb
```

Mở trình duyệt tại `http://localhost:3000` (API Swagger tại `http://127.0.0.1:8000/docs`). Tài khoản demo sẵn có:
- **ADMIN:** `admin@hype2hand.test` / `Admin@12345`
- **SHOP_OPERATOR:** `operator@hype2hand.test` / `Operator@12345`
- **MODERATOR:** `moderator@hype2hand.test` / `Moderator@12345`

### Backend (FastAPI + Pytest)

```bash
cd apps/api
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\pip.exe install -r requirements-dev.txt
.\.venv\Scripts\pytest.exe -v
# Chạy API server cục bộ (SQLite hoặc PostgreSQL qua DATABASE_URL):
.\.venv\Scripts\uvicorn.exe app.main:app --reload --port 8000
```

### Frontend (Next.js 16)

```bash
cd apps/web
npm install
npm run lint
npm run build
npm run dev
```

Mặc định Frontend proxy `/api/:path*` tới biến môi trường `API_PROXY_TARGET` (ví dụ `http://127.0.0.1:8000` khi chạy cục bộ).
