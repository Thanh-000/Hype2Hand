"use client";

import Image from "next/image";
import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Search,
  ShieldCheck,
  Tag,
  UserRound,
  XCircle,
} from "lucide-react";
import { StatusPill } from "@/components/admin/AdminCharts";
import {
  MODERATION_STATUS_LABELS,
  QUICK_MODERATION_REASONS,
  formatShortDateTime,
} from "@/components/admin/adminLabels";
import { OPS_VISUALS } from "@/components/admin/adminVisuals";
import { SmartPhoto } from "@/components/BrandMark";
import { formatMoney, safeImage } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import type { AdminListingItem, ModerationDecision } from "@/lib/types";

interface ModerationPanelProps {
  listings: AdminListingItem[];
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
    changes_requested: number;
  };
  statusFilter: string;
  searchQuery: string;
  busy: boolean;
  onChangeStatusFilter: (status: string) => void;
  onChangeSearchQuery: (q: string) => void;
  onReviewListing: (
    listingId: string,
    decision: ModerationDecision,
    reason: string
  ) => Promise<void>;
}

const VERIFICATION_STEPS = [
  "1–3 · Tem nhãn & Mã serial",
  "4–6 · Đường may, khóa & form dáng",
  "7–9 · Đối chiếu ảnh khuyết điểm thật",
  "10–12 · Xếp hạng Cond & Giá đề xuất",
];

export function ModerationPanel({
  listings,
  counts,
  statusFilter,
  searchQuery,
  busy,
  onChangeStatusFilter,
  onChangeSearchQuery,
  onReviewListing,
}: ModerationPanelProps) {
  const { locale } = useLocale();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [reviewNote, setReviewNote] = useState("");
  const [selectedChip, setSelectedChip] = useState<string | null>(null);

  const filterTabs = [
    { id: "pending", label: "Chờ duyệt", count: counts.pending },
    { id: "changes_requested", label: "Yêu cầu sửa", count: counts.changes_requested },
    { id: "approved", label: "Đã duyệt", count: counts.approved },
    { id: "rejected", label: "Đã từ chối", count: counts.rejected },
    { id: "all", label: "Tất cả", count: counts.all },
  ];

  const handleDecision = async (
    listingId: string,
    decision: ModerationDecision
  ) => {
    const defaults: Record<ModerationDecision, string> = {
      approved: "Đạt chuẩn kiểm định 12 bước và hình ảnh rõ nét",
      changes_requested: "Cần bổ sung ảnh cận cảnh tem nhãn và mô tả khuyết điểm",
      rejected: "Không đáp ứng tiêu chuẩn chất lượng đăng bán Hype2Hand",
    };
    const finalReason =
      reviewNote.trim().length >= 3 ? reviewNote.trim() : defaults[decision];
    await onReviewListing(listingId, decision, finalReason);
    setReviewNote("");
    setSelectedChip(null);
  };

  return (
    <div className="space-y-5">
      {/* Editorial Inspection Atelier Header (3D UV Loupe + 12-Step Stages) */}
      <section className="h2h-obsidian overflow-hidden rounded-3xl border border-ink/15 bg-[#161925] text-paper shadow-md">
        <div className="grid lg:grid-cols-[260px_1fr]">
          <div className="relative min-h-[168px] overflow-hidden bg-[#0E111B]">
            <Image
              src={OPS_VISUALS.moderationAtelier}
              alt="Kính lúp quang học UV kiểm định vải denim và máy ảnh cổ điển"
              fill
              sizes="(max-width: 1024px) 100vw, 260px"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 hidden w-16 bg-gradient-to-l from-[#161925] to-transparent lg:block"
            />
            <span
              data-no-translate="true"
              className="absolute bottom-3 left-3 rounded-full border border-sky-400/35 bg-black/60 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sky-200 backdrop-blur-md"
            >
              12-Step UV Lab
            </span>
          </div>

          <div className="p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-emerald-200">
                <ShieldCheck size={17} aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-white">
                  Quy chuẩn Kiểm định C2C 12 bước Hype2Hand
                </h2>
              </div>
              <span className="rounded-full border border-paper/15 bg-paper/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-paper/90">
                Mọi quyết định tự động lưu AuditEvent
              </span>
            </div>

            <div className="mt-3.5 grid gap-2 sm:grid-cols-2">
              {VERIFICATION_STEPS.map((step) => (
                <div
                  key={step}
                  className="flex items-center gap-2 rounded-xl border border-paper/15 bg-paper/10 px-3 py-2 text-xs font-medium text-paper/95"
                >
                  <ClipboardCheck
                    size={14}
                    aria-hidden="true"
                    className="shrink-0 text-emerald-300"
                  />
                  <span>{step}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar + Search */}
      <section className="rounded-2xl border border-ink/12 bg-surface/88 p-3.5 shadow-2xs backdrop-blur-md sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div
            role="tablist"
            aria-label="Lọc trạng thái kiểm duyệt"
            className="flex flex-wrap gap-1.5"
          >
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onChangeStatusFilter(tab.id)}
                  className={`h2h-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl px-2.5 text-xs font-semibold sm:min-h-10 sm:px-3.5 sm:text-sm ${
                    active
                      ? "bg-ink text-paper shadow-xs"
                      : "border border-ink/12 bg-paper/75 text-ink hover:bg-sand"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                      active
                        ? "bg-paper/20 text-paper"
                        : tab.id === "pending" && tab.count > 0
                          ? "bg-rust/15 text-rust"
                          : "bg-sand text-muted"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full min-w-0 sm:max-w-sm sm:flex-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder="Tìm tên tin đăng, người bán, danh mục…"
              aria-label="Tìm tin đăng cần kiểm duyệt"
              className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/85 py-2 pr-3 pl-9 text-sm text-ink"
            />
          </div>
        </div>

        {/* Structured Quick-Reason Chips + Audit Note Input */}
        <div className="mt-4 border-t border-ink/10 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="ops-moderation-note"
              className="text-xs font-semibold text-ink"
            >
              Ghi chú kiểm duyệt & mẫu lý do nhanh (ghi nhận trực tiếp vào nhật ký kiểm toán)
            </label>
            {reviewNote && (
              <button
                type="button"
                onClick={() => {
                  setReviewNote("");
                  setSelectedChip(null);
                }}
                className="text-xs font-medium text-rust hover:underline"
              >
                Xóa ghi chú
              </button>
            )}
          </div>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {QUICK_MODERATION_REASONS.map((chip) => {
              const active = selectedChip === chip.label;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => {
                    setSelectedChip(chip.label);
                    setReviewNote(chip.note);
                  }}
                  className={`h2h-btn rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "border-rust bg-rust/15 text-rust font-semibold"
                      : "border-ink/15 bg-paper/75 text-ink hover:border-rust/40 hover:bg-sand"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>

          <input
            id="ops-moderation-note"
            value={reviewNote}
            onChange={(e) => {
              setReviewNote(e.target.value);
              setSelectedChip(null);
            }}
            placeholder="Nhập lý do duyệt / yêu cầu sửa / từ chối (tối thiểu 3 ký tự)…"
            className="mt-2.5 block min-h-11 w-full rounded-xl border border-ink/15 bg-paper/90 px-3.5 text-sm text-ink placeholder:text-muted/65"
          />
        </div>
      </section>

      {/* Listing Inspection Cards */}
      {listings.length === 0 ? (
        <div className="rounded-2xl border border-ink/12 bg-surface/88 p-8 text-center backdrop-blur-md">
          <CheckCircle2
            size={28}
            aria-hidden="true"
            className="mx-auto text-verified"
          />
          <p className="mt-3 font-display text-base font-semibold text-ink">
            Không có tin đăng nào trong mục này
          </p>
          <p className="mt-1 text-sm text-muted">
            Chuyển sang bộ lọc khác để xem lịch sử tin đã duyệt hoặc đã từ chối.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {listings.map((listing) => {
            const warningBoxCls = isDark
              ? "border-amber-400/35 bg-amber-500/12 text-amber-100"
              : "border-amber-400/50 bg-amber-50 text-amber-950";

            return (
              <article
                key={listing.id}
                className="min-w-0 rounded-2xl border border-ink/12 bg-surface/88 p-3.5 shadow-2xs backdrop-blur-md sm:p-5"
              >
                <div className="grid gap-4 md:grid-cols-[200px_1fr]">
                  {/* Product Thumbnail with Floating Cond Grade */}
                  <div className="relative self-start overflow-hidden rounded-xl border border-ink/12">
                    <SmartPhoto
                      src={safeImage(listing.image_url)}
                      alt={listing.title}
                      ratio="aspect-[4/3]"
                      sizes="(max-width: 768px) 100vw, 200px"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-lg border border-paper/25 bg-ink/82 px-2 py-0.5 font-mono text-[11px] font-semibold text-paper backdrop-blur-md">
                      {listing.condition_grade}
                    </span>
                  </div>

                  {/* Listing Details & Actions */}
                  <div className="flex min-w-0 flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusPill
                              status={listing.moderation_status}
                              label={
                                MODERATION_STATUS_LABELS[listing.moderation_status] ??
                                listing.moderation_status
                              }
                            />
                            <span className="inline-flex items-center gap-1 rounded-full border border-ink/10 bg-sand px-2.5 py-0.5 text-xs font-medium text-ink">
                              <Tag size={11} aria-hidden="true" className="text-rust" />
                              {listing.category_name}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-lg font-semibold text-ink">
                            {listing.title}
                          </h3>
                        </div>

                        {listing.asking_price_minor !== null && (
                          <div className="text-right">
                            <p className="text-[11px] text-muted">Giá đề xuất</p>
                            <p className="font-mono text-base font-bold text-rust tabular-nums">
                              {formatMoney(listing.asking_price_minor)}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                        <span className="inline-flex items-center gap-1 font-medium text-ink">
                          <UserRound size={13} aria-hidden="true" className="text-muted" />
                          <span>{listing.seller_name}</span>
                        </span>
                        <span className="font-mono">
                          Gửi lúc:{" "}
                          {formatShortDateTime(
                            listing.submitted_at ?? listing.created_at,
                            locale
                          )}
                        </span>
                        {listing.included_items && (
                          <span>Phụ kiện: {listing.included_items}</span>
                        )}
                      </div>

                      <p className="mt-2.5 text-sm leading-relaxed text-ink/90">
                        {listing.description}
                      </p>

                      {listing.defects_disclosure && (
                        <div
                          className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs ${warningBoxCls}`}
                        >
                          <AlertTriangle
                            size={14}
                            aria-hidden="true"
                            className="mt-0.5 shrink-0"
                          />
                          <div>
                            <strong className="font-semibold">
                              Khuyết điểm người bán khai báo:{" "}
                            </strong>
                            <span>{listing.defects_disclosure}</span>
                          </div>
                        </div>
                      )}

                      {listing.moderation_reason && (
                        <div className="mt-2.5 rounded-xl border border-ink/10 bg-sand/70 px-3 py-2 text-xs text-muted">
                          <strong className="text-ink">
                            Kết quả thẩm định gần nhất
                            {listing.reviewed_by_name
                              ? ` (${listing.reviewed_by_name})`
                              : ""}
                            :{" "}
                          </strong>
                          <span>{listing.moderation_reason}</span>
                          {listing.reviewed_at && (
                            <span className="ml-2 font-mono text-[11px]">
                              · {formatShortDateTime(listing.reviewed_at, locale)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Live Review Actions */}
                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-ink/10 pt-3">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          void handleDecision(listing.id, "approved");
                        }}
                        className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-verified px-4 text-xs font-semibold text-paper hover:opacity-90 disabled:opacity-50"
                      >
                        <CheckCircle2 size={14} aria-hidden="true" />
                        <span>Duyệt mở bán</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          void handleDecision(listing.id, "changes_requested");
                        }}
                        className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-ink/20 bg-paper px-3.5 text-xs font-semibold text-ink hover:bg-sand disabled:opacity-50"
                      >
                        <Edit3 size={14} aria-hidden="true" />
                        <span>Yêu cầu sửa</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          void handleDecision(listing.id, "rejected");
                        }}
                        className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-danger/35 bg-danger-soft/75 px-3.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50"
                      >
                        <XCircle size={14} aria-hidden="true" />
                        <span>Từ chối</span>
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
