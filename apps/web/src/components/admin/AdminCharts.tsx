"use client";

import { useId, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Clock, PackageX } from "lucide-react";
import { resolveCategoryImage, resolveSkuThumb } from "@/components/admin/adminVisuals";
import { SmartPhoto } from "@/components/BrandMark";
import { formatMoney, safeImage } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

/* ========================================================================== */
/* Editorial Ledger KPI Tile & Accessible Status Pill                         */
/* ========================================================================== */

export type KpiTone = "default" | "rust" | "verified" | "warning" | "danger" | "sky";

interface KpiStatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  badgeText?: string;
  tone?: KpiTone;
  icon: ReactNode;
  onClick?: () => void;
}

export function KpiStatCard({
  label,
  value,
  detail,
  badgeText,
  tone = "default",
  icon,
  onClick,
}: KpiStatCardProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const topRuleStyles: Record<KpiTone, string> = {
    default: "bg-ink/20",
    rust: "bg-rust",
    verified: "bg-verified",
    warning: isDark ? "bg-amber-400" : "bg-amber-600",
    danger: "bg-danger",
    sky: isDark ? "bg-sky-400" : "bg-sky-600",
  };

  const inlineIconStyles: Record<KpiTone, string> = {
    default: "text-muted",
    rust: "text-rust",
    verified: "text-verified",
    warning: isDark ? "text-amber-300" : "text-amber-700",
    danger: "text-danger",
    sky: isDark ? "text-sky-300" : "text-sky-700",
  };

  const badgeStyles: Record<KpiTone, string> = {
    default: "bg-sand text-muted",
    rust: "bg-rust/12 text-rust",
    verified: "bg-verified-soft text-verified-ink",
    warning: isDark
      ? "bg-amber-500/20 text-amber-200"
      : "bg-amber-100 text-amber-900",
    danger: "bg-danger-soft text-danger",
    sky: isDark ? "bg-sky-500/20 text-sky-200" : "bg-sky-100 text-sky-900",
  };

  const content = (
    <>
      <div
        aria-hidden="true"
        className={`h-[2px] w-full ${topRuleStyles[tone]}`}
      />
      <div className="p-3.5 sm:p-5">
        <div className="flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className={`shrink-0 [&>svg]:size-3.5 ${inlineIconStyles[tone]}`}
          >
            {icon}
          </span>
          <p className="truncate font-mono text-[10px] font-semibold tracking-[0.06em] text-muted uppercase sm:text-[11px] sm:tracking-[0.07em]">
            {label}
          </p>
        </div>

        <p className="mt-2 truncate font-display text-xl font-bold tracking-tight text-ink tabular-nums sm:mt-2.5 sm:text-[28px]">
          {value}
        </p>

        {(detail || badgeText) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1 border-t border-ink/10 pt-2 sm:mt-3 sm:gap-1.5 sm:pt-2.5">
            {badgeText && (
              <span
                className={`inline-flex max-w-full items-center truncate rounded-md px-1.5 py-0.5 text-[10px] font-semibold sm:px-2 sm:text-[11px] ${badgeStyles[tone]}`}
              >
                {badgeText}
              </span>
            )}
            {detail && (
              <span className="truncate text-[11px] text-muted sm:text-xs">{detail}</span>
            )}
          </div>
        )}
      </div>
    </>
  );

  const baseCls =
    "min-w-0 overflow-hidden rounded-2xl border border-ink/12 bg-surface/88 text-left shadow-2xs backdrop-blur-md transition-all";

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`h2h-card ${baseCls} w-full cursor-pointer hover:border-rust/45`}
      >
        {content}
      </button>
    );
  }

  return <div className={baseCls}>{content}</div>;
}

export function StatusPill({
  status,
  label,
}: {
  status: string;
  label?: string;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const normalized = status.toLowerCase();

  let tone = "border-ink/15 bg-sand text-ink";
  let dot = "bg-muted";

  if (
    [
      "approved",
      "active",
      "paid",
      "completed",
      "delivered",
      "healthy",
      "live",
      "open",
      "settled",
      "sold",
      "bidding",
    ].includes(normalized)
  ) {
    tone = "border-verified/30 bg-verified-soft text-verified-ink";
    dot = "bg-verified";
  } else if (
    [
      "pending_review",
      "pending",
      "awaiting_payment",
      "processing",
      "confirmed",
      "ready_to_ship",
      "shipped",
      "scheduled",
      "queued",
      "awaiting_product_deposit",
      "low",
      "due_on_delivery",
      "changes_requested",
    ].includes(normalized)
  ) {
    tone = isDark
      ? "border-amber-400/35 bg-amber-500/18 text-amber-200"
      : "border-amber-400/50 bg-amber-100 text-amber-900";
    dot = isDark ? "bg-amber-300" : "bg-amber-600";
  } else if (
    ["rejected", "cancelled", "failed", "critical", "out_of_stock", "ended_no_bids"].includes(
      normalized
    )
  ) {
    tone = "border-danger/30 bg-danger-soft text-danger";
    dot = "bg-danger";
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tone}`}
    >
      <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
      <span>{label ?? status}</span>
    </span>
  );
}

/* ========================================================================== */
/* 1. Channel GMV & Order Share SVG Donut Chart                               */
/* ========================================================================== */

export interface ChannelMetricPoint {
  channel: string;
  orders: number;
  gmv_minor: number;
}

const CHANNEL_LABELS: Record<string, string> = {
  blindbox_b2c: "Blindbox B2C",
  blindbox: "Blindbox B2C",
  marketplace_c2c: "Sàn đồ cũ C2C",
  marketplace: "Sàn đồ cũ C2C",
  recommerce: "Sàn đồ cũ C2C",
  auctions_c2c: "Đấu giá C2C",
  auctions: "Đấu giá C2C",
  auction: "Đấu giá C2C",
};

function formatChannelName(raw: string): string {
  return CHANNEL_LABELS[raw.toLowerCase()] ?? raw;
}

function formatCompactVnd(minor: number): string {
  if (minor >= 1_000_000_000) return `${(minor / 1_000_000_000).toFixed(2)}B₫`;
  if (minor >= 1_000_000) return `${(minor / 1_000_000).toFixed(1)}M₫`;
  if (minor >= 1_000) return `${Math.round(minor / 1_000)}k₫`;
  return `${minor}₫`;
}

export function ChannelGmvChart({
  data,
  title = "Cơ cấu GMV & Đơn hàng theo 3 kênh",
  subtitle = "So sánh tỷ trọng doanh thu giữa Blindbox B2C, Sàn đồ cũ C2C và Đấu giá C2C",
}: {
  data: ChannelMetricPoint[];
  title?: string;
  subtitle?: string;
}) {
  const { theme } = useTheme();
  const { t } = useLocale();
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const isDark = theme === "dark";
  const palette = isDark
    ? ["#8B5CF6", "#34D399", "#38BDF8", "#FBBF24"]
    : ["#BF4520", "#1B7F5C", "#2563EB", "#D97706"];

  const totalGmv = data.reduce((sum, item) => sum + Math.max(0, item.gmv_minor), 0);
  const totalOrders = data.reduce((sum, item) => sum + Math.max(0, item.orders), 0);

  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const computedSegments = data.reduce<
    Array<
      ChannelMetricPoint & {
        color: string;
        share: number;
        dashLength: number;
        dashOffset: number;
      }
    >
  >((acc, item, idx) => {
    const prevOffset =
      acc.length > 0
        ? acc[acc.length - 1].dashOffset - acc[acc.length - 1].dashLength
        : 0;
    const share =
      totalGmv > 0
        ? Math.max(0, item.gmv_minor) / totalGmv
        : totalOrders > 0
          ? Math.max(0, item.orders) / totalOrders
          : 0;
    const dashLength = share * circumference;
    acc.push({
      ...item,
      color: palette[idx % palette.length],
      share,
      dashLength,
      dashOffset: prevOffset,
    });
    return acc;
  }, []);

  const focused = activeIdx !== null ? computedSegments[activeIdx] : null;

  return (
    <section className="min-w-0 rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <span className="rounded-full border border-ink/12 bg-sand px-2.5 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
          {totalOrders} đơn
        </span>
      </div>

      <div className="mt-5 grid items-center gap-5 sm:grid-cols-[190px_1fr] sm:gap-6">
        {/* Accessible SVG Donut Ring */}
        <div className="relative mx-auto flex size-[160px] items-center justify-center sm:size-[184px]">
          <svg
            viewBox="0 0 180 180"
            className="size-full -rotate-90 overflow-visible"
            role="img"
            aria-label={t(
              "Biểu đồ tròn phân bổ GMV theo kênh",
              "Donut chart of GMV distribution by channel"
            )}
          >
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={isDark ? "rgba(148,163,184,0.16)" : "rgba(45,49,66,0.1)"}
              strokeWidth="18"
            />
            {computedSegments.map((seg, idx) => {
              if (seg.dashLength <= 0.1) return null;
              const isHighlighted = activeIdx === idx;
              return (
                <circle
                  key={seg.channel}
                  cx="90"
                  cy="90"
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={isHighlighted ? 22 : 18}
                  strokeLinecap="butt"
                  strokeDasharray={`${Math.max(seg.dashLength - 2, 1)} ${circumference}`}
                  strokeDashoffset={seg.dashOffset}
                  className="cursor-pointer transition-all duration-200"
                  opacity={activeIdx !== null && !isHighlighted ? 0.45 : 1}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onMouseLeave={() => setActiveIdx(null)}
                />
              );
            })}
          </svg>

          {/* Center Readout (HTML so BilingualRuntime translates seamlessly) */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[11px] font-medium text-muted">
              {focused ? formatChannelName(focused.channel) : "Tổng GMV"}
            </span>
            <span className="mt-0.5 font-mono text-lg font-bold text-ink tabular-nums">
              {formatCompactVnd(focused ? focused.gmv_minor : totalGmv)}
            </span>
            <span className="font-mono text-[11px] font-semibold text-rust tabular-nums">
              {focused
                ? `${Math.round(focused.share * 100)}%`
                : `${totalOrders} đơn`}
            </span>
          </div>
        </div>

        {/* Channel Breakdown Rows */}
        <div className="space-y-3">
          {computedSegments.map((seg, idx) => {
            const pct = Math.round(seg.share * 100);
            const active = activeIdx === idx;
            return (
              <div
                key={seg.channel}
                tabIndex={0}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                onFocus={() => setActiveIdx(idx)}
                onBlur={() => setActiveIdx(null)}
                className={`rounded-xl border p-3 transition-colors ${
                  active
                    ? "border-rust/45 bg-sand/85"
                    : "border-ink/10 bg-paper/65"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-sm font-semibold text-ink">
                      {formatChannelName(seg.channel)}
                    </span>
                  </div>
                  <span className="font-mono text-sm font-bold text-ink tabular-nums">
                    {formatMoney(seg.gmv_minor)}
                  </span>
                </div>

                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(pct, seg.orders > 0 ? 4 : 0)}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-xs text-muted">
                  <span className="font-mono tabular-nums">{seg.orders} đơn hàng</span>
                  <span className="font-mono font-semibold text-ink tabular-nums">
                    {pct}% tỷ trọng
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ========================================================================== */
/* 2. 10-Category Editorial Value & Catalog Bar Chart (Photo Thumbnails)      */
/* ========================================================================== */

export interface CategoryMetricPoint {
  category_slug?: string;
  category: string;
  items: number;
  stock_units?: number;
  avg_price_minor: number;
}

export function CategoryDistributionChart({
  data,
  title = "Đơn giá Trung bình 10 Danh mục Sàn đồ cũ",
  subtitle = "Xếp hạng theo đơn giá trung bình kèm ảnh danh mục và số lượng sản phẩm mở bán",
}: {
  data: CategoryMetricPoint[];
  title?: string;
  subtitle?: string;
}) {
  const { theme } = useTheme();
  const { t } = useLocale();
  const gradId = useId().replace(/:/g, "");
  const isDark = theme === "dark";

  // Sort strictly descending by avg_price_minor so bar lengths display true value differentiation
  const sorted = [...data].sort(
    (a, b) => b.avg_price_minor - a.avg_price_minor || b.items - a.items
  );
  const maxAvgPrice = Math.max(1, ...sorted.map((d) => d.avg_price_minor));
  const totalItems = sorted.reduce((sum, d) => sum + d.items, 0);

  return (
    <section className="min-w-0 rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <span className="rounded-full border border-ink/12 bg-sand px-2.5 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
          {totalItems} sản phẩm
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {sorted.map((row, idx) => {
          const priceRatio = row.avg_price_minor / maxAvgPrice;
          const barWidth = Math.max(24, Math.round(priceRatio * 400));
          const barOpacity = Math.max(0.58, 1 - idx * 0.04);

          return (
            <div key={row.category} className="flex min-w-0 items-center gap-3">
              {/* Real Category Editorial Thumbnail */}
              <div className="size-9 shrink-0 overflow-hidden rounded-lg border border-ink/12 bg-sand">
                <SmartPhoto
                  src={resolveCategoryImage(row.category_slug)}
                  alt={row.category}
                  ratio="aspect-square"
                  sizes="36px"
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="truncate font-semibold text-ink">
                    {row.category}
                  </span>
                  <span className="flex shrink-0 items-center gap-2 font-mono tabular-nums">
                    <span className="text-[11px] text-muted">
                      {row.items} SP
                    </span>
                    <strong className="min-w-16 text-right font-bold text-ink">
                      {formatMoney(row.avg_price_minor)}
                    </strong>
                  </span>
                </div>

                <svg
                  viewBox="0 0 400 8"
                  preserveAspectRatio="none"
                  className="block h-2 w-full overflow-hidden rounded-full"
                  role="img"
                  aria-label={`${row.category}: ${formatMoney(row.avg_price_minor)} · ${row.items} ${t("sản phẩm", "items")}`}
                >
                  <defs>
                    <linearGradient
                      id={`cat-bar-${gradId}-${idx}`}
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="0%"
                    >
                      <stop
                        offset="0%"
                        stopColor={isDark ? "#8B5CF6" : "#BF4520"}
                      />
                      <stop
                        offset="100%"
                        stopColor={isDark ? "#38BDF8" : "#2D3142"}
                      />
                    </linearGradient>
                  </defs>
                  <rect
                    x="0"
                    y="0"
                    width="400"
                    height="8"
                    rx="4"
                    fill={isDark ? "rgba(148,163,184,0.16)" : "rgba(45,49,66,0.09)"}
                  />
                  <rect
                    x="0"
                    y="0"
                    width={barWidth}
                    height="8"
                    rx="4"
                    fill={`url(#cat-bar-${gradId}-${idx})`}
                    fillOpacity={barOpacity}
                  />
                </svg>
              </div>
            </div>
          );
        })}
        {sorted.length === 0 && (
          <p className="py-6 text-center text-sm text-muted">
            Chưa có dữ liệu phân bổ danh mục.
          </p>
        )}
      </div>
    </section>
  );
}

/* ========================================================================== */
/* 3. Condition Grade Quality Bar & Ring Summary Chart                        */
/* ========================================================================== */

export interface ConditionMetricPoint {
  grade: string;
  count: number;
}

function classifyConditionGrade(raw: string): {
  tier: string;
  label: string;
  toneKey: "s" | "a" | "b" | "upcycled";
} {
  const low = raw.toLowerCase();
  if (low.includes("9.5") || low.includes("like_new") || low.includes("s")) {
    return { tier: "Hạng S", label: "Cond 9.5/10 · Như mới", toneKey: "s" };
  }
  if (low.includes("upcycl") || low.includes("tái chế")) {
    return { tier: "Tái chế", label: "Upcycled · Chế tác lại", toneKey: "upcycled" };
  }
  if (low.includes("9") || low.includes("good")) {
    return { tier: "Hạng A", label: "Cond 9/10 · Rất tốt", toneKey: "a" };
  }
  return { tier: "Hạng B", label: "Cond 8–8.5/10 · Chuẩn đẹp", toneKey: "b" };
}

export function ConditionQualityChart({
  data,
  title = "Phân hạng Chất lượng Kiểm định (Cond)",
  subtitle = "Tỷ trọng sản phẩm đạt chuẩn Hạng S, Hạng A, Hạng B và Tái chế sáng tạo",
}: {
  data: ConditionMetricPoint[];
  title?: string;
  subtitle?: string;
}) {
  const { theme } = useTheme();
  const { t } = useLocale();
  const isDark = theme === "dark";

  const total = data.reduce((sum, item) => sum + Math.max(0, item.count), 0);

  const colorMap: Record<"s" | "a" | "b" | "upcycled", string> = isDark
    ? {
        s: "#34D399",
        a: "#38BDF8",
        b: "#FBBF24",
        upcycled: "#A78BFA",
      }
    : {
        s: "#1B7F5C",
        a: "#2563EB",
        b: "#D97706",
        upcycled: "#BF4520",
      };

  const enriched = data.map((item) => {
    const info = classifyConditionGrade(item.grade);
    const share = total > 0 ? item.count / total : 0;
    return {
      ...item,
      ...info,
      share,
      pct: Math.round(share * 100),
      color: colorMap[info.toneKey],
    };
  });

  const premiumShare = enriched
    .filter((e) => e.toneKey === "s" || e.toneKey === "a")
    .reduce((sum, e) => sum + e.pct, 0);

  return (
    <section className="min-w-0 rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <span className="rounded-full border border-verified/30 bg-verified-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-verified-ink tabular-nums">
          {premiumShare}% Hạng S & A
        </span>
      </div>

      {/* Stacked SVG Quality Strip */}
      <div className="mt-4">
        <svg
          viewBox="0 0 400 18"
          preserveAspectRatio="none"
          className="block h-4 w-full overflow-hidden rounded-full"
          role="img"
          aria-label={t(
            "Thanh tỷ trọng phân hạng chất lượng sản phẩm",
            "Stacked quality grade distribution bar"
          )}
        >
          <rect
            x="0"
            y="0"
            width="400"
            height="18"
            rx="9"
            fill={isDark ? "rgba(148,163,184,0.16)" : "rgba(45,49,66,0.09)"}
          />
          {enriched.reduce<{ x: number; nodes: ReactNode[] }>(
            (acc, seg) => {
              const w = Math.max(seg.share * 400, seg.count > 0 ? 6 : 0);
              acc.nodes.push(
                <rect
                  key={seg.grade}
                  x={acc.x}
                  y="0"
                  width={w}
                  height="18"
                  fill={seg.color}
                />
              );
              acc.x += w;
              return acc;
            },
            { x: 0, nodes: [] }
          ).nodes}
        </svg>
      </div>

      {/* Grade Breakdown Cards */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {enriched.map((item) => (
          <div
            key={item.grade}
            className="flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-paper/65 px-3.5 py-2.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                  aria-hidden="true"
                />
                <span className="text-xs font-bold text-ink">{item.tier}</span>
                <span className="rounded bg-sand px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted tabular-nums">
                  {item.pct}%
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs text-muted">{item.label}</p>
            </div>
            <span className="font-mono text-lg font-bold text-ink tabular-nums">
              {item.count}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ========================================================================== */
/* 4. Warehouse SKU Stock Gauges (With Real SKU Thumbnails)                   */
/* ========================================================================== */

export interface SkuGaugeItem {
  sku_id: string;
  sku_code?: string;
  title: string;
  variant?: string | null;
  stock: number;
  on_hand?: number;
  reserved?: number;
  status: string;
  image_url?: string | null;
}

export function WarehouseStockGauges({
  items,
  skuImages,
  lowThreshold = 5,
  title = "Mức tồn kho SKU Blindbox theo ngưỡng cảnh báo",
  subtitle = "Đánh dấu ngưỡng bổ sung hàng (≤ 5 hộp) để đảm bảo SLA giao vận 24 giờ",
}: {
  items: SkuGaugeItem[];
  skuImages?: Record<string, string>;
  lowThreshold?: number;
  title?: string;
  subtitle?: string;
}) {
  const { theme } = useTheme();
  const { t } = useLocale();
  const isDark = theme === "dark";

  const maxStock = Math.max(20, ...items.map((i) => i.stock));
  const lowCount = items.filter((i) => i.stock <= lowThreshold).length;

  return (
    <section className="min-w-0 rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
          <p className="mt-0.5 text-xs text-muted">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${
              lowCount > 0
                ? isDark
                  ? "border-amber-400/35 bg-amber-500/20 text-amber-200"
                  : "border-amber-400/60 bg-amber-100 text-amber-900"
                : "border-verified/30 bg-verified-soft text-verified-ink"
            }`}
          >
            {lowCount > 0 ? (
              <AlertTriangle size={12} aria-hidden="true" />
            ) : (
              <CheckCircle2 size={12} aria-hidden="true" />
            )}
            <span>{lowCount > 0 ? `${lowCount} SKU cần nhập` : "Kho ổn định"}</span>
          </span>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {items.map((item) => {
          const level: "critical" | "low" | "healthy" =
            item.stock <= 2
              ? "critical"
              : item.stock <= lowThreshold
                ? "low"
                : "healthy";

          const fillColor =
            level === "critical"
              ? isDark
                ? "#FB7185"
                : "#B91C1C"
              : level === "low"
                ? isDark
                  ? "#FBBF24"
                  : "#D97706"
                : isDark
                  ? "#34D399"
                  : "#1B7F5C";

          const badgeLabel =
            level === "critical"
              ? "Khẩn cấp"
              : level === "low"
                ? "Sắp hết"
                : "Ổn định";

          const pct = Math.min(100, Math.round((item.stock / maxStock) * 100));
          const thresholdX = Math.round((lowThreshold / maxStock) * 300);
          const thumbSrc = safeImage(
            item.image_url ??
              skuImages?.[item.sku_id] ??
              resolveSkuThumb(item.sku_code)
          );

          return (
            <div
              key={item.sku_id}
              className="min-w-0 overflow-hidden rounded-xl border border-ink/10 bg-paper/70 p-3.5"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <div className="size-10 shrink-0 overflow-hidden rounded-lg border border-ink/12 bg-sand">
                  <SmartPhoto
                    src={thumbSrc}
                    alt={item.title}
                    ratio="aspect-square"
                    sizes="40px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 items-start justify-between gap-1.5">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.title}
                    </p>
                    <StatusPill status={level} label={badgeLabel} />
                  </div>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-muted">
                    {item.sku_code || item.variant || item.sku_id.slice(0, 8)}
                    {item.variant && item.sku_code ? ` · ${item.variant}` : ""}
                  </p>
                </div>
              </div>

              <div className="mt-3 flex min-w-0 items-center gap-2.5">
                <div className="min-w-0 flex-1">
                  <svg
                    viewBox="0 0 300 14"
                    preserveAspectRatio="none"
                    className="block h-3 w-full"
                    role="img"
                    aria-label={`${item.title}: ${item.stock} ${t("khả dụng", "available")}`}
                  >
                    <rect
                      x="0"
                      y="2"
                      width="300"
                      height="10"
                      rx="5"
                      fill={isDark ? "rgba(148,163,184,0.18)" : "rgba(45,49,66,0.1)"}
                    />
                    <rect
                      x="0"
                      y="2"
                      width={Math.max(Math.round((pct / 100) * 300), item.stock > 0 ? 8 : 0)}
                      height="10"
                      rx="5"
                      fill={fillColor}
                    />
                    {/* Low-stock benchmark marker */}
                    <line
                      x1={thresholdX}
                      y1="0"
                      x2={thresholdX}
                      y2="14"
                      stroke={isDark ? "#E2E8F0" : "#2D3142"}
                      strokeWidth="2"
                      strokeDasharray="2 2"
                    />
                  </svg>
                </div>

                <span className="min-w-8 shrink-0 text-right font-mono text-base font-bold text-ink tabular-nums">
                  {item.stock}
                </span>
              </div>

              {(item.on_hand !== undefined || item.reserved !== undefined) && (
                <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] text-muted tabular-nums">
                  <span>Trên kho: {item.on_hand ?? item.stock}</span>
                  <span>Đang giữ: {item.reserved ?? 0}</span>
                </div>
              )}
            </div>
          );
        })}
        {items.length === 0 && (
          <div className="col-span-full flex items-center justify-center gap-2 py-6 text-sm text-muted">
            <PackageX size={16} aria-hidden="true" />
            <span>Chưa có dữ liệu SKU Blindbox.</span>
          </div>
        )}
      </div>
    </section>
  );
}

/* ========================================================================== */
/* 5. Order Status Breakdown Compact Strip                                    */
/* ========================================================================== */

export function OrderStatusMiniBar({
  data,
  labels,
  title = "Trạng thái xử lý đơn hàng toàn hệ thống",
}: {
  data: Array<{ status: string; count: number }>;
  labels: Record<string, string>;
  title?: string;
}) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const total = data.reduce((sum, item) => sum + item.count, 0);

  const palette = isDark
    ? ["#34D399", "#38BDF8", "#8B5CF6", "#FBBF24", "#FB7185", "#94A3B8"]
    : ["#1B7F5C", "#2563EB", "#BF4520", "#D97706", "#B91C1C", "#64748B"];

  return (
    <section className="min-w-0 rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Clock size={16} aria-hidden="true" className="text-rust" />
          <h3 className="font-display text-base font-semibold text-ink">{title}</h3>
        </div>
        <span className="font-mono text-xs font-semibold text-muted tabular-nums">
          Tổng {total} đơn
        </span>
      </div>

      <div className="mt-3.5 flex h-3 w-full overflow-hidden rounded-full bg-ink/10">
        {data.map((item, idx) => {
          const pct = total > 0 ? (item.count / total) * 100 : 0;
          if (pct <= 0) return null;
          return (
            <div
              key={item.status}
              style={{
                width: `${pct}%`,
                backgroundColor: palette[idx % palette.length],
              }}
              title={`${labels[item.status] ?? item.status}: ${item.count}`}
            />
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {data.map((item, idx) => (
          <span
            key={item.status}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ink/10 bg-paper/75 px-2.5 py-1 text-xs"
          >
            <span
              className="size-2 rounded-full"
              style={{ backgroundColor: palette[idx % palette.length] }}
              aria-hidden="true"
            />
            <span className="font-medium text-ink">
              {labels[item.status] ?? item.status}
            </span>
            <span className="font-mono font-bold text-ink tabular-nums">
              {item.count}
            </span>
          </span>
        ))}
      </div>
    </section>
  );
}
