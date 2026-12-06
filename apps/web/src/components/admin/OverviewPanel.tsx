"use client";

import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Gavel,
  Heart,
  Landmark,
  MessageSquare,
  PackageCheck,
  ShieldAlert,
  ShieldCheck,
  Star,
  TrendingUp,
  Truck,
  UsersRound,
  XCircle,
} from "lucide-react";
import {
  CategoryDistributionChart,
  ChannelGmvChart,
  ConditionQualityChart,
  KpiStatCard,
  OrderStatusMiniBar,
  WarehouseStockGauges,
} from "@/components/admin/AdminCharts";
import { ORDER_STATUS_LABELS, formatShortDateTime } from "@/components/admin/adminLabels";
import type { AdminWorkspaceId, StaffRoleProfile } from "@/components/admin/AdminShell";
import { SmartPhoto } from "@/components/BrandMark";
import { formatMoney, safeImage } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import type { AdminOverviewResponse } from "@/lib/types";

interface OverviewPanelProps {
  roleProfile: StaffRoleProfile;
  overview: AdminOverviewResponse | null;
  loading: boolean;
  onNavigate: (workspace: AdminWorkspaceId) => void;
}

export function OverviewPanel({
  roleProfile,
  overview,
  loading,
  onNavigate,
}: OverviewPanelProps) {
  const { locale } = useLocale();

  if (!overview) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded-2xl border border-ink/10 bg-surface/70 p-5"
          />
        ))}
        {!loading && (
          <p className="col-span-full rounded-2xl border border-ink/12 bg-surface/85 p-6 text-center text-sm text-muted">
            Chưa có dữ liệu tổng quan. Nhấn Làm mới để đồng bộ lại từ máy chủ.
          </p>
        )}
      </div>
    );
  }

  const { kpis, charts, journal_summary: journalSummary } = overview;
  const totalOrdersAll =
    kpis.blindbox_orders + kpis.marketplace_orders + kpis.auction_orders;
  const processedOrdersCount = Math.max(
    0,
    totalOrdersAll - kpis.blindbox_ready_to_dispatch
  );
  const fulfillmentProgressPct =
    totalOrdersAll > 0
      ? Math.round((processedOrdersCount / totalOrdersAll) * 100)
      : 100;

  /* ---------------------------------------------------------------------- */
  /* ROLE 1: ADMIN — Executive Control Center                               */
  /* ---------------------------------------------------------------------- */
  if (roleProfile === "ADMIN") {
    return (
      <div className="space-y-6">
        {/* Executive Obsidian Spotlight Banner */}
        <section className="h2h-obsidian rounded-2xl border border-ink/15 bg-ink p-5 text-paper shadow-md sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/12 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-live">
                  <ShieldCheck size={13} aria-hidden="true" />
                  RBAC · ADMIN
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-paper/10 px-2.5 py-0.5 text-xs text-paper/85">
                  <Landmark size={12} aria-hidden="true" />
                  Thuế NĐ 117/2025 (1,5% C2C):{" "}
                  <strong className="font-mono tabular-nums text-paper">
                    {formatMoney(kpis.estimated_decree_117_tax_minor)}
                  </strong>
                </span>
              </div>
              <h2 className="mt-2.5 font-display text-xl font-semibold text-paper sm:text-2xl">
                Toàn cảnh Điều hành Đa kênh Hype2Hand
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-paper/75">
                Theo dõi đồng bộ GMV 3 kênh, năng lực kho Blindbox, hàng đợi kiểm duyệt 12 bước và nhật ký kiểm toán RBAC theo thời gian thực.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate("orders")}
                className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-paper px-3.5 text-xs font-semibold text-ink hover:opacity-90"
              >
                <Truck size={14} aria-hidden="true" />
                <span>Tạo vận đơn ({kpis.blindbox_ready_to_dispatch})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("moderation")}
                className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper/25 bg-paper/10 px-3.5 text-xs font-semibold text-paper hover:bg-paper/20"
              >
                <ShieldAlert size={14} aria-hidden="true" />
                <span>Duyệt tin ({kpis.listings_pending})</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("governance")}
                className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper/25 bg-paper/10 px-3.5 text-xs font-semibold text-paper hover:bg-paper/20"
              >
                <UsersRound size={14} aria-hidden="true" />
                <span>Nhật ký ({kpis.total_audit_events ?? 0})</span>
              </button>
            </div>
          </div>
        </section>

        {/* 6 Executive KPI Cards */}
        <section
          aria-label="Chỉ số điều hành cốt lõi"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          <KpiStatCard
            label="Tổng GMV 3 kênh"
            value={formatMoney(kpis.combined_gmv_minor)}
            badgeText={`C2C ${formatMoney(kpis.c2c_gmv_minor)}`}
            detail={`Blindbox ${formatMoney(kpis.blindbox_gmv_minor)}`}
            tone="rust"
            icon={<TrendingUp size={18} />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Tổng đơn hàng toàn sàn"
            value={totalOrdersAll}
            badgeText={`${kpis.blindbox_ready_to_dispatch} đơn chờ giao`}
            detail={`${kpis.marketplace_orders} Sàn cũ · ${kpis.blindbox_orders} Blindbox`}
            tone="sky"
            icon={<Truck size={18} />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Hàng đợi kiểm duyệt C2C"
            value={kpis.listings_pending}
            badgeText={`${kpis.listings_approved} đã duyệt`}
            detail={`${kpis.listings_rejected} từ chối · ${kpis.marketplace_items_active} đang bán`}
            tone={kpis.listings_pending > 0 ? "warning" : "verified"}
            icon={<ShieldAlert size={18} />}
            onClick={() => onNavigate("moderation")}
          />
          <KpiStatCard
            label="Tồn kho Blindbox khả dụng"
            value={kpis.blindbox_units_available}
            badgeText={
              kpis.low_stock_sku_count > 0
                ? `${kpis.low_stock_sku_count} SKU sắp hết`
                : "Đủ định mức"
            }
            detail={`${kpis.blindbox_sku_count} SKU · Giữ chỗ ${kpis.blindbox_units_reserved}`}
            tone={kpis.low_stock_sku_count > 0 ? "warning" : "verified"}
            icon={<Boxes size={18} />}
            onClick={() => onNavigate("inventory")}
          />
          <KpiStatCard
            label="Phòng Đấu giá & Lô hàng"
            value={`${kpis.auction_rooms_live}/${kpis.auction_rooms_total} mở`}
            badgeText={`${kpis.auction_lots_active} lô hoạt động`}
            detail={`${kpis.auction_bids_total} lượt trả giá ghi nhận`}
            tone="verified"
            icon={<Gavel size={18} />}
            onClick={() => onNavigate("auctions")}
          />
          <KpiStatCard
            label="Tài khoản RBAC & Kiểm toán"
            value={kpis.total_users ?? 0}
            badgeText={`${kpis.total_audit_events ?? 0} nhật ký`}
            detail={`Đánh giá TB ${kpis.marketplace_avg_rating.toFixed(2)}★ (${kpis.marketplace_review_count})`}
            tone="default"
            icon={<UsersRound size={18} />}
            onClick={() => onNavigate("governance")}
          />
        </section>

        {/* Primary Charts Grid */}
        <div className="grid gap-5 xl:grid-cols-2">
          <ChannelGmvChart data={charts.revenue_by_channel} />
          <ConditionQualityChart data={charts.condition_distribution} />
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          <CategoryDistributionChart data={charts.inventory_by_category} />
          <WarehouseStockGauges
            items={charts.sku_stock_levels.map((s) => ({
              sku_id: s.sku_id,
              sku_code: s.sku_code,
              title: s.title,
              variant: s.variant,
              stock: s.available_qty,
              on_hand: s.on_hand_qty,
              reserved: s.reserved_qty,
              status: s.status,
            }))}
          />
        </div>

        {/* Order Status & Journal Pulse Row */}
        <div className="grid gap-5 xl:grid-cols-[1.15fr_0.85fr]">
          <OrderStatusMiniBar
            data={charts.orders_by_status}
            labels={ORDER_STATUS_LABELS}
          />

          <section className="rounded-2xl border border-ink/12 bg-surface/85 p-5 shadow-2xs backdrop-blur-md">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen size={16} aria-hidden="true" className="text-rust" />
                <h3 className="font-display text-base font-semibold text-ink">
                  Tương tác Tạp chí H²H & Cộng đồng
                </h3>
              </div>
              <span className="font-mono text-xs font-semibold text-verified-ink tabular-nums">
                {kpis.marketplace_avg_rating.toFixed(2)} ★ / 5
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-ink/10 bg-paper/70 p-3">
                <p className="text-[11px] text-muted">Bài viết</p>
                <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                  {kpis.journal_posts}
                </p>
              </div>
              <div className="rounded-xl border border-ink/10 bg-paper/70 p-3">
                <p className="text-[11px] text-muted">Lượt xem</p>
                <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                  {kpis.journal_views}
                </p>
              </div>
              <div className="rounded-xl border border-ink/10 bg-paper/70 p-3">
                <p className="text-[11px] text-muted">Lượt thích</p>
                <p className="mt-1 font-mono text-xl font-bold text-rust tabular-nums">
                  {kpis.journal_likes}
                </p>
              </div>
              <div className="rounded-xl border border-ink/10 bg-paper/70 p-3">
                <p className="text-[11px] text-muted">Thảo luận</p>
                <p className="mt-1 font-mono text-xl font-bold text-ink tabular-nums">
                  {kpis.journal_comments}
                </p>
              </div>
            </div>

            <p className="mt-3 text-xs text-muted">
              {kpis.journal_subscribers} độc giả đăng ký bản tin · Điểm Cond trung bình toàn sàn{" "}
              <strong className="font-mono text-ink tabular-nums">
                {kpis.marketplace_avg_cond_score.toFixed(2)}/10
              </strong>
              .
            </p>
          </section>
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* ROLE 2: SHOP_OPERATOR — Warehouse & Fulfillment Operations Console     */
  /* ---------------------------------------------------------------------- */
  if (roleProfile === "SHOP_OPERATOR") {
    return (
      <div className="space-y-6">
        {/* Warehouse Scope Header */}
        <section className="h2h-obsidian rounded-2xl border border-ink/15 bg-ink p-5 text-paper shadow-md sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
                  <PackageCheck size={13} aria-hidden="true" />
                  RBAC · SHOP_OPERATOR
                </span>
                <span className="rounded-full bg-paper/12 px-2.5 py-0.5 text-xs text-paper/85">
                  Phạm vi: Đơn hàng · Tạo vận đơn · Tồn kho SKU · Lịch phiên
                </span>
              </div>
              <h2 className="mt-2.5 font-display text-xl font-semibold text-paper sm:text-2xl">
                Trung tâm Vận hành Kho & Điều phối Giao vận
              </h2>
              <p className="mt-1 max-w-2xl text-sm text-paper/75">
                Ưu tiên xuất kho các đơn Blindbox đã xác nhận trong khung SLA 24 giờ, bổ sung kịp thời các SKU dưới ngưỡng cảnh báo và theo dõi lịch phiên đấu giá để đóng gói.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate("orders")}
                className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-paper px-4 text-xs font-semibold text-ink hover:opacity-90"
              >
                <Truck size={14} aria-hidden="true" />
                <span>Xử lý vận đơn ({kpis.blindbox_ready_to_dispatch})</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate("inventory")}
                className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper/25 bg-paper/10 px-4 text-xs font-semibold text-paper hover:bg-paper/20"
              >
                <Boxes size={14} aria-hidden="true" />
                <span>Bổ sung tồn kho SKU</span>
              </button>
            </div>
          </div>
        </section>

        {/* 5 Fulfillment KPI Cards */}
        <section
          aria-label="Chỉ số vận hành kho và giao vận"
          className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
        >
          <KpiStatCard
            label="Đơn sẵn sàng giao"
            value={kpis.blindbox_ready_to_dispatch}
            badgeText="Ưu tiên xuất kho"
            detail="Đã thanh toán / COD"
            tone="rust"
            icon={<Truck size={18} />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Tổng đơn 2 kênh"
            value={kpis.blindbox_orders + kpis.marketplace_orders}
            badgeText={`${kpis.blindbox_orders} Blindbox`}
            detail={`${kpis.marketplace_orders} đơn Sàn cũ`}
            tone="sky"
            icon={<PackageCheck size={18} />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Tổng tồn kho Blindbox"
            value={kpis.blindbox_units_available}
            badgeText={`${kpis.blindbox_sku_count} SKU`}
            detail={`Trên kho ${kpis.blindbox_units_on_hand} · Giữ ${kpis.blindbox_units_reserved}`}
            tone="verified"
            icon={<Boxes size={18} />}
            onClick={() => onNavigate("inventory")}
          />
          <KpiStatCard
            label="Cảnh báo SKU sắp hết"
            value={kpis.low_stock_sku_count}
            badgeText={kpis.low_stock_sku_count > 0 ? "Cần nhập thêm" : "An toàn"}
            detail="Ngưỡng cảnh báo ≤ 5 hộp"
            tone={kpis.low_stock_sku_count > 0 ? "warning" : "verified"}
            icon={<AlertTriangle size={18} />}
            onClick={() => onNavigate("inventory")}
          />
          <KpiStatCard
            label="Tiến độ xử lý SLA 24h"
            value={`${fulfillmentProgressPct}%`}
            badgeText={`${processedOrdersCount}/${totalOrdersAll} đơn`}
            detail="Đơn đã xác nhận / xuất vận"
            tone="verified"
            icon={<Clock size={18} />}
          />
        </section>

        {/* Warehouse Gauges + Channel Breakdown */}
        <div className="grid gap-5 xl:grid-cols-2">
          <WarehouseStockGauges
            items={charts.sku_stock_levels.map((s) => ({
              sku_id: s.sku_id,
              sku_code: s.sku_code,
              title: s.title,
              variant: s.variant,
              stock: s.available_qty,
              on_hand: s.on_hand_qty,
              reserved: s.reserved_qty,
              status: s.status,
            }))}
          />
          <ChannelGmvChart
            data={charts.revenue_by_channel}
            title="Tỷ trọng Đơn hàng & GMV theo kênh giao vận"
            subtitle="Theo dõi khối lượng xử lý giữa Blindbox B2C, Sàn đồ cũ C2C và Đấu giá"
          />
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          <OrderStatusMiniBar
            data={charts.orders_by_status}
            labels={ORDER_STATUS_LABELS}
          />
          <CategoryDistributionChart
            data={charts.inventory_by_category}
            title="Phân bổ tồn hàng 10 danh mục Sàn đồ cũ"
            subtitle="Hỗ trợ lên kế hoạch đóng gói và chuẩn bị vật tư giao nhận"
          />
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------------- */
  /* ROLE 3: MODERATOR — Trust, Inspection & Content Moderation Console     */
  /* ---------------------------------------------------------------------- */
  return (
    <div className="space-y-6">
      {/* Trust & Moderation Scope Header */}
      <section className="h2h-obsidian rounded-2xl border border-ink/15 bg-ink p-5 text-paper shadow-md sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-400/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-200">
                <ClipboardCheck size={13} aria-hidden="true" />
                RBAC · MODERATOR
              </span>
              <span className="rounded-full bg-paper/12 px-2.5 py-0.5 text-xs text-paper/85">
                Phạm vi: Kiểm duyệt C2C 12 bước · Giám sát Đấu giá · Tạp chí H²H
              </span>
            </div>
            <h2 className="mt-2.5 font-display text-xl font-semibold text-paper sm:text-2xl">
              Trung tâm Kiểm duyệt Tin đăng & Chuẩn Chất lượng Sàn
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-paper/75">
              Bảo vệ niềm tin người mua thông qua quy trình kiểm định 12 bước, minh bạch khai báo khuyết điểm và kiểm soát tuân thủ tại 5 phòng đấu giá C2C.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate("moderation")}
              className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-paper px-4 text-xs font-semibold text-ink hover:opacity-90"
            >
              <ShieldAlert size={14} aria-hidden="true" />
              <span>Mở hàng đợi ({kpis.listings_pending} chờ duyệt)</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate("auctions")}
              className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper/25 bg-paper/10 px-4 text-xs font-semibold text-paper hover:bg-paper/20"
            >
              <Gavel size={14} aria-hidden="true" />
              <span>Xem Đấu giá & Tạp chí</span>
            </button>
          </div>
        </div>
      </section>

      {/* 6 Trust & Quality KPI Cards */}
      <section
        aria-label="Chỉ số kiểm duyệt và chất lượng"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        <KpiStatCard
          label="Tin C2C chờ duyệt"
          value={kpis.listings_pending}
          badgeText="Cần thẩm định"
          detail="Ghi nhận kèm AuditEvent"
          tone={kpis.listings_pending > 0 ? "rust" : "verified"}
          icon={<ShieldAlert size={18} />}
          onClick={() => onNavigate("moderation")}
        />
        <KpiStatCard
          label="Đã duyệt mở bán"
          value={kpis.listings_approved}
          badgeText={`${kpis.marketplace_items_active} đang hiển thị`}
          detail="Đạt chuẩn kiểm định 12 bước"
          tone="verified"
          icon={<CheckCircle2 size={18} />}
          onClick={() => onNavigate("moderation")}
        />
        <KpiStatCard
          label="Từ chối & Yêu cầu sửa"
          value={kpis.listings_rejected + kpis.listings_changes_requested}
          badgeText={`${kpis.listings_rejected} từ chối`}
          detail={`${kpis.listings_changes_requested} chờ người bán bổ sung`}
          tone="warning"
          icon={<XCircle size={18} />}
          onClick={() => onNavigate("moderation")}
        />
        <KpiStatCard
          label="Điểm Cond trung bình sàn"
          value={`${kpis.marketplace_avg_cond_score.toFixed(2)}/10`}
          badgeText="Chuẩn kiểm định"
          detail="Tính trên toàn bộ sản phẩm mở bán"
          tone="sky"
          icon={<Award size={18} />}
        />
        <KpiStatCard
          label="Đánh giá người mua"
          value={`${kpis.marketplace_avg_rating.toFixed(2)} ★`}
          badgeText={`${kpis.marketplace_review_count} đánh giá`}
          detail="Phản hồi thực tế sau giao nhận"
          tone="verified"
          icon={<Star size={18} />}
        />
        <KpiStatCard
          label="Tương tác Tạp chí H²H"
          value={`${kpis.journal_posts} bài viết`}
          badgeText={`${kpis.journal_likes} thích · ${kpis.journal_comments} thảo luận`}
          detail={`${kpis.journal_views} lượt xem · ${kpis.journal_subscribers} theo dõi`}
          tone="default"
          icon={<BookOpen size={18} />}
          onClick={() => onNavigate("auctions")}
        />
      </section>

      {/* Quality & Category Charts */}
      <div className="grid gap-5 xl:grid-cols-2">
        <ConditionQualityChart data={charts.condition_distribution} />
        <CategoryDistributionChart data={charts.inventory_by_category} />
      </div>

      {/* Editorial Journal Highlights for Moderators */}
      {journalSummary.length > 0 && (
        <section className="rounded-2xl border border-ink/12 bg-surface/85 p-5 shadow-2xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                Nội dung Tạp chí H²H đang xuất bản ({journalSummary.length} bài)
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Theo dõi mức độ quan tâm và bình luận cộng đồng trên các bài hướng dẫn kiểm định
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("auctions")}
              className="text-xs font-semibold text-rust hover:underline underline-offset-4"
            >
              Xem chi tiết phiên & tạp chí
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {journalSummary.slice(0, 3).map((post) => (
              <article
                key={post.id}
                className="flex gap-3 rounded-xl border border-ink/10 bg-paper/70 p-3"
              >
                <div className="w-20 shrink-0 overflow-hidden rounded-lg border border-ink/10">
                  <SmartPhoto
                    src={safeImage(post.image_url)}
                    alt={post.title}
                    ratio="aspect-square"
                    sizes="80px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-sm font-semibold text-ink">
                    {post.title}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-muted">
                    {formatShortDateTime(post.published_at, locale)}
                  </p>
                  <div className="mt-2 flex items-center gap-3 font-mono text-xs text-muted tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Heart size={12} aria-hidden="true" className="text-rust" />
                      {post.like_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare size={12} aria-hidden="true" />
                      {post.comment_count}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
