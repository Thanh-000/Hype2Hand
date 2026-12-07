"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Gavel,
  Recycle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  listAuctionRooms,
  listAuctions,
  listBlindboxes,
  listShoppingCategories,
  primePublicApiCache,
} from "@/lib/api";
import {
  formatMoney,
  mapBlindbox,
  type BlindboxViewModel,
} from "@/lib/format";
import type {
  AuctionListResponse,
  AuctionRoom,
  AuctionSummary,
  BlindboxListResponse,
  BlindboxProduct,
  ShoppingCategory,
} from "@/lib/types";
import { Blindbox3DViewer } from "@/components/three/Blindbox3DStageLoader";
import { BlindboxSpotlightCarousel } from "@/components/ui/BlindboxSpotlightCarousel";
import { CollectorCard3D } from "@/components/ui/CollectorCard3D";

function sortAndMapBlindboxes(items: BlindboxProduct[]): BlindboxViewModel[] {
  return [...items]
    .sort(
      (a, b) =>
        Number((a.randomness_disclosure?.display_order as number | undefined) ?? 999) -
        Number((b.randomness_disclosure?.display_order as number | undefined) ?? 999)
    )
    .map(mapBlindbox);
}

export interface HomeViewProps {
  journal: ReactNode;
  initialBlindboxes?: BlindboxListResponse | null;
  initialRooms?: { items: AuctionRoom[]; limit: number; offset: number } | null;
  initialAuctions?: AuctionListResponse | null;
  initialCategories?: { items: ShoppingCategory[] } | null;
}

export function HomeView({
  journal,
  initialBlindboxes,
  initialRooms,
  initialAuctions,
  initialCategories,
}: HomeViewProps) {
  const hasServerBlindboxes = Boolean(initialBlindboxes?.items?.length);
  const hasServerRooms = Boolean(initialRooms?.items?.length);
  const hasServerAuctions = Boolean(initialAuctions?.items?.length);
  const hasServerCategories = Boolean(initialCategories?.items?.length);

  const [boxes, setBoxes] = useState<BlindboxViewModel[]>(() =>
    hasServerBlindboxes ? sortAndMapBlindboxes(initialBlindboxes!.items) : []
  );
  const [rooms, setRooms] = useState<AuctionRoom[]>(() =>
    hasServerRooms ? initialRooms!.items : []
  );
  const [auctions, setAuctions] = useState<AuctionSummary[]>(() =>
    hasServerAuctions ? initialAuctions!.items : []
  );
  const [categories, setCategories] = useState<ShoppingCategory[]>(() =>
    hasServerCategories ? initialCategories!.items : []
  );
  const [loading, setLoading] = useState(!hasServerBlindboxes);

  useEffect(() => {
    // Seed client SWR cache from ISR prefetched payloads for 0ms navigation to subpages
    if (initialBlindboxes?.items?.length) {
      primePublicApiCache("/api/v1/blindboxes", initialBlindboxes, {
        limit: 20,
        offset: 0,
      });
    }
    if (initialRooms?.items?.length) {
      primePublicApiCache("/api/v1/auctions/rooms", initialRooms);
    }
    if (initialAuctions?.items?.length) {
      primePublicApiCache("/api/v1/auctions", initialAuctions, {
        limit: 8,
        offset: 0,
      });
    }
    if (initialCategories?.items?.length) {
      primePublicApiCache("/api/v1/shopping/categories", initialCategories);
    }

    if (
      hasServerBlindboxes &&
      hasServerRooms &&
      hasServerAuctions &&
      hasServerCategories
    ) {
      return;
    }

    let active = true;
    const load = async () => {
      const [bbRes, roomRes, aucRes, catRes] = await Promise.allSettled([
        hasServerBlindboxes ? Promise.resolve(null) : listBlindboxes({ limit: 20, offset: 0 }),
        hasServerRooms ? Promise.resolve(null) : listAuctionRooms(),
        hasServerAuctions ? Promise.resolve(null) : listAuctions({ limit: 8, offset: 0 }),
        hasServerCategories ? Promise.resolve(null) : listShoppingCategories(),
      ]);
      if (!active) return;
      if (bbRes.status === "fulfilled" && bbRes.value) {
        setBoxes(sortAndMapBlindboxes(bbRes.value.items));
      }
      if (roomRes.status === "fulfilled" && roomRes.value) setRooms(roomRes.value.items);
      if (aucRes.status === "fulfilled" && aucRes.value) setAuctions(aucRes.value.items);
      if (catRes.status === "fulfilled" && catRes.value) setCategories(catRes.value.items);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [
    initialBlindboxes,
    initialRooms,
    initialAuctions,
    initialCategories,
    hasServerBlindboxes,
    hasServerRooms,
    hasServerAuctions,
    hasServerCategories,
  ]);

  const liveRoom = rooms.find((r) => r.status === "live") ?? rooms[0] ?? null;
  const featuredAuction = auctions.find((a) => a.status === "live") ?? auctions[0] ?? null;
  const heroBox = boxes[0] ?? null;
  const heroBid =
    featuredAuction?.current_bid_minor ?? featuredAuction?.starting_bid_minor ?? 418_000;

  return (
    <>
      {/* Screen 1: Clean Editorial Hero (One section per screen, balanced split, <=2 buttons) */}
      <section className="mx-auto flex max-w-7xl items-center px-3 py-6 sm:px-6 sm:py-10 lg:min-h-[calc(100svh-4rem)] lg:px-8">
        <div className="grid w-full items-center gap-6 sm:gap-8 lg:grid-cols-[1fr_1.06fr] lg:gap-12">
          <div className="min-w-0 max-w-xl">
            <p className="inline-flex items-center gap-2 text-xs font-medium text-rust sm:text-sm">
              <span className="size-2 shrink-0 rounded-full bg-rust" aria-hidden="true" />
              Sàn đồ cũ kiểm định cho người trẻ tại Việt Nam
            </p>
            <h1 className="mt-3 text-2xl font-semibold leading-[1.12] tracking-tight text-ink sm:mt-4 sm:text-4xl lg:text-5xl xl:text-[3.5rem]">
              Đồ cũ tuyển chọn, mở hộp và đấu giá minh bạch.
            </h1>
            <p className="mt-3.5 text-sm leading-relaxed text-muted sm:mt-5 sm:text-lg">
              Mỗi sản phẩm đi qua 12 bước kiểm định và vệ sinh trước khi niêm phong QR. Mua Blindbox từ 299.000₫ để nhận vé vào phòng đấu giá C2C hoặc chọn trực tiếp món độc bản với bảo vệ Escrow 48 giờ.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                href="/blindbox"
                className="group h2h-btn h2h-hero-cta inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-rust px-5 text-sm font-medium text-paper hover:bg-rust-hover sm:min-h-12 sm:w-auto sm:px-6 sm:text-base"
              >
                Khám phá Blindbox{" "}
                <ArrowRight
                  size={17}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>
              <Link
                href="/auctions"
                className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-ink/25 bg-surface px-5 text-sm font-medium text-ink hover:border-ink hover:bg-sand sm:min-h-12 sm:w-auto sm:px-6 sm:text-base"
              >
                <Gavel size={16} aria-hidden="true" /> Vào phòng đấu giá
              </Link>
            </div>

            <dl className="mt-6 grid grid-cols-3 gap-2 border-t border-ink/12 pt-4 sm:mt-8 sm:gap-4 sm:pt-6">
              <div className="min-w-0">
                <dt className="text-xs text-muted sm:text-sm">Kiểm định</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-ink sm:text-base">12 bước</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted sm:text-sm">Bảo vệ tiền</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-ink sm:text-base">Escrow 48h</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-xs text-muted sm:text-sm">Hoàn tiền lỗi ẩn</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-ink sm:text-base">7 ngày</dd>
              </div>
            </dl>
          </div>

          <div className="min-w-0 space-y-3">
            <div className="overflow-hidden rounded-2xl">
              <Blindbox3DViewer
                title={heroBox?.name ?? "Blindbox Vintage Curated"}
                priceLabel={formatMoney(heroBox?.price ?? 299_000)}
                accentHex="#BF4520"
                rarityLabel="Thẻ HypeFox · Secret 3.2%"
                mascotCardImage="/images/mascot/card-secret.jpg"
                fallbackImage="/h2h-hero.png"
                fallbackAlt="Hộp Blindbox carton niêm phong kèm áo khoác denim vintage đã kiểm định"
              />
            </div>
            <Link
              href="/auctions"
              className="group h2h-obsidian h2h-card flex items-center justify-between gap-3 rounded-xl bg-ink px-3.5 py-3 text-paper shadow-md hover:bg-ink/95 sm:px-4 sm:py-3.5"
            >
              <div className="min-w-0">
                <p className="font-mono text-xs font-medium text-live sm:text-[13px]">
                  {liveRoom?.status === "live" ? "● Đang đấu giá" : "● Sắp mở phiên"} ·{" "}
                  {rooms.length > 0 ? `${rooms.length} phòng` : "C2C Auction"}
                </p>
                <p className="mt-0.5 truncate text-sm font-semibold text-paper sm:text-base">
                  {featuredAuction?.title ?? liveRoom?.title ?? "Phiên đấu giá đồ sưu tầm"}
                </p>
                <p className="mt-0.5 font-mono text-xs text-paper/80 tabular-nums sm:text-sm">
                  Giá hiện tại {formatMoney(heroBid)}
                </p>
              </div>
              <ArrowDownRight
                size={20}
                aria-hidden="true"
                className="shrink-0 text-live transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5 sm:size-[22px]"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Screen 2: Curated Blindbox Collection */}
      <section className="border-t border-ink/10 bg-surface/45 py-10 backdrop-blur-[2px] sm:py-16">
        <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3 sm:mb-8 sm:gap-4">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-rust sm:text-sm">Cửa hàng B2C</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
                Blindbox đồ cũ tuyển chọn
              </h2>
              <p className="mt-1.5 text-sm text-muted sm:mt-2 sm:text-base">
                Công khai tỷ lệ vật phẩm 100%, lọc đúng cỡ áo và tặng kèm 01 Free Session Pass vào phòng đấu giá.
              </p>
            </div>
            <Link
              href="/blindbox"
              className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-rust underline-offset-4 hover:underline sm:min-h-11 sm:text-base"
            >
              Xem tất cả Blindbox <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-5" aria-busy="true">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="overflow-hidden rounded-xl border border-ink/10 bg-surface/80 p-3 sm:p-4">
                  <div className="h2h-skeleton aspect-[4/3] rounded-lg" />
                  <div className="h2h-skeleton mt-3 h-4 w-3/4 rounded" />
                  <div className="h2h-skeleton mt-2 h-3.5 w-1/2 rounded" />
                </div>
              ))}
            </div>
          ) : (
            <BlindboxSpotlightCarousel boxes={boxes.slice(0, 5)} mode="link" />
          )}
        </div>
      </section>

      {/* Screen 3: Live Auctions & Direct Secondhand Categories */}
      <section className="mx-auto max-w-7xl px-3 py-10 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="min-w-0">
            <p className="text-xs font-medium text-rust sm:text-sm">Sàn đấu giá C2C</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Phòng đấu giá theo lô tuần tự
            </h2>
            <p className="mt-1.5 text-sm text-muted sm:mt-2 sm:text-base">
              Định giá minh bạch cho món sưu tầm hiếm với cọc hoàn 100% khi không thắng và bảo vệ Escrow 48 giờ.
            </p>
            <div className="mt-5 space-y-2.5 sm:mt-6 sm:space-y-3">
              {(rooms.length ? rooms.slice(0, 3) : []).map((r) => (
                <Link
                  key={r.room_id}
                  href={`/auctions?room=${encodeURIComponent(r.room_id)}`}
                  className="h2h-card flex items-center justify-between gap-3 rounded-xl border border-paper/70 bg-surface/82 p-3.5 shadow-xs backdrop-blur-md sm:gap-4 sm:p-4"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium sm:text-[13px] ${
                        r.status === "live" ? "text-rust" : "text-muted"
                      }`}
                    >
                      <span
                        className={`size-2 shrink-0 rounded-full ${
                          r.status === "live" ? "bg-rust" : "bg-muted/50"
                        }`}
                        aria-hidden="true"
                      />
                      {r.status === "live" ? "Đang diễn ra" : "Sắp mở"} · {r.lot_count ?? 4} lô
                    </span>
                    <h3 className="mt-1 truncate text-sm font-semibold text-ink sm:text-base">{r.title}</h3>
                    <p className="mt-0.5 text-xs text-muted sm:text-sm">
                      Cọc vào phòng:{" "}
                      <span className="font-mono font-medium text-ink tabular-nums">
                        {formatMoney(r.entry_deposit_minor)}
                      </span>{" "}
                      hoặc dùng vé miễn phí
                    </p>
                  </div>
                  <ArrowRight size={17} aria-hidden="true" className="shrink-0 text-rust" />
                </Link>
              ))}
              {!loading && rooms.length === 0 && (
                <p className="rounded-xl border border-ink/12 bg-surface p-4 text-sm text-muted sm:text-base">
                  Các phiên đấu giá tiếp theo đang được chuẩn bị.
                </p>
              )}
            </div>
            <Link
              href="/auctions"
              className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-rust underline-offset-4 hover:underline sm:mt-5 sm:min-h-11 sm:text-base"
            >
              Mở toàn bộ sàn đấu giá <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium text-rust sm:text-sm">Mua trực tiếp</p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Sàn đồ cũ theo danh mục
            </h2>
            <p className="mt-1.5 text-sm text-muted sm:mt-2 sm:text-base">
              Hơn 200 sản phẩm chọn lọc, công khai ảnh lỗi thực tế và đánh giá từ người mua đã xác thực.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-2.5 min-[360px]:grid-cols-2 sm:mt-6 sm:gap-3">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/marketplace?category=${encodeURIComponent(cat.slug)}`}
                  className="h2h-card flex items-center justify-between gap-2.5 rounded-xl border border-paper/70 bg-surface/82 p-3 shadow-xs backdrop-blur-md sm:gap-3 sm:p-4"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-ink sm:text-base">{cat.name}</h3>
                    <p className="mt-0.5 font-mono text-xs text-muted tabular-nums sm:text-sm">
                      {cat.product_count} sản phẩm
                    </p>
                  </div>
                  <Sparkles size={15} aria-hidden="true" className="shrink-0 text-rust sm:size-[17px]" />
                </Link>
              ))}
            </div>
            <Link
              href="/marketplace"
              className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-rust underline-offset-4 hover:underline sm:mt-5 sm:min-h-11 sm:text-base"
            >
              Khám phá toàn bộ sàn đồ cũ <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Screen 4: Circular Re-commerce Loop + Interactive 3D Collector Card */}
      <section className="border-y border-ink/10 bg-surface/45 py-10 backdrop-blur-[2px] sm:py-16">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-3 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:gap-10 lg:px-8">
          <div className="min-w-0 max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-medium text-verified-ink sm:text-sm">
              <Recycle size={16} aria-hidden="true" className="shrink-0" /> Vòng đời tuần hoàn & Thẻ sưu tầm xác thực
            </span>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl lg:text-4xl">
              Mở hộp chưa hợp gu? Đăng bán lại ngay trong một chạm.
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-muted sm:mt-3 sm:text-base">
              Mỗi hộp Blindbox đi kèm 01 thẻ Lucky 64 phát hành xác định theo mã đơn hàng và 01 vé vào phòng đấu giá miễn phí. Bạn cũng có thể chuyển thẳng món đồ sang sàn C2C với nhãn kiểm định Hype2Hand Curated và hỗ trợ khấu trừ thuế tự động theo Nghị định 117/2025/NĐ-CP.
            </p>
            <div className="mt-5 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3">
              <Link
                href="/account"
                className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-paper hover:bg-ink/90 sm:min-h-12 sm:w-auto sm:px-6 sm:text-base"
              >
                Mở ví & Đăng bán C2C <ArrowRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/policies"
                className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-ink/20 bg-surface px-5 text-sm font-medium text-ink hover:bg-paper sm:min-h-12 sm:w-auto sm:text-base"
              >
                <ShieldCheck size={16} aria-hidden="true" /> Xem chính sách Escrow
              </Link>
            </div>
          </div>

          <div className="flex max-w-full justify-center overflow-hidden">
            <CollectorCard3D />
          </div>
        </div>
      </section>

      {/* Screen 5: Live 5-Post Journal */}
      {journal}
    </>
  );
}
