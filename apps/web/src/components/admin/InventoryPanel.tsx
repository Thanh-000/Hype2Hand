"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Boxes,
  Check,
  Leaf,
  Minus,
  PackageCheck,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import {
  CategoryDistributionChart,
  KpiStatCard,
  StatusPill,
  WarehouseStockGauges,
} from "@/components/admin/AdminCharts";
import { OPS_VISUALS, resolveSkuThumb } from "@/components/admin/adminVisuals";
import { SmartPhoto } from "@/components/BrandMark";
import { GlassSelect, type GlassSelectOption } from "@/components/ui/GlassSelect";
import { formatMoney, safeImage } from "@/lib/format";
import { useTheme } from "@/lib/theme";
import type {
  AdminCategoryInventoryPoint,
  AdminInventoryItem,
  AdminInventoryResponse,
} from "@/lib/types";

interface InventoryPanelProps {
  inventory: AdminInventoryResponse | null;
  categories: AdminCategoryInventoryPoint[];
  busy: boolean;
  onAdjustSku: (payload: {
    skuId: string;
    delta: number;
    reason: string;
  }) => Promise<boolean>;
}

export function InventoryPanel({
  inventory,
  categories,
  busy,
  onAdjustSku,
}: InventoryPanelProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const items: AdminInventoryItem[] = useMemo(
    () => inventory?.items ?? [],
    [inventory]
  );
  const summary = inventory?.summary;

  // Bulk adjustment form state (using GlassSelect, ZERO native <select>)
  const [selectedSkuId, setSelectedSkuId] = useState("");
  const [deltaInput, setDeltaInput] = useState("");
  const [auditReason, setAuditReason] = useState("");

  // Per-card exact stock setter inputs
  const [exactTargets, setExactTargets] = useState<Record<string, string>>({});

  const skuSelectOptions: GlassSelectOption<string>[] = useMemo(() => {
    const opts: GlassSelectOption<string>[] = [
      { value: "", label: "Chọn mã SKU Blindbox cần điều chỉnh" },
    ];
    for (const sku of items) {
      opts.push({
        value: sku.sku_id,
        label: `${sku.sku_code} · ${sku.product_title}`,
        hint: `Còn ${sku.available_qty}`,
      });
    }
    return opts;
  }, [items]);

  const handleBulkSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const qty = Number(deltaInput);
    if (!selectedSkuId || !Number.isFinite(qty) || qty === 0) return;
    const ok = await onAdjustSku({
      skuId: selectedSkuId,
      delta: Math.trunc(qty),
      reason: auditReason.trim() || "Nhập bổ sung định mức kho định kỳ",
    });
    if (ok) {
      setDeltaInput("");
      setAuditReason("");
    }
  };

  const handleQuickStep = async (sku: AdminInventoryItem, step: number) => {
    const label = step > 0 ? `Nhập nhanh +${step} hộp` : `Xuất kiểm kê ${step} hộp`;
    await onAdjustSku({
      skuId: sku.sku_id,
      delta: step,
      reason: `${label} (${sku.sku_code})`,
    });
  };

  const handleExactSet = async (sku: AdminInventoryItem) => {
    const raw = exactTargets[sku.sku_id];
    if (raw === undefined || raw.trim() === "") return;
    const target = Number(raw);
    if (!Number.isFinite(target) || target < sku.reserved_qty) return;
    const delta = Math.trunc(target) - sku.on_hand_qty;
    if (delta === 0) return;
    const ok = await onAdjustSku({
      skuId: sku.sku_id,
      delta,
      reason: `Đặt tồn chính xác ${Math.trunc(target)} hộp sau kiểm kê (${sku.sku_code})`,
    });
    if (ok) {
      setExactTargets((prev) => {
        const next = { ...prev };
        delete next[sku.sku_id];
        return next;
      });
    }
  };

  const totalCatalogItems = categories.reduce((sum, c) => sum + c.items, 0);

  return (
    <div className="space-y-6">
      {/* Warehouse Summary KPI Row */}
      <section
        aria-label="Tổng hợp tồn kho Blindbox"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4"
      >
        <KpiStatCard
          label="SKU Blindbox đang mở"
          value={summary?.sku_count ?? items.length}
          detail="Định mức cảnh báo ≤ 5 hộp"
          tone="default"
          icon={<Boxes />}
        />
        <KpiStatCard
          label="Tổng tồn trên kho"
          value={summary?.total_on_hand ?? 0}
          detail={`Đang giữ chỗ: ${summary?.total_reserved ?? 0}`}
          tone="sky"
          icon={<PackageCheck />}
        />
        <KpiStatCard
          label="Khả dụng bán ngay"
          value={summary?.total_available ?? 0}
          badgeText="Sẵn sàng xuất"
          tone="verified"
          icon={<Check />}
        />
        <KpiStatCard
          label="SKU cảnh báo sắp hết"
          value={summary?.low_stock_count ?? 0}
          badgeText={
            (summary?.low_stock_count ?? 0) > 0 ? "Cần bổ sung ngay" : "Kho ổn định"
          }
          tone={(summary?.low_stock_count ?? 0) > 0 ? "warning" : "verified"}
          icon={<AlertTriangle />}
        />
      </section>

      {/* 7 SKU Visual Stock Cards with Instant -1 / +1 / +5 / +10 & Exact Setter */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-semibold text-ink">
              Thẻ Tồn kho SKU Blindbox ({items.length} mã đang quản lý)
            </h2>
            <p className="text-xs text-muted">
              Điều chỉnh nhanh từng SKU hoặc đặt số tồn thực tế sau kiểm kê — mọi thao tác đều lưu nhật ký kiểm toán.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((sku) => {
            const statusLabel =
              sku.stock_status === "critical"
                ? "Khẩn cấp"
                : sku.stock_status === "low"
                  ? "Sắp hết"
                  : "Ổn định";
            const fillPct = Math.min(100, Math.round((sku.available_qty / 20) * 100));
            const barColor =
              sku.stock_status === "critical"
                ? isDark
                  ? "#FB7185"
                  : "#B91C1C"
                : sku.stock_status === "low"
                  ? isDark
                    ? "#FBBF24"
                    : "#D97706"
                  : isDark
                    ? "#34D399"
                    : "#1B7F5C";
            const canDecrement = sku.on_hand_qty > sku.reserved_qty;
            const targetVal = exactTargets[sku.sku_id] ?? "";

            return (
              <article
                key={sku.sku_id}
                className="flex min-w-0 flex-col justify-between rounded-2xl border border-ink/12 bg-surface/88 p-3.5 shadow-2xs backdrop-blur-md sm:p-4"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <div className="w-16 shrink-0 overflow-hidden rounded-xl border border-ink/10">
                      <SmartPhoto
                        src={safeImage(resolveSkuThumb(sku.sku_code, sku.image_url))}
                        alt={sku.product_title}
                        ratio="aspect-square"
                        sizes="64px"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-rust">
                          {sku.sku_code}
                        </span>
                        <StatusPill status={sku.stock_status} label={statusLabel} />
                      </div>
                      <h3 className="mt-1 line-clamp-1 font-display text-sm font-semibold text-ink">
                        {sku.product_title}
                      </h3>
                      <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                        <span>{sku.variant_label ?? "Phiên bản tiêu chuẩn"}</span>
                        <span>·</span>
                        <span className="font-mono font-semibold text-ink tabular-nums">
                          {formatMoney(sku.price_minor)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* Stock Meter & Readout */}
                  <div className="mt-4 rounded-xl border border-ink/10 bg-paper/75 p-3">
                    <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
                      <div>
                        <p className="font-sans text-[11px] text-muted">Trên kho</p>
                        <p className="text-base font-bold text-ink">{sku.on_hand_qty}</p>
                      </div>
                      <div>
                        <p className="font-sans text-[11px] text-muted">Đang giữ</p>
                        <p className="text-base font-bold text-muted">{sku.reserved_qty}</p>
                      </div>
                      <div>
                        <p className="font-sans text-[11px] text-muted">Khả dụng</p>
                        <p className="text-base font-bold text-verified-ink">
                          {sku.available_qty}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-ink/10">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.max(fillPct, sku.available_qty > 0 ? 6 : 0)}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Instant Step Buttons + Exact Setter */}
                <div className="mt-3.5 space-y-2.5 border-t border-ink/10 pt-3">
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      disabled={busy || !canDecrement}
                      onClick={() => {
                        void handleQuickStep(sku, -1);
                      }}
                      aria-label={`Giảm 1 hộp ${sku.sku_code}`}
                      className="h2h-btn inline-flex min-h-9 items-center justify-center gap-0.5 rounded-lg border border-ink/15 bg-paper font-mono text-xs font-bold text-ink hover:border-danger/45 hover:text-danger disabled:opacity-40"
                    >
                      <Minus size={12} aria-hidden="true" />1
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        void handleQuickStep(sku, 1);
                      }}
                      aria-label={`Thêm 1 hộp ${sku.sku_code}`}
                      className="h2h-btn inline-flex min-h-9 items-center justify-center gap-0.5 rounded-lg border border-ink/15 bg-paper font-mono text-xs font-bold text-ink hover:border-verified/50 hover:text-verified-ink disabled:opacity-40"
                    >
                      <Plus size={12} aria-hidden="true" />1
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        void handleQuickStep(sku, 5);
                      }}
                      aria-label={`Thêm 5 hộp ${sku.sku_code}`}
                      className="h2h-btn inline-flex min-h-9 items-center justify-center gap-0.5 rounded-lg border border-verified/30 bg-verified-soft/75 font-mono text-xs font-bold text-verified-ink hover:bg-verified-soft disabled:opacity-40"
                    >
                      <Plus size={12} aria-hidden="true" />5
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        void handleQuickStep(sku, 10);
                      }}
                      aria-label={`Thêm 10 hộp ${sku.sku_code}`}
                      className="h2h-btn inline-flex min-h-9 items-center justify-center gap-0.5 rounded-lg bg-rust font-mono text-xs font-bold text-white hover:bg-rust-hover disabled:opacity-40"
                    >
                      <Plus size={12} aria-hidden="true" />10
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={sku.reserved_qty}
                      value={targetVal}
                      onChange={(e) =>
                        setExactTargets((prev) => ({
                          ...prev,
                          [sku.sku_id]: e.target.value,
                        }))
                      }
                      placeholder={`Đặt tồn (hiện ${sku.on_hand_qty})`}
                      aria-label={`Đặt tồn kho chính xác cho ${sku.sku_code}`}
                      className="min-h-9 min-w-0 flex-1 rounded-lg border border-ink/15 bg-paper/90 px-2.5 font-mono text-xs text-ink"
                    />
                    <button
                      type="button"
                      disabled={
                        busy ||
                        !targetVal.trim() ||
                        Number(targetVal) === sku.on_hand_qty ||
                        Number(targetVal) < sku.reserved_qty
                      }
                      onClick={() => {
                        void handleExactSet(sku);
                      }}
                      className="h2h-btn inline-flex min-h-9 shrink-0 items-center rounded-lg border border-ink/15 bg-sand px-3 text-xs font-semibold text-ink hover:border-rust/45 hover:text-rust disabled:opacity-40"
                    >
                      Đặt mức
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Zero-Plastic Packaging & Dieline Spec Strip */}
      <section className="rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Leaf size={17} aria-hidden="true" className="text-verified" />
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Quy chuẩn đóng gói không rác nhựa H²H · SLA 24h
              </h2>
              <p className="text-xs text-muted">
                Chuẩn hộp carton tái chế và khuôn bế niêm phong dành cho mọi mã SKU Blindbox xuất kho
              </p>
            </div>
          </div>
          <span className="rounded-full border border-verified/30 bg-verified-soft px-2.5 py-0.5 font-mono text-xs font-semibold text-verified-ink">
            FSC · 0% Nhựa
          </span>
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

      {/* Bulk Audit Stock Adjustment Form (GlassSelect — z-20 above chart grid) */}
      <section className="relative z-20 rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
        <h2 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
          <SlidersHorizontal size={16} aria-hidden="true" className="text-rust" />
          <span>Phiếu Điều chỉnh Tồn kho kèm Lý do Kiểm toán</span>
        </h2>

        <form
          onSubmit={handleBulkSubmit}
          className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-[1.4fr_0.7fr_1.4fr_auto]"
        >
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted">Mã SKU Blindbox</p>
            <GlassSelect
              value={selectedSkuId}
              options={skuSelectOptions}
              onChange={setSelectedSkuId}
              ariaLabel="Chọn mã SKU điều chỉnh tồn kho"
              align="left"
              className="w-full [&>button]:w-full"
            />
          </div>

          <div>
            <label
              htmlFor="ops-stock-delta"
              className="mb-1.5 block text-xs font-semibold text-muted"
            >
              Chênh lệch (+/-)
            </label>
            <input
              id="ops-stock-delta"
              value={deltaInput}
              onChange={(e) => setDeltaInput(e.target.value)}
              inputMode="numeric"
              placeholder="+12 hoặc -3"
              className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/90 px-3 font-mono text-sm text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="ops-stock-reason"
              className="mb-1.5 block text-xs font-semibold text-muted"
            >
              Lý do ghi nhận kiểm toán
            </label>
            <input
              id="ops-stock-reason"
              value={auditReason}
              onChange={(e) => setAuditReason(e.target.value)}
              placeholder="Nhập bổ sung định mức kho định kỳ"
              className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/90 px-3 text-sm text-ink placeholder:text-muted/65"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={busy || !selectedSkuId || !deltaInput}
              className="h2h-btn inline-flex min-h-10 w-full items-center justify-center rounded-xl bg-rust px-5 text-sm font-semibold text-white hover:bg-rust-hover disabled:opacity-45 xl:w-auto"
            >
              Ghi nhận kho
            </button>
          </div>
        </form>
      </section>

      {/* Gauges + 200-Item Marketplace 10-Category Breakdown (z-10 below form) */}
      <div className="relative z-10 grid gap-5 xl:grid-cols-2">
        <WarehouseStockGauges
          items={items.map((sku) => ({
            sku_id: sku.sku_id,
            sku_code: sku.sku_code,
            title: sku.product_title,
            variant: sku.variant_label,
            stock: sku.available_qty,
            on_hand: sku.on_hand_qty,
            reserved: sku.reserved_qty,
            status: sku.stock_status,
            image_url: sku.image_url,
          }))}
        />

        <CategoryDistributionChart
          data={categories}
          title={`Đơn giá 10 danh mục Sàn đồ cũ (${totalCatalogItems} sản phẩm)`}
          subtitle="Xếp hạng theo đơn giá trung bình kèm ảnh danh mục và số lượng mở bán"
        />
      </div>
    </div>
  );
}
