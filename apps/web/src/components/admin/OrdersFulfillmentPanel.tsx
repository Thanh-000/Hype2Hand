"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Package,
  RefreshCcw,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { StatusPill } from "@/components/admin/AdminCharts";
import {
  CARRIER_OPTIONS,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatShortDateTime,
  generateTrackingCode,
} from "@/components/admin/adminLabels";
import { OPS_VISUALS, resolveSkuThumb } from "@/components/admin/adminVisuals";
import { SmartPhoto } from "@/components/BrandMark";
import { GlassSelect, type GlassSelectOption } from "@/components/ui/GlassSelect";
import { formatMoney, safeImage } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import type {
  AdminMarketplaceOrderItem,
  AdminShopOrderItem,
} from "@/lib/types";

interface OrdersFulfillmentPanelProps {
  blindboxOrders: AdminShopOrderItem[];
  blindboxTotal: number;
  skuImages?: Record<string, string>;
  marketplaceOrders: AdminMarketplaceOrderItem[];
  marketplaceTotal: number;
  marketplacePage: number;
  marketplacePageSize: number;
  marketplaceStatus: string;
  marketplaceSearch: string;
  busy: boolean;
  onChangeMarketplaceStatus: (status: string) => void;
  onChangeMarketplaceSearch: (q: string) => void;
  onChangeMarketplacePage: (page: number) => void;
  onDispatchShipment: (payload: {
    orderId: string;
    carrierCode: string;
    trackingNumber: string;
  }) => Promise<boolean>;
  onReleaseExpiredReservations: () => Promise<void>;
}

const MARKETPLACE_STATUS_OPTIONS: GlassSelectOption<string>[] = [
  { value: "all", label: "Tất cả trạng thái" },
  { value: "paid", label: "Đã thanh toán" },
  { value: "confirmed", label: "Đã xác nhận" },
  { value: "processing", label: "Đang xử lý" },
  { value: "ready_to_ship", label: "Sẵn sàng giao" },
  { value: "shipped", label: "Đang giao" },
  { value: "delivered", label: "Đã giao" },
  { value: "completed", label: "Hoàn tất" },
  { value: "cancelled", label: "Đã hủy" },
];

export function OrdersFulfillmentPanel({
  blindboxOrders,
  blindboxTotal,
  skuImages,
  marketplaceOrders,
  marketplaceTotal,
  marketplacePage,
  marketplacePageSize,
  marketplaceStatus,
  marketplaceSearch,
  busy,
  onChangeMarketplaceStatus,
  onChangeMarketplaceSearch,
  onChangeMarketplacePage,
  onDispatchShipment,
  onReleaseExpiredReservations,
}: OrdersFulfillmentPanelProps) {
  const { locale } = useLocale();
  const [channelTab, setChannelTab] = useState<"blindbox" | "marketplace">("blindbox");

  // Blindbox filters
  const [bbStatus, setBbStatus] = useState<string>("all");
  const [bbSearch, setBbSearch] = useState("");

  // Shipment Dispatch Workbench state
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [carrier, setCarrier] = useState("GHN");
  const [trackingNumber, setTrackingNumber] = useState("");

  const dispatchableOrders = useMemo(
    () =>
      blindboxOrders.filter((order) =>
        ["paid", "processing", "confirmed"].includes(order.status)
      ),
    [blindboxOrders]
  );

  const filteredBlindboxOrders = useMemo(() => {
    const q = bbSearch.trim().toLowerCase();
    return blindboxOrders.filter((order) => {
      if (bbStatus !== "all" && order.status !== bbStatus) return false;
      if (!q) return true;
      return (
        order.order_number.toLowerCase().includes(q) ||
        order.buyer_name.toLowerCase().includes(q) ||
        (order.buyer_email ?? "").toLowerCase().includes(q) ||
        order.items.some(
          (item) =>
            item.title.toLowerCase().includes(q) ||
            item.sku_code.toLowerCase().includes(q)
        )
      );
    });
  }, [blindboxOrders, bbStatus, bbSearch]);

  const orderSelectOptions: GlassSelectOption<string>[] = useMemo(() => {
    const base: GlassSelectOption<string>[] = [
      {
        value: "",
        label:
          dispatchableOrders.length > 0
            ? `Chọn đơn sẵn sàng (${dispatchableOrders.length})`
            : "Không còn đơn chờ tạo vận đơn",
      },
    ];
    for (const order of dispatchableOrders) {
      base.push({
        value: order.id,
        label: `${order.order_number} · ${order.buyer_name}`,
        hint: formatMoney(order.total_minor),
      });
    }
    return base;
  }, [dispatchableOrders]);

  const carrierOptions: GlassSelectOption<string>[] = CARRIER_OPTIONS.map((c) => ({
    value: c.value,
    label: c.label,
    hint: c.hint,
  }));

  const handleDispatchSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedOrderId || !trackingNumber.trim()) return;
    const ok = await onDispatchShipment({
      orderId: selectedOrderId,
      carrierCode: carrier,
      trackingNumber: trackingNumber.trim(),
    });
    if (ok) {
      setSelectedOrderId("");
      setTrackingNumber("");
    }
  };

  const totalMarketplacePages = Math.max(
    1,
    Math.ceil(marketplaceTotal / marketplacePageSize)
  );
  const startIdx =
    marketplaceTotal === 0 ? 0 : (marketplacePage - 1) * marketplacePageSize + 1;
  const endIdx = Math.min(marketplaceTotal, marketplacePage * marketplacePageSize);

  return (
    <div className="space-y-5">
      {/* Channel Sub-Tabs + Maintenance Action */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-ink/12 bg-surface/88 p-3 shadow-2xs backdrop-blur-md sm:gap-3 sm:p-3.5">
        <div
          role="tablist"
          aria-label="Kênh đơn hàng"
          className="inline-flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={channelTab === "blindbox"}
            onClick={() => setChannelTab("blindbox")}
            className={`h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold sm:gap-2 sm:px-4 sm:text-sm ${
              channelTab === "blindbox"
                ? "bg-ink text-paper shadow-xs"
                : "border border-ink/12 bg-paper/75 text-ink hover:bg-sand"
            }`}
          >
            <Package size={14} aria-hidden="true" />
            <span>Blindbox B2C</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums sm:px-2 sm:text-xs ${
                channelTab === "blindbox"
                  ? "bg-paper/20 text-paper"
                  : "bg-sand text-ink"
              }`}
            >
              {blindboxTotal}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={channelTab === "marketplace"}
            onClick={() => setChannelTab("marketplace")}
            className={`h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold sm:gap-2 sm:px-4 sm:text-sm ${
              channelTab === "marketplace"
                ? "bg-ink text-paper shadow-xs"
                : "border border-ink/12 bg-paper/75 text-ink hover:bg-sand"
            }`}
          >
            <ShoppingBag size={14} aria-hidden="true" />
            <span>Sàn đồ cũ C2C</span>
            <span
              className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums sm:px-2 sm:text-xs ${
                channelTab === "marketplace"
                  ? "bg-paper/20 text-paper"
                  : "bg-sand text-ink"
              }`}
            >
              {marketplaceTotal}
            </span>
          </button>
        </div>

        <button
          type="button"
          disabled={busy}
          onClick={() => {
            void onReleaseExpiredReservations();
          }}
          className="h2h-btn inline-flex min-h-10 items-center gap-2 rounded-xl border border-rust/30 bg-rust/10 px-3.5 text-xs font-semibold text-rust hover:bg-rust/18 disabled:opacity-50"
        >
          <RefreshCcw size={14} aria-hidden="true" />
          <span>Giải phóng giữ chỗ quá hạn</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: BLINDBOX B2C ORDERS + SHIPMENT DISPATCH WORKBENCH            */}
      {/* =================================================================== */}
      {channelTab === "blindbox" && (
        <div className="space-y-5">
          {/* Dispatch Atelier Visual Strip + Shipment Dispatch Workbench (z-20) */}
          <section className="relative z-20 rounded-2xl border border-ink/12 bg-surface/88 shadow-2xs backdrop-blur-md">
            {/* Compact Architectural Visual Header */}
            <div className="h2h-obsidian grid overflow-hidden rounded-t-2xl border-b border-ink/12 bg-[#161925] text-paper md:grid-cols-[1.2fr_0.8fr]">
              <div className="flex flex-col justify-center p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-200 tabular-nums">
                    <Truck size={12} aria-hidden="true" />
                    <span>{dispatchableOrders.length} đơn sẵn sàng</span>
                  </span>
                  <span className="rounded-full border border-paper/15 bg-paper/10 px-2.5 py-0.5 text-[11px] text-paper/85">
                    Đóng gói không rác nhựa · SLA 24h
                  </span>
                </div>
                <h2 className="mt-2 font-display text-lg font-semibold text-white">
                  Bàn Tạo vận đơn Giao vận Blindbox
                </h2>
                <p className="mt-0.5 text-xs leading-relaxed text-paper/75">
                  Chọn đơn đã thanh toán hoặc COD đã xác nhận, gán hãng vận chuyển và sinh mã vận đơn đối tác tức thì.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-0.5 bg-[#0E111B]">
                <div className="relative min-h-[112px] overflow-hidden">
                  <Image
                    src={OPS_VISUALS.warehouseDispatch}
                    alt="Hộp Blindbox niêm phong và máy quét vận đơn"
                    fill
                    sizes="(max-width: 768px) 50vw, 240px"
                    className="object-cover"
                  />
                </div>
                <div className="relative min-h-[112px] overflow-hidden">
                  <Image
                    src={OPS_VISUALS.packaging3d}
                    alt="Bao bì carton tái chế không nhựa Hype2Hand"
                    fill
                    sizes="(max-width: 768px) 50vw, 240px"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>

            <form
              onSubmit={handleDispatchSubmit}
              className="grid gap-3 p-4 sm:p-5 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1.1fr_auto]"
            >
              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  Đơn hàng sẵn sàng giao
                </p>
                <GlassSelect
                  value={selectedOrderId}
                  options={orderSelectOptions}
                  onChange={setSelectedOrderId}
                  ariaLabel="Chọn đơn hàng sẵn sàng tạo vận đơn"
                  align="left"
                  className="w-full [&>button]:w-full"
                />
              </div>

              <div>
                <p className="mb-1.5 text-xs font-semibold text-muted">
                  Đơn vị vận chuyển
                </p>
                <GlassSelect
                  value={carrier}
                  options={carrierOptions}
                  onChange={setCarrier}
                  ariaLabel="Chọn đơn vị vận chuyển"
                  align="left"
                  className="w-full [&>button]:w-full"
                />
              </div>

              <div>
                <label
                  htmlFor="ops-tracking-input"
                  className="mb-1.5 block text-xs font-semibold text-muted"
                >
                  Mã vận đơn đối tác
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="ops-tracking-input"
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    placeholder="GHN-2026-8842"
                    className="min-h-10 min-w-0 flex-1 rounded-xl border border-ink/15 bg-paper/90 px-3 font-mono text-sm text-ink placeholder:text-muted/65"
                  />
                  <button
                    type="button"
                    onClick={() => setTrackingNumber(generateTrackingCode(carrier))}
                    title="Tự động sinh mã vận đơn"
                    className="h2h-btn inline-flex min-h-10 shrink-0 items-center gap-1 rounded-xl border border-ink/15 bg-sand px-2.5 text-xs font-semibold text-ink hover:border-rust/40 hover:text-rust"
                  >
                    <Sparkles size={14} aria-hidden="true" />
                    <span className="hidden sm:inline">Tạo mã</span>
                  </button>
                </div>
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={busy || !selectedOrderId || !trackingNumber.trim()}
                  className="h2h-btn inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-rust px-5 text-sm font-semibold text-white hover:bg-rust-hover disabled:cursor-not-allowed disabled:opacity-45 xl:w-auto"
                >
                  <Send size={15} aria-hidden="true" />
                  <span>Tạo vận đơn</span>
                </button>
              </div>
            </form>
          </section>

          {/* Blindbox Filter & Table */}
          <section className="relative z-10 min-w-0 max-w-full rounded-2xl border border-ink/12 bg-surface/88 shadow-2xs backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/10 p-3.5 sm:gap-3 sm:p-4">
              <div className="relative w-full min-w-0 sm:max-w-md sm:flex-1">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={bbSearch}
                  onChange={(e) => setBbSearch(e.target.value)}
                  placeholder="Tìm mã đơn, khách hàng hoặc mã SKU…"
                  aria-label="Tìm đơn hàng Blindbox"
                  className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/85 py-2 pr-3 pl-9 text-sm text-ink"
                />
              </div>

              <GlassSelect
                value={bbStatus}
                options={MARKETPLACE_STATUS_OPTIONS}
                onChange={setBbStatus}
                ariaLabel="Lọc trạng thái đơn Blindbox"
                prefixLabel="Trạng thái:"
                align="left"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-sand/70 text-xs font-semibold text-muted uppercase">
                  <tr>
                    <th className="px-4 py-3">Mã đơn & Thời gian</th>
                    <th className="px-4 py-3">Khách hàng</th>
                    <th className="px-4 py-3">Sản phẩm / SKU</th>
                    <th className="px-4 py-3">Trạng thái</th>
                    <th className="px-4 py-3">Thanh toán</th>
                    <th className="px-4 py-3">Vận đơn</th>
                    <th className="px-4 py-3 text-right">Tổng tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {filteredBlindboxOrders.map((order) => {
                    const canDispatch = ["paid", "processing", "confirmed"].includes(
                      order.status
                    );
                    const firstItem = order.items[0];
                    const orderThumb = safeImage(
                      (firstItem ? skuImages?.[firstItem.sku_id] : undefined) ??
                        resolveSkuThumb(firstItem?.sku_code)
                    );

                    return (
                      <tr
                        key={order.id}
                        className="transition-colors hover:bg-sand/45"
                      >
                        <td className="px-4 py-3.5 align-middle">
                          <div className="flex items-center gap-3">
                            <div className="size-10 shrink-0 overflow-hidden rounded-lg border border-ink/12 bg-sand">
                              <SmartPhoto
                                src={orderThumb}
                                alt={firstItem?.title ?? order.order_number}
                                ratio="aspect-square"
                                sizes="40px"
                              />
                            </div>
                            <div>
                              <p className="font-mono text-sm font-semibold text-ink">
                                {order.order_number}
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-muted">
                                {formatShortDateTime(
                                  order.placed_at ?? order.created_at,
                                  locale
                                )}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <p className="font-medium text-ink">{order.buyer_name}</p>
                          {order.buyer_email && (
                            <p className="mt-0.5 truncate font-mono text-[11px] text-muted max-w-[180px]">
                              {order.buyer_email}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          {order.items.length > 0 ? (
                            <div className="space-y-1">
                              {order.items.slice(0, 2).map((item, idx) => (
                                <p
                                  key={`${order.id}-${item.sku_id}-${idx}`}
                                  className="text-xs text-ink"
                                >
                                  <span className="font-mono font-semibold text-rust">
                                    {item.quantity}×
                                  </span>{" "}
                                  <span>{item.title}</span>{" "}
                                  <span className="font-mono text-[11px] text-muted">
                                    ({item.sku_code})
                                  </span>
                                </p>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-muted">
                              {order.item_count} sản phẩm
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <StatusPill
                            status={order.status}
                            label={ORDER_STATUS_LABELS[order.status] ?? order.status}
                          />
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          <StatusPill
                            status={order.payment_status}
                            label={
                              PAYMENT_STATUS_LABELS[order.payment_status] ??
                              order.payment_status
                            }
                          />
                        </td>
                        <td className="px-4 py-3.5 align-middle">
                          {order.shipment ? (
                            <div className="inline-flex flex-col rounded-lg border border-verified/25 bg-verified-soft/75 px-2.5 py-1">
                              <span className="font-mono text-[11px] font-bold text-verified-ink">
                                {order.shipment.carrier_code} ·{" "}
                                {order.shipment.tracking_number}
                              </span>
                            </div>
                          ) : canDispatch ? (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOrderId(order.id);
                                if (!trackingNumber.trim()) {
                                  setTrackingNumber(generateTrackingCode(carrier));
                                }
                              }}
                              className="h2h-btn inline-flex min-h-8 items-center gap-1 rounded-lg border border-rust/35 bg-rust/10 px-2.5 text-xs font-semibold text-rust hover:bg-rust/20"
                            >
                              <Truck size={13} aria-hidden="true" />
                              <span>Chọn tạo vận đơn</span>
                            </button>
                          ) : (
                            <span className="text-xs text-muted">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-right align-middle font-mono font-semibold text-ink tabular-nums">
                          {formatMoney(order.total_minor)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {filteredBlindboxOrders.length === 0 && (
                <p className="p-6 text-center text-sm text-muted">
                  Không tìm thấy đơn hàng Blindbox nào khớp bộ lọc hiện tại.
                </p>
              )}
            </div>
          </section>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: MARKETPLACE C2C ORDERS (300 ORDERS, SERVER-PAGINATED)        */}
      {/* =================================================================== */}
      {channelTab === "marketplace" && (
        <section className="relative z-10 min-w-0 max-w-full rounded-2xl border border-ink/12 bg-surface/88 shadow-2xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/10 p-3.5 sm:gap-3 sm:p-4">
            <div className="relative w-full min-w-0 sm:max-w-md sm:flex-1">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={marketplaceSearch}
                onChange={(e) => onChangeMarketplaceSearch(e.target.value)}
                placeholder="Tìm mã đơn C2C, tên sản phẩm hoặc người mua…"
                aria-label="Tìm đơn hàng Sàn đồ cũ C2C"
                className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/85 py-2 pr-3 pl-9 text-sm text-ink"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <GlassSelect
                value={marketplaceStatus}
                options={MARKETPLACE_STATUS_OPTIONS}
                onChange={onChangeMarketplaceStatus}
                ariaLabel="Lọc trạng thái đơn Sàn đồ cũ"
                prefixLabel="Trạng thái:"
                align="left"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="border-b border-ink/10 bg-sand/70 text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Mã đơn C2C</th>
                  <th className="px-4 py-3">Người mua</th>
                  <th className="px-4 py-3">Món đồ kiểm định</th>
                  <th className="px-4 py-3">Phương thức & TT</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {marketplaceOrders.map((order) => (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-sand/45"
                  >
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-mono text-sm font-semibold text-ink">
                        {order.order_number}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        {formatShortDateTime(order.created_at, locale)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-ink">{order.buyer_name}</p>
                      {order.buyer_email && (
                        <p className="mt-0.5 truncate font-mono text-[11px] text-muted max-w-[180px]">
                          {order.buyer_email}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {order.items.length > 0 ? (
                        <div className="space-y-1">
                          {order.items.slice(0, 2).map((item, idx) => (
                            <div
                              key={`${order.id}-${item.product_id}-${idx}`}
                              className="flex flex-wrap items-center gap-1.5 text-xs"
                            >
                              <span className="font-medium text-ink line-clamp-1 max-w-[260px]">
                                {item.title}
                              </span>
                              <span className="rounded bg-sand px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted">
                                {item.condition_grade}
                              </span>
                            </div>
                          ))}
                          {order.items.length > 2 && (
                            <p className="text-[11px] text-muted">
                              +{order.items.length - 2} sản phẩm khác
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-muted">
                          {order.item_count} sản phẩm
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="text-xs font-medium text-ink">
                        {PAYMENT_METHOD_LABELS[order.payment_method] ??
                          order.payment_method}
                      </p>
                      <div className="mt-1">
                        <StatusPill
                          status={order.payment_status}
                          label={
                            PAYMENT_STATUS_LABELS[order.payment_status] ??
                            order.payment_status
                          }
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <StatusPill
                        status={order.status}
                        label={ORDER_STATUS_LABELS[order.status] ?? order.status}
                      />
                    </td>
                    <td className="px-4 py-3.5 text-right align-top">
                      <p className="font-mono font-semibold text-ink tabular-nums">
                        {formatMoney(order.total_minor)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-muted tabular-nums">
                        Ship {order.shipping_minor === 0 ? "0₫" : formatMoney(order.shipping_minor)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {marketplaceOrders.length === 0 && (
              <p className="p-6 text-center text-sm text-muted">
                Không tìm thấy đơn hàng Sàn đồ cũ nào phù hợp.
              </p>
            )}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 px-4 py-3 text-xs text-muted">
            <span className="font-mono tabular-nums">
              Hiển thị {startIdx}–{endIdx} / {marketplaceTotal} đơn hàng
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={marketplacePage <= 1}
                onClick={() => onChangeMarketplacePage(marketplacePage - 1)}
                className="h2h-btn inline-flex min-h-9 items-center gap-1 rounded-lg border border-ink/15 bg-paper px-3 font-semibold text-ink hover:bg-sand disabled:opacity-40"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                <span>Trước</span>
              </button>
              <span className="font-mono font-semibold text-ink tabular-nums">
                {marketplacePage} / {totalMarketplacePages}
              </span>
              <button
                type="button"
                disabled={marketplacePage >= totalMarketplacePages}
                onClick={() => onChangeMarketplacePage(marketplacePage + 1)}
                className="h2h-btn inline-flex min-h-9 items-center gap-1 rounded-lg border border-ink/15 bg-paper px-3 font-semibold text-ink hover:bg-sand disabled:opacity-40"
              >
                <span>Sau</span>
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
