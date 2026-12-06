"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  BookOpen,
  Eye,
  Gavel,
  Heart,
  Layers,
  MessageSquare,
  Radio,
  Search,
  Users,
} from "lucide-react";
import { KpiStatCard, StatusPill } from "@/components/admin/AdminCharts";
import { AUCTION_STATUS_LABELS, formatShortDateTime } from "@/components/admin/adminLabels";
import type { StaffRoleProfile } from "@/components/admin/AdminShell";
import { AUCTION_ROOM_FALLBACK_COVERS } from "@/components/admin/adminVisuals";
import { SmartPhoto } from "@/components/BrandMark";
import { GlassSelect, type GlassSelectOption } from "@/components/ui/GlassSelect";
import { formatMoney, safeImage } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import type {
  AdminAuctionsOverviewResponse,
  AdminJournalSummaryItem,
} from "@/lib/types";

interface AuctionOpsPanelProps {
  roleProfile: StaffRoleProfile;
  auctions: AdminAuctionsOverviewResponse | null;
  journalSummary: AdminJournalSummaryItem[];
}

export function AuctionOpsPanel({
  roleProfile,
  auctions,
  journalSummary,
}: AuctionOpsPanelProps) {
  const { locale } = useLocale();
  const [selectedRoomId, setSelectedRoomId] = useState("all");
  const [lotSearch, setLotSearch] = useState("");

  const rooms = useMemo(() => auctions?.rooms ?? [], [auctions]);
  const lots = useMemo(() => auctions?.lots ?? [], [auctions]);
  const summary = auctions?.summary;

  const roomOptions: GlassSelectOption<string>[] = useMemo(() => {
    const opts: GlassSelectOption<string>[] = [
      { value: "all", label: `Tất cả ${rooms.length} phòng đấu giá` },
    ];
    for (const room of rooms) {
      opts.push({
        value: room.room_id,
        label: room.title,
        hint: `${room.lot_count} lô`,
      });
    }
    return opts;
  }, [rooms]);

  const filteredLots = useMemo(() => {
    const q = lotSearch.trim().toLowerCase();
    return lots.filter((lot) => {
      if (selectedRoomId !== "all" && lot.room_id !== selectedRoomId) return false;
      if (!q) return true;
      return (
        lot.title.toLowerCase().includes(q) ||
        lot.room_title.toLowerCase().includes(q) ||
        lot.seller_name.toLowerCase().includes(q) ||
        lot.category_name.toLowerCase().includes(q)
      );
    });
  }, [lots, selectedRoomId, lotSearch]);

  const roleBannerText =
    roleProfile === "SHOP_OPERATOR"
      ? "Chế độ chỉ xem dành cho Vận hành Kho — theo dõi lịch phiên và lô sắp chốt để chuẩn bị vật tư đóng gói sau phiên."
      : roleProfile === "MODERATOR"
        ? "Chế độ Giám sát tuân thủ dành cho Kiểm duyệt viên — theo dõi tình trạng 5 phòng đấu giá, 20 lô hàng và tương tác Tạp chí H²H."
        : "Trung tâm giám sát trực tiếp 5 phòng đấu giá C2C, 20 lô hàng hoạt động, cọc tham gia và lượt trả giá theo thời gian thực.";

  return (
    <div className="space-y-6">
      {/* Role Context Banner */}
      <div className="rounded-2xl border border-ink/12 bg-surface/88 px-4 py-3.5 text-sm text-ink shadow-2xs backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs leading-relaxed text-muted sm:text-sm">
            {roleBannerText}
          </p>
          {roleProfile === "SHOP_OPERATOR" && (
            <span className="rounded-full border border-ink/15 bg-sand px-2.5 py-0.5 font-mono text-[11px] font-semibold text-ink">
              Chỉ xem · Phối hợp kho
            </span>
          )}
        </div>
      </div>

      {/* Auction Summary KPIs */}
      <section
        aria-label="Chỉ số phiên đấu giá"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4"
      >
        <KpiStatCard
          label="Phòng đấu giá"
          value={`${summary?.rooms_live ?? 0}/${summary?.rooms_total ?? rooms.length}`}
          badgeText={`${summary?.rooms_scheduled ?? 0} đã lên lịch`}
          detail="Phòng đang mở / Tổng phòng"
          tone="rust"
          icon={<Radio />}
        />
        <KpiStatCard
          label="Lô hàng trên sàn"
          value={summary?.lots_total ?? lots.length}
          badgeText={`${summary?.lots_sold ?? 0} đã chốt`}
          detail="Định danh theo từng phiên"
          tone="sky"
          icon={<Layers />}
        />
        <KpiStatCard
          label="Tổng lượt trả giá"
          value={summary?.total_bids ?? 0}
          badgeText={`${summary?.total_participants ?? 0} người tham gia`}
          detail="Ghi nhận chống gian lận"
          tone="verified"
          icon={<Gavel />}
        />
        <KpiStatCard
          label="Đơn & GMV Đấu giá"
          value={formatMoney(summary?.auction_gmv_minor ?? 0)}
          badgeText={`${summary?.auction_orders_count ?? 0} đơn chốt`}
          detail="Bảo vệ bằng Escrow 48h"
          tone="default"
          icon={<Users />}
        />
      </section>

      {/* 5 Auction Rooms Grid with Real Editorial Cover Banners */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-ink">
            5 Phòng Đấu giá C2C ({rooms.length} phòng)
          </h2>
          {selectedRoomId !== "all" && (
            <button
              type="button"
              onClick={() => setSelectedRoomId("all")}
              className="text-xs font-semibold text-rust hover:underline underline-offset-4"
            >
              Xem tất cả 5 phòng
            </button>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rooms.map((room, idx) => {
            const selected = selectedRoomId === room.room_id;
            const matchedLot = room.lots.find(
              (l) => l.lot_id === room.active_lot?.lot_id
            );
            const coverSrc = safeImage(
              matchedLot?.image_url ??
                room.lots[0]?.image_url ??
                AUCTION_ROOM_FALLBACK_COVERS[
                  idx % AUCTION_ROOM_FALLBACK_COVERS.length
                ]
            );

            return (
              <button
                key={room.room_id}
                type="button"
                onClick={() =>
                  setSelectedRoomId((prev) =>
                    prev === room.room_id ? "all" : room.room_id
                  )
                }
                className={`h2h-card group flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border text-left backdrop-blur-md transition-all ${
                  selected
                    ? "border-rust bg-surface shadow-sm ring-2 ring-rust/20"
                    : "border-ink/12 bg-surface/88 hover:border-rust/45"
                }`}
              >
                <div className="w-full">
                  {/* Editorial Cover Banner */}
                  <div className="relative h-36 w-full overflow-hidden bg-[#141824]">
                    <Image
                      src={coverSrc}
                      alt={room.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/75"
                    />
                    <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
                      <span className="inline-flex rounded-full bg-black/65 backdrop-blur-md">
                        <StatusPill
                          status={room.status}
                          label={AUCTION_STATUS_LABELS[room.status] ?? room.status}
                        />
                      </span>
                      <span className="rounded-full border border-white/20 bg-black/60 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-white backdrop-blur-md tabular-nums">
                        {formatShortDateTime(room.starts_at, locale)}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 pb-0">
                    <h3 className="font-display text-base font-semibold text-ink">
                      {room.title}
                    </h3>
                    {room.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted">
                        {room.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 w-full space-y-2.5 p-4 pt-0">
                  <div className="grid grid-cols-3 gap-2 rounded-xl border border-ink/10 bg-paper/75 p-2.5 text-center font-mono tabular-nums">
                    <div>
                      <p className="font-sans text-[11px] text-muted">Số lô</p>
                      <p className="text-sm font-bold text-ink">{room.lot_count}</p>
                    </div>
                    <div>
                      <p className="font-sans text-[11px] text-muted">Lượt giá</p>
                      <p className="text-sm font-bold text-rust">{room.total_bids}</p>
                    </div>
                    <div>
                      <p className="font-sans text-[11px] text-muted">Cọc phòng</p>
                      <p className="text-xs font-bold text-ink">
                        {formatMoney(room.entry_deposit_minor)}
                      </p>
                    </div>
                  </div>

                  {room.active_lot && (
                    <div className="rounded-xl border border-ink/10 bg-sand/70 px-3 py-2 text-xs">
                      <p className="text-[11px] text-muted">
                        Lô nổi bật #{room.active_lot.position}
                      </p>
                      <p className="mt-0.5 truncate font-semibold text-ink">
                        {room.active_lot.title}
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-bold text-rust tabular-nums">
                        {formatMoney(room.active_lot.current_bid_minor)} ·{" "}
                        {room.active_lot.bids_count} lượt giá
                      </p>
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 20 Active Lots Table (z-20 so room GlassSelect floats over Journal below) */}
      <section className="relative z-20 min-w-0 max-w-full rounded-2xl border border-ink/12 bg-surface/88 shadow-2xs backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/10 p-3.5 sm:gap-3 sm:p-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-ink">
              Danh sách Lô hàng Đấu giá ({filteredLots.length}/{lots.length})
            </h2>
            <p className="text-xs text-muted">
              Theo dõi giá khởi điểm, giá hiện tại, lượt trả giá và yêu cầu đặt cọc từng lô
            </p>
          </div>

          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <div className="relative w-full min-w-0 sm:w-52">
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={lotSearch}
                onChange={(e) => setLotSearch(e.target.value)}
                placeholder="Tìm tên lô, người bán…"
                aria-label="Tìm lô đấu giá"
                className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/85 py-2 pr-3 pl-9 text-sm text-ink"
              />
            </div>

            <GlassSelect
              value={selectedRoomId}
              options={roomOptions}
              onChange={setSelectedRoomId}
              ariaLabel="Lọc theo phòng đấu giá"
              align="left"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="border-b border-ink/10 bg-sand/70 text-xs font-semibold text-muted uppercase">
              <tr>
                <th className="px-4 py-3">Lô hàng & Phòng</th>
                <th className="px-4 py-3">Người bán & Cond</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Giá hiện tại</th>
                <th className="px-4 py-3 text-right">Lượt giá</th>
                <th className="px-4 py-3 text-right">Cọc lô / Bước giá</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {filteredLots.map((lot) => (
                <tr key={lot.lot_id} className="transition-colors hover:bg-sand/45">
                  <td className="px-4 py-3 align-middle">
                    <div className="flex items-center gap-3">
                      <div className="w-12 shrink-0 overflow-hidden rounded-lg border border-ink/10">
                        <SmartPhoto
                          src={safeImage(lot.image_url)}
                          alt={lot.title}
                          ratio="aspect-square"
                          sizes="48px"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink max-w-[260px]">
                          <span className="mr-1.5 font-mono text-xs text-rust">
                            #{lot.position}
                          </span>
                          {lot.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted max-w-[260px]">
                          {lot.room_title} · {lot.category_name}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <p className="text-xs font-medium text-ink">{lot.seller_name}</p>
                    <span className="mt-1 inline-block rounded bg-sand px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted">
                      {lot.condition_grade}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-middle">
                    <StatusPill
                      status={lot.status}
                      label={AUCTION_STATUS_LABELS[lot.status] ?? lot.status}
                    />
                  </td>
                  <td className="px-4 py-3 text-right align-middle">
                    <p className="font-mono font-bold text-ink tabular-nums">
                      {formatMoney(lot.current_bid_minor)}
                    </p>
                    <p className="font-mono text-[11px] text-muted tabular-nums">
                      Gốc {formatMoney(lot.starting_bid_minor)}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-right align-middle font-mono font-bold text-rust tabular-nums">
                    {lot.bids_count}
                  </td>
                  <td className="px-4 py-3 text-right align-middle font-mono text-xs text-muted tabular-nums">
                    <p className="font-semibold text-ink">
                      {lot.product_deposit_minor !== null
                        ? formatMoney(lot.product_deposit_minor)
                        : "10% chốt"}
                    </p>
                    <p>+{formatMoney(lot.minimum_increment_minor)}</p>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredLots.length === 0 && (
            <p className="p-6 text-center text-sm text-muted">
              Không có lô hàng đấu giá nào phù hợp bộ lọc.
            </p>
          )}
        </div>
      </section>

      {/* H²H Editorial Journal Health & Moderation Visibility (z-10) */}
      {(roleProfile === "MODERATOR" || roleProfile === "ADMIN") &&
        journalSummary.length > 0 && (
          <section className="relative z-10 rounded-2xl border border-ink/12 bg-surface/88 p-5 shadow-2xs backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen size={17} aria-hidden="true" className="text-rust" />
                <div>
                  <h2 className="font-display text-base font-semibold text-ink">
                    Giám sát Nội dung & Tương tác Tạp chí H²H ({journalSummary.length} bài)
                  </h2>
                  <p className="text-xs text-muted">
                    Theo dõi lượt xem, lượt thích và thảo luận của cộng đồng trên các bài biên tập
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {journalSummary.map((post) => (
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
                    <h3 className="line-clamp-2 font-display text-sm font-semibold text-ink">
                      {post.title}
                    </h3>
                    <div className="mt-2 flex items-center justify-between font-mono text-xs text-muted tabular-nums">
                      <span>{formatShortDateTime(post.published_at, locale)}</span>
                      <span className="inline-flex items-center gap-2.5">
                        <span className="inline-flex items-center gap-1">
                          <Eye size={12} aria-hidden="true" />
                          {post.view_count}
                        </span>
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
