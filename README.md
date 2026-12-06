# Hype2Hand — Personal Redesign & Engineering Hardening Edition

Repository độc lập (tách hoàn toàn khỏi luồng nhóm chính) nâng cấp toàn diện **UI/UX** theo khung chuẩn kết hợp **`Leonxlnx/taste-skill` (`tasteskill 2.5.1`)** và **`nextlevelbuilder/ui-ux-pro-max-skill`**, đồng thời khắc phục triệt để các lỗi **P0/P1** ở cả Backend (FastAPI) và Frontend (Next.js 16 + Tailwind CSS v4).

## 1. Hệ thống Thiết kế Thống nhất (`design-system/hype2hand/`)

- **`MASTER.md` / `tokens.json` / `tokens.css`**: Sinh tự động từ `ui-ux-pro-max-skill`.
- **`UNIFIED_TASTE_PROMAX_SPEC.md`**: Chuẩn hóa kết hợp hai bộ quy tắc:
  - **Typography chống AI-slop:** Thay `Plus Jakarta Sans` (bị cấm trong Taste-Skill) bằng **`Bricolage Grotesque`** (Display 500–700) + **`Be Vietnam Pro`** (Body nền `16px`, `line-height: 1.6`, không chữ nội dung `< 13px`) + **`JetBrains Mono`** (`tabular-nums`).
  - **Hệ màu trung tính cổ điển:** Alabaster (`#FAF9F6`), Soft Sand (`#F2F0EB`), Navy Slate (`#2D3142`), Rust Orange (`#BF4520`, kiểm soát diện tích nhấn), Verified Emerald (`#1B7F5C`) — 0% màu tím/lavender AI slop.
  - **Bố cục chuẩn First Screen & Đa tuyến thực sự:** Bỏ dải thông báo trên header, bỏ nút floating dev con mắt, xóa toàn bộ nhãn bài tập (`PART 3.3`, `LOT_PREVIEW`, `LOT_BIDDING`); tách thành **9 route Next.js App Router độc lập**: `/`, `/blindbox`, `/auctions`, `/marketplace`, `/checkout`, `/account`, `/journal`, `/policies`, `/admin`.
  - **Khả năng truy cập (WCAG 2.2 AA) & Vi tương tác:** Duy nhất 1 `<h1>` mỗi trang, có `skip-link`, `CartDrawer` với live-region nguyên tử (`role="status" aria-atomic="true"`), Form Checkout có Focusable Error Summary + `aria-describedby` + `onBlur` validation, `AuthDialog` đóng bằng `Esc` + nút hiện/ẩn mật khẩu, vi tương tác `180–220ms` tôn trọng `prefers-reduced-motion`.

## 2. Các lỗi P0/P1 đã khắc phục so với bản gốc

### Backend (`apps/api/app/`)
- **`storefront/wallet.py`**: Bổ sung khóa dòng `SELECT ... FOR UPDATE` trong `get_or_create_wallet(..., for_update=True)` cho `credit()` và `debit()` (chống race condition / double-spend).
- **`shopping/router.py`**: Chặn payment bypass đơn `wallet` ở `/confirm`; kiểm tra quá hạn `payment_due_at`; chặn đánh giá toàn khoảng trắng; tối ưu N+1 query (`_product_payloads_bulk`) giảm ~800 câu SQL xuống 5 câu/trang.
- **`blindbox/router.py`**: Chặn `wallet` ở `/simulate`; kiểm tra quá hạn `payment_due_at`; bổ sung kiểm tra tồn kho ở `PATCH /carts/{id}/items/{sku_id}`.
- **`auction/router.py`**: Không hoàn nhầm tiền cọc vào phòng cho người thắng lô khi đóng phòng (`_room_advance`); chặn người bán tự đấu giá món hàng của mình (`place_bid`).
- **`workflows/router.py`**: Chuyển `order.status = "ready_to_ship"` sau khi tạo vận đơn; lưu đúng `before_data` và trạng thái `rejected` khi duyệt tin; khử N+1 query ở `shop_inventory`.
- **`storefront/router.py` & `identity/auth.py`**: Cập nhật `view_count` nguyên tử ở cấp SQL; bắt `IntegrityError` ở like/subscribe; chặn chuỗi toàn khoảng trắng.

### Frontend (`apps/web/src/`)
- **Đồng bộ 100% phí vận chuyển với Backend (`lib/format.ts`):** `30.000₫`, miễn phí cho đơn trên `500.000₫` (khớp `apps/api/app/core/shipping.py`).
- **Giỏ hàng thật (`lib/cart.tsx`) & `CartDrawer`:** Lưu trữ món bền vững, tăng/giảm số lượng, xóa món và thanh toán đa sản phẩm.
- **Sàn đấu giá nâng cấp (`app/auctions/page.tsx`):** Chuyển đổi cả 5 phòng đấu giá, khôi phục trạng thái vé sau khi tải lại trang (`getMyAuctionRoomParticipation`), hiển thị đúng bước giá `minimum_increment_minor` từ máy chủ.
- **Tài khoản thật (`app/account/page.tsx`):** Tải lịch sử đơn hàng (`listBuyerOrders`) và sao kê Ví H²H (`listWalletTransactions`) trực tiếp từ API.
- **Tạp chí thông minh (`app/journal-cards.tsx`):** Chỉ ghi nhận lượt xem khi người đọc thực sự mở bài viết (không bắn 5 request `POST /view` tự động khi mở trang chủ).
- **Bảo mật cấu hình (`next.config.ts`):** Thay wildcard `remotePatterns: **` bằng danh sách host HTTPS hợp lệ.

## 3. Chạy cục bộ

```bash
# Frontend (Next.js 16)
cd apps/web
npm install
npm run dev
```

Mặc định Frontend proxy `/api/:path*` tới `https://e-commerce-7l62.onrender.com` (hoặc cấu hình `API_PROXY_TARGET` trỏ về backend cục bộ của bạn).
