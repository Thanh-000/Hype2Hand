export const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Chờ thanh toán",
  paid: "Đã thanh toán",
  confirmed: "Đã xác nhận",
  processing: "Đang xử lý",
  ready_to_ship: "Sẵn sàng giao",
  shipped: "Đang giao",
  delivered: "Đã giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Đã thanh toán",
  unpaid: "Chưa thanh toán",
  pending: "Đang chờ",
  due_on_delivery: "COD khi nhận",
  refunded: "Đã hoàn tiền",
  failed: "Thất bại",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "COD tiền mặt",
  bank_transfer: "Chuyển khoản",
  wallet: "Ví H²H",
};

export const MODERATION_STATUS_LABELS: Record<string, string> = {
  pending_review: "Chờ kiểm duyệt",
  approved: "Đã duyệt mở bán",
  changes_requested: "Yêu cầu bổ sung",
  rejected: "Đã từ chối",
};

export const AUCTION_STATUS_LABELS: Record<string, string> = {
  scheduled: "Đã lên lịch",
  live: "Đang diễn ra",
  open: "Đang mở phòng",
  active: "Đang đấu giá",
  bidding: "Đang trả giá",
  queued: "Chờ lên sàn",
  awaiting_product_deposit: "Chờ cọc lô hàng",
  sold: "Đã chốt phiên",
  completed: "Đã hoàn tất",
  ended: "Đã kết thúc",
  ended_with_winner: "Có người thắng",
  ended_no_bids: "Không có lượt giá",
  settled: "Đã tất toán",
  awaiting_deposit: "Chờ đặt cọc",
  pending: "Chờ lên sàn",
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Quản trị Điều hành",
  SHOP_OPERATOR: "Vận hành Kho",
  MODERATOR: "Kiểm duyệt viên",
  SELLER: "Người bán C2C",
  C2C_SELLER: "Người bán C2C",
  BUYER: "Người mua",
  MEMBER: "Thành viên",
  STAFF: "Nhân sự nội bộ",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  AUCTION_LISTING_REVIEW: "Kiểm duyệt tin C2C",
  SHOP_INVENTORY_ADJUST: "Điều chỉnh tồn kho SKU",
  SHOP_SHIPMENT_CREATE: "Tạo vận đơn Blindbox",
  SHOP_SHIPMENT_CREATED: "Tạo vận đơn Blindbox",
  RESERVATION_SWEEP: "Giải phóng giữ chỗ quá hạn",
  RESERVATION_RELEASE: "Giải phóng giữ chỗ quá hạn",
  MAINTENANCE_RESERVATION_RELEASE: "Giải phóng giữ chỗ quá hạn",
  RBAC_POLICY_AUDIT: "Kiểm toán chính sách RBAC",
  ROLE_UPDATED: "Cập nhật phân quyền",
  AUCTION_SETTLED: "Tất toán phiên đấu giá",
};

export const CARRIER_OPTIONS = [
  { value: "GHN", label: "Giao Hàng Nhanh (GHN)", hint: "24h nội thành" },
  { value: "GHTK", label: "Giao Hàng Tiết Kiệm (GHTK)", hint: "Liên tỉnh" },
  { value: "VTP", label: "Viettel Post", hint: "Toàn quốc" },
  { value: "JNT", label: "J&T Express", hint: "Nhanh 24–48h" },
];

export const QUICK_MODERATION_REASONS: Array<{
  label: string;
  note: string;
  kind: "approve" | "changes" | "reject";
}> = [
  {
    label: "Đạt chuẩn 12 bước",
    note: "Đạt chuẩn kiểm định 12 bước, ảnh chi tiết rõ nét và khai báo tình trạng đầy đủ.",
    kind: "approve",
  },
  {
    label: "Thiếu ảnh cận cảnh tem/nhãn",
    note: "Vui lòng bổ sung ảnh cận cảnh tem thương hiệu, đường may và nhãn size thực tế.",
    kind: "changes",
  },
  {
    label: "Chưa rõ khuyết điểm",
    note: "Cần khai báo chi tiết hơn các vết xước/khuyết điểm nhỏ để minh bạch cho người mua.",
    kind: "changes",
  },
  {
    label: "Không đúng phân hạng Cond",
    note: "Ảnh thực tế chưa khớp với phân hạng tình trạng đã chọn, cần điều chỉnh lại Cond.",
    kind: "changes",
  },
  {
    label: "Không đạt chính sách H²H",
    note: "Sản phẩm không đáp ứng tiêu chuẩn chất lượng hoặc danh mục kiểm định của Hype2Hand.",
    kind: "reject",
  },
];

export function formatShortDateTime(iso: string | null | undefined, locale: "vi" | "en" = "vi"): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString(locale === "en" ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function generateTrackingCode(carrier: string): string {
  const prefix = carrier.replace(/[^A-Z0-9]/gi, "").toUpperCase().slice(0, 4) || "H2H";
  const now = new Date();
  const stamp = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${stamp}-${rand}`;
}
