"use client";

import Image from "next/image";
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
  Leaf,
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
import { OPS_VISUALS } from "@/components/admin/adminVisuals";
import { SmartPhoto } from "@/components/BrandMark";
import { formatMoney, safeImage } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import type { AdminListingItem, AdminOverviewResponse } from "@/lib/types";

interface OverviewPanelProps {
  roleProfile: StaffRoleProfile;
  overview: AdminOverviewResponse | null;
  loading: boolean;
  skuImages?: Record<string, string>;
  pendingListings?: AdminListingItem[];
  onNavigate: (workspace: AdminWorkspaceId) => void;
}

export function OverviewPanel({
  roleProfile,
  overview,
  loading,
  skuImages,
  pendingListings = [],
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
    const opsNavigatorCards: Array<{
      workspace: AdminWorkspaceId;
      title: string;
      subtitle: string;
      metric: string;
      image: string;
      imageAlt: string;
    }> = [
      {
        workspace: "orders",
        title: "Điều phối Vận đơn & Đóng gói",
        subtitle: "Xử lý đơn Blindbox B2C & Sàn đồ cũ C2C",
        metric: `${kpis.blindbox_ready_to_dispatch} đơn chờ giao`,
        image: OPS_VISUALS.packaging3d,
        imageAlt: "Hộp đóng gói carton không rác nhựa Hype2Hand",
      },
      {
        workspace: "moderation",
        title: "Xưởng Kiểm định C2C 12 bước",
        subtitle: "Thẩm định tem nhãn, đường may và phân hạng Cond",
        metric: `${kpis.listings_pending} tin chờ duyệt`,
        image: OPS_VISUALS.moderationAtelier,
        imageAlt: "Bàn kiểm định quang học UV 12 bước Hype2Hand",
      },
      {
        workspace: "governance",
        title: "Kho Phân quyền & Nhật ký RBAC",
        subtitle: "Kiểm soát 3 nhóm quyền và nhật ký bất biến",
        metric: `${kpis.total_audit_events ?? 0} bản ghi`,
        image: OPS_VISUALS.governanceVault,
        imageAlt: "Khối khóa titan RBAC và chuỗi kiểm toán bất biến",
      },
    ];

    return (
      <div className="space-y-6">
        {/* Asymmetric Editorial Command Stage */}
        <section className="h2h-obsidian overflow-hidden rounded-2xl border border-ink/15 bg-[#161925] text-paper shadow-lg sm:rounded-3xl">
          <div className="grid lg:grid-cols-[1.35fr_0.9fr]">
            <div className="flex min-w-0 flex-col justify-between p-4 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-live/35 bg-live/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-live">
                    <ShieldCheck size={13} aria-hidden="true" />
                    RBAC · ADMIN
                  </span>
                  <span className="inline-flex flex-wrap items-center gap-1 rounded-full border border-paper/15 bg-paper/10 px-2.5 py-0.5 text-[11px] text-paper/90 sm:text-xs">
                    <Landmark size={12} aria-hidden="true" className="shrink-0" />
                    <span>Thuế NĐ 117/2025 (1,5% C2C):</span>
                    <strong className="font-mono tabular-nums text-white">
                      {formatMoney(kpis.estimated_decree_117_tax_minor)}
                    </strong>
                  </span>
                </div>

                <h2 className="mt-3 font-display text-xl font-semibold tracking-tight text-white sm:text-[28px]">
                  Toàn cảnh Điều hành Đa kênh Hype2Hand
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-paper/75">
                  Theo dõi đồng bộ GMV 3 kênh, năng lực kho Blindbox, hàng đợi kiểm định 12 bước và nhật ký kiểm toán RBAC theo thời gian thực.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                    GMV: <strong>{formatMoney(kpis.combined_gmv_minor)}</strong>
                  </span>
                  <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                    {totalOrdersAll} đơn · {kpis.marketplace_items_active} SP mở bán
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate("orders")}
                  className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-paper px-4 text-xs font-semibold text-ink hover:opacity-90"
                >
                  <Truck size={14} aria-hidden="true" />
                  <span>Tạo vận đơn ({kpis.blindbox_ready_to_dispatch})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("moderation")}
                  className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper/25 bg-paper/10 px-4 text-xs font-semibold text-paper hover:bg-paper/20"
                >
                  <ShieldAlert size={14} aria-hidden="true" />
                  <span>Duyệt tin ({kpis.listings_pending})</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate("governance")}
                  className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-paper/25 bg-paper/10 px-4 text-xs font-semibold text-paper hover:bg-paper/20"
                >
                  <UsersRound size={14} aria-hidden="true" />
                  <span>Nhật ký ({kpis.total_audit_events ?? 0})</span>
                </button>
              </div>
            </div>

            {/* Bespoke 3D Studio Visual Showcase */}
            <div className="relative min-h-[210px] overflow-hidden bg-[#0E111B] lg:min-h-[268px]">
              <Image
                src={OPS_VISUALS.adminCommand}
                alt="Khối lăng trụ 3D điều hành đa kênh Hype2Hand"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 480px"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#161925] via-[#161925]/55 to-transparent lg:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#161925] to-transparent lg:hidden"
              />
              <span
                data-no-translate="true"
                className="absolute right-3.5 bottom-3.5 rounded-full border border-white/15 bg-black/55 px-3 py-1 font-mono text-[11px] font-semibold tracking-wide text-white/95 backdrop-blur-md"
              >
                H²H 3-Channel Core
              </span>
            </div>
          </div>
        </section>

        {/* 6 Editorial Ledger KPI Tiles */}
        <section
          aria-label="Chỉ số điều hành cốt lõi"
          className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-3"
        >
          <KpiStatCard
            label="Tổng GMV 3 kênh"
            value={formatMoney(kpis.combined_gmv_minor)}
            badgeText={`C2C ${formatMoney(kpis.c2c_gmv_minor)}`}
            detail={`Blindbox ${formatMoney(kpis.blindbox_gmv_minor)}`}
            tone="rust"
            icon={<TrendingUp />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Tổng đơn hàng toàn sàn"
            value={totalOrdersAll}
            badgeText={`${kpis.blindbox_ready_to_dispatch} đơn chờ giao`}
            detail={`${kpis.marketplace_orders} Sàn cũ · ${kpis.blindbox_orders} Blindbox`}
            tone="sky"
            icon={<Truck />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Hàng đợi kiểm duyệt C2C"
            value={kpis.listings_pending}
            badgeText={`${kpis.listings_approved} đã duyệt`}
            detail={`${kpis.listings_rejected} từ chối · ${kpis.marketplace_items_active} đang bán`}
            tone={kpis.listings_pending > 0 ? "warning" : "verified"}
            icon={<ShieldAlert />}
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
            icon={<Boxes />}
            onClick={() => onNavigate("inventory")}
          />
          <KpiStatCard
            label="Phòng Đấu giá & Lô hàng"
            value={`${kpis.auction_rooms_live}/${kpis.auction_rooms_total} mở`}
            badgeText={`${kpis.auction_lots_active} lô hoạt động`}
            detail={`${kpis.auction_bids_total} lượt trả giá ghi nhận`}
            tone="verified"
            icon={<Gavel />}
            onClick={() => onNavigate("auctions")}
          />
          <KpiStatCard
            label="Tài khoản RBAC & Kiểm toán"
            value={kpis.total_users ?? 0}
            badgeText={`${kpis.total_audit_events ?? 0} nhật ký`}
            detail={`Đánh giá TB ${kpis.marketplace_avg_rating.toFixed(2)}★ (${kpis.marketplace_review_count})`}
            tone="default"
            icon={<UsersRound />}
            onClick={() => onNavigate("governance")}
          />
        </section>

        {/* 3-Card Operations Visual Navigator Strip */}
        <section
          aria-label="Điều hướng trực quan 3 trung tâm tác nghiệp"
          className="grid gap-4 md:grid-cols-3"
        >
          {opsNavigatorCards.map((card) => (
            <button
              key={card.workspace}
              type="button"
              onClick={() => onNavigate(card.workspace)}
              className="h2h-card group overflow-hidden rounded-2xl border border-ink/12 bg-surface/88 text-left shadow-2xs backdrop-blur-md hover:border-rust/45"
            >
              <div className="relative h-32 w-full overflow-hidden bg-[#121622]">
                <Image
                  src={card.image}
                  alt={card.imageAlt}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
                />
                <span className="absolute right-3 bottom-2.5 rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur-md tabular-nums">
                  {card.metric}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 p-4">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-semibold text-ink">
                    {card.title}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-muted">
                    {card.subtitle}
                  </p>
                </div>
                <ArrowRight
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-rust"
                />
              </div>
            </button>
          ))}
        </section>

        {/* Primary Charts Grid */}
        <div className="grid gap-5 xl:grid-cols-2">
          <ChannelGmvChart data={charts.revenue_by_channel} />
          <ConditionQualityChart data={charts.condition_distribution} />
        </div>

        <div className="grid gap-5 xl:grid-cols-2">
          <CategoryDistributionChart data={charts.inventory_by_category} />
          <WarehouseStockGauges
            skuImages={skuImages}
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

          <section className="rounded-2xl border border-ink/12 bg-surface/88 p-5 shadow-2xs backdrop-blur-md">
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
        {/* Asymmetric Warehouse Command Stage */}
        <section className="h2h-obsidian overflow-hidden rounded-2xl border border-ink/15 bg-[#161925] text-paper shadow-lg sm:rounded-3xl">
          <div className="grid lg:grid-cols-[1.35fr_0.9fr]">
            <div className="flex min-w-0 flex-col justify-between p-4 sm:p-7">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200">
                    <PackageCheck size={13} aria-hidden="true" />
                    RBAC · SHOP_OPERATOR
                  </span>
                  <span className="rounded-full border border-paper/15 bg-paper/10 px-2.5 py-0.5 text-[11px] text-paper/90 sm:text-xs">
                    Phạm vi: Đơn hàng · Tạo vận đơn · Tồn kho SKU · Lịch phiên
                  </span>
                </div>

                <h2 className="mt-3 font-display text-xl font-semibold tracking-tight text-white sm:text-[28px]">
                  Trung tâm Vận hành Kho & Điều phối Giao vận
                </h2>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-paper/75">
                  Ưu tiên xuất kho các đơn Blindbox đã xác nhận trong khung SLA 24 giờ, bổ sung kịp thời các SKU dưới ngưỡng cảnh báo và theo dõi lịch phiên đấu giá để đóng gói.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                    Sẵn sàng giao: <strong>{kpis.blindbox_ready_to_dispatch} đơn</strong>
                  </span>
                  <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                    Tồn khả dụng: <strong>{kpis.blindbox_units_available} hộp</strong>
                  </span>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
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

            {/* Bespoke 3D Warehouse Dispatch Studio Visual */}
            <div className="relative min-h-[210px] overflow-hidden bg-[#0E111B] lg:min-h-[268px]">
              <Image
                src={OPS_VISUALS.warehouseDispatch}
                alt="Bộ hộp Blindbox carton niêm phong terracotta và máy quét mã vạch kho Hype2Hand"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 480px"
                className="object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#161925] via-[#161925]/55 to-transparent lg:block"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#161925] to-transparent lg:hidden"
              />
              <span
                data-no-translate="true"
                className="absolute right-3.5 bottom-3.5 rounded-full border border-emerald-400/35 bg-black/60 px-3 py-1 font-mono text-[11px] font-semibold tracking-wide text-emerald-200 backdrop-blur-md"
              >
                Eco-Kraft SLA 24h
              </span>
            </div>
          </div>
        </section>

        {/* 5 Fulfillment Editorial Ledger Tiles */}
        <section
          aria-label="Chỉ số vận hành kho và giao vận"
          className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-3 xl:grid-cols-5"
        >
          <KpiStatCard
            label="Đơn sẵn sàng giao"
            value={kpis.blindbox_ready_to_dispatch}
            badgeText="Ưu tiên xuất kho"
            detail="Đã thanh toán / COD"
            tone="rust"
            icon={<Truck />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Tổng đơn 2 kênh"
            value={kpis.blindbox_orders + kpis.marketplace_orders}
            badgeText={`${kpis.blindbox_orders} Blindbox`}
            detail={`${kpis.marketplace_orders} đơn Sàn cũ`}
            tone="sky"
            icon={<PackageCheck />}
            onClick={() => onNavigate("orders")}
          />
          <KpiStatCard
            label="Tổng tồn kho Blindbox"
            value={kpis.blindbox_units_available}
            badgeText={`${kpis.blindbox_sku_count} SKU`}
            detail={`Trên kho ${kpis.blindbox_units_on_hand} · Giữ ${kpis.blindbox_units_reserved}`}
            tone="verified"
            icon={<Boxes />}
            onClick={() => onNavigate("inventory")}
          />
          <KpiStatCard
            label="Cảnh báo SKU sắp hết"
            value={kpis.low_stock_sku_count}
            badgeText={kpis.low_stock_sku_count > 0 ? "Cần nhập thêm" : "An toàn"}
            detail="Ngưỡng cảnh báo ≤ 5 hộp"
            tone={kpis.low_stock_sku_count > 0 ? "warning" : "verified"}
            icon={<AlertTriangle />}
            onClick={() => onNavigate("inventory")}
          />
          <KpiStatCard
            label="Tiến độ xử lý SLA 24h"
            value={`${fulfillmentProgressPct}%`}
            badgeText={`${processedOrdersCount}/${totalOrdersAll} đơn`}
            detail="Đơn đã xác nhận / xuất vận"
            tone="verified"
            icon={<Clock />}
          />
        </section>

        {/* Eco-Packaging & Dieline Spec Visual Card */}
        <section className="rounded-2xl border border-ink/12 bg-surface/88 p-5 shadow-2xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Leaf size={17} aria-hidden="true" className="text-verified" />
              <div>
                <h3 className="font-display text-base font-semibold text-ink">
                  Quy chuẩn đóng gói không rác nhựa H²H · SLA 24h
                </h3>
                <p className="text-xs text-muted">
                  Tài liệu đối chiếu nhanh tại bàn đóng gói trước khi bàn giao vận đơn đối tác
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full border border-verified/30 bg-verified-soft px-2.5 py-0.5 text-[11px] font-semibold text-verified-ink">
                Carton tái chế FSC
              </span>
              <span className="rounded-full border border-ink/12 bg-sand px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                Tem niêm phong QR
              </span>
              <span className="rounded-full border border-ink/12 bg-sand px-2.5 py-0.5 text-[11px] font-semibold text-ink">
                Giấy tổ ong 0% nilon
              </span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="overflow-hidden rounded-xl border border-ink/12 bg-paper/75">
              <SmartPhoto
                src={OPS_VISUALS.packaging3d}
                alt="Mẫu hộp Blindbox carton 3D niêm phong Hype2Hand"
                ratio="aspect-[16/9]"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-ink">
                  Hộp thành phẩm & Tem niêm phong bảo chứng
                </span>
                <span className="font-mono text-muted">32×24×12 cm</span>
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-ink/12 bg-paper/75">
              <SmartPhoto
                src={OPS_VISUALS.packagingDieline}
                alt="Bản vẽ khuôn bế hộp đóng gói tiêu chuẩn Hype2Hand"
                ratio="aspect-[16/9]"
                sizes="(max-width: 768px) 100vw, 50vw"
              />
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-ink">
                  Khuôn bế gấp nắp không dùng băng keo nhựa
                </span>
                <span className="font-mono text-verified-ink">0% Nhựa</span>
              </div>
            </div>
          </div>
        </section>

        {/* Warehouse Gauges + Channel Breakdown */}
        <div className="grid gap-5 xl:grid-cols-2">
          <WarehouseStockGauges
            skuImages={skuImages}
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
            title="Đơn giá & Tồn hàng 10 danh mục Sàn đồ cũ"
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
      {/* Asymmetric Trust & Inspection Atelier Stage */}
      <section className="h2h-obsidian overflow-hidden rounded-2xl border border-ink/15 bg-[#161925] text-paper shadow-lg sm:rounded-3xl">
        <div className="grid lg:grid-cols-[1.35fr_0.9fr]">
          <div className="flex min-w-0 flex-col justify-between p-4 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sky-200">
                  <ClipboardCheck size={13} aria-hidden="true" />
                  RBAC · MODERATOR
                </span>
                <span className="rounded-full border border-paper/15 bg-paper/10 px-2.5 py-0.5 text-[11px] text-paper/90 sm:text-xs">
                  Phạm vi: Kiểm duyệt C2C 12 bước · Giám sát Đấu giá · Tạp chí H²H
                </span>
              </div>

              <h2 className="mt-3 font-display text-xl font-semibold tracking-tight text-white sm:text-[28px]">
                Trung tâm Kiểm duyệt Tin đăng & Chuẩn Chất lượng Sàn
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-paper/75">
                Bảo vệ niềm tin người mua thông qua quy trình kiểm định 12 bước, minh bạch khai báo khuyết điểm và kiểm soát tuân thủ tại 5 phòng đấu giá C2C.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                  Cond TB: <strong>{kpis.marketplace_avg_cond_score.toFixed(2)}/10</strong>
                </span>
                <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                  Đánh giá: <strong>{kpis.marketplace_avg_rating.toFixed(2)} ★</strong> ({kpis.marketplace_review_count})
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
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

          {/* Bespoke 3D Moderation Atelier Visual */}
          <div className="relative min-h-[210px] overflow-hidden bg-[#0E111B] lg:min-h-[268px]">
            <Image
              src={OPS_VISUALS.moderationAtelier}
              alt="Kính lúp quang học UV đồng thau kiểm định vải denim và máy ảnh cổ điển Hype2Hand"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 480px"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#161925] via-[#161925]/55 to-transparent lg:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#161925] to-transparent lg:hidden"
            />
            <span
              data-no-translate="true"
              className="absolute right-3.5 bottom-3.5 rounded-full border border-sky-400/35 bg-black/60 px-3 py-1 font-mono text-[11px] font-semibold tracking-wide text-sky-200 backdrop-blur-md"
            >
              12-Step UV Lab
            </span>
          </div>
        </div>
      </section>

      {/* 6 Trust & Quality Editorial Ledger Tiles */}
      <section
        aria-label="Chỉ số kiểm duyệt và chất lượng"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-3"
      >
        <KpiStatCard
          label="Tin C2C chờ duyệt"
          value={kpis.listings_pending}
          badgeText="Cần thẩm định"
          detail="Ghi nhận kèm AuditEvent"
          tone={kpis.listings_pending > 0 ? "rust" : "verified"}
          icon={<ShieldAlert />}
          onClick={() => onNavigate("moderation")}
        />
        <KpiStatCard
          label="Đã duyệt mở bán"
          value={kpis.listings_approved}
          badgeText={`${kpis.marketplace_items_active} đang hiển thị`}
          detail="Đạt chuẩn kiểm định 12 bước"
          tone="verified"
          icon={<CheckCircle2 />}
          onClick={() => onNavigate("moderation")}
        />
        <KpiStatCard
          label="Từ chối & Yêu cầu sửa"
          value={kpis.listings_rejected + kpis.listings_changes_requested}
          badgeText={`${kpis.listings_rejected} từ chối`}
          detail={`${kpis.listings_changes_requested} chờ người bán bổ sung`}
          tone="warning"
          icon={<XCircle />}
          onClick={() => onNavigate("moderation")}
        />
        <KpiStatCard
          label="Điểm Cond trung bình sàn"
          value={`${kpis.marketplace_avg_cond_score.toFixed(2)}/10`}
          badgeText="Chuẩn kiểm định"
          detail="Tính trên toàn bộ sản phẩm mở bán"
          tone="sky"
          icon={<Award />}
        />
        <KpiStatCard
          label="Đánh giá người mua"
          value={`${kpis.marketplace_avg_rating.toFixed(2)} ★`}
          badgeText={`${kpis.marketplace_review_count} đánh giá`}
          detail="Phản hồi thực tế sau giao nhận"
          tone="verified"
          icon={<Star />}
        />
        <KpiStatCard
          label="Tương tác Tạp chí H²H"
          value={`${kpis.journal_posts} bài viết`}
          badgeText={`${kpis.journal_likes} thích · ${kpis.journal_comments} thảo luận`}
          detail={`${kpis.journal_views} lượt xem · ${kpis.journal_subscribers} theo dõi`}
          tone="default"
          icon={<BookOpen />}
          onClick={() => onNavigate("auctions")}
        />
      </section>

      {/* Visual C2C Pending Queue Spotlight */}
      {pendingListings.length > 0 && (
        <section className="rounded-2xl border border-ink/12 bg-surface/88 p-5 shadow-2xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-ink">
                Hồ sơ C2C chờ thẩm định ưu tiên ({pendingListings.length} tin)
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Ảnh thực tế và phân hạng Cond khai báo cần kiểm tra trước khi mở bán
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("moderation")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rust hover:underline underline-offset-4"
            >
              <span>Mở bàn kiểm duyệt</span>
              <ArrowRight size={13} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {pendingListings.slice(0, 3).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate("moderation")}
                className="h2h-card group overflow-hidden rounded-2xl border border-ink/12 bg-paper/80 text-left hover:border-rust/45"
              >
                <div className="relative overflow-hidden">
                  <SmartPhoto
                    src={safeImage(item.image_url)}
                    alt={item.title}
                    ratio="aspect-[4/3]"
                    sizes="(max-width: 768px) 100vw, 33vw"
                    zoomOnHover
                  />
                  <span className="absolute top-2.5 left-2.5 rounded-lg border border-paper/25 bg-ink/82 px-2 py-0.5 font-mono text-[11px] font-semibold text-paper backdrop-blur-md">
                    {item.condition_grade}
                  </span>
                </div>
                <div className="p-3.5">
                  <p className="truncate font-display text-sm font-semibold text-ink">
                    {item.title}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-muted">{item.seller_name}</span>
                    {item.asking_price_minor !== null && (
                      <span className="shrink-0 font-mono font-bold text-rust tabular-nums">
                        {formatMoney(item.asking_price_minor)}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Quality & Category Charts */}
      <div className="grid gap-5 xl:grid-cols-2">
        <ConditionQualityChart data={charts.condition_distribution} />
        <CategoryDistributionChart data={charts.inventory_by_category} />
      </div>

      {/* Editorial Journal Highlights for Moderators */}
      {journalSummary.length > 0 && (
        <section className="rounded-2xl border border-ink/12 bg-surface/88 p-5 shadow-2xs backdrop-blur-md">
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

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {journalSummary.slice(0, 3).map((post) => (
              <article
                key={post.id}
                className="overflow-hidden rounded-2xl border border-ink/10 bg-paper/75"
              >
                <SmartPhoto
                  src={safeImage(post.image_url)}
                  alt={post.title}
                  ratio="aspect-[16/10]"
                  sizes="(max-width: 768px) 100vw, 33vw"
                />
                <div className="p-3.5">
                  <p className="line-clamp-2 font-display text-sm font-semibold text-ink">
                    {post.title}
                  </p>
                  <div className="mt-2 flex items-center justify-between font-mono text-xs text-muted tabular-nums">
                    <span>{formatShortDateTime(post.published_at, locale)}</span>
                    <span className="inline-flex items-center gap-2.5">
                      <span className="inline-flex items-center gap-1 text-rust">
                        <Heart size={12} aria-hidden="true" />
                        {post.like_count}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MessageSquare size={12} aria-hidden="true" />
                        {post.comment_count}
                      </span>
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
