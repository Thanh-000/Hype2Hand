"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  Gavel,
  Gift,
  Recycle,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  listAuctionRooms,
  listAuctions,
  listBlindboxes,
  listShoppingCategories,
} from "@/lib/api";
import {
  formatMoney,
  mapBlindbox,
  type BlindboxViewModel,
} from "@/lib/format";
import type { AuctionRoom, AuctionSummary, ShoppingCategory } from "@/lib/types";
import { SmartPhoto } from "@/components/BrandMark";
import { Blindbox3DViewer } from "@/components/three/Blindbox3DStageLoader";
import { CollectorCard3D } from "@/components/ui/CollectorCard3D";
import { TiltSurface } from "@/components/ui/TiltSurface";

export function HomeView({ journal }: { journal: ReactNode }) {
  const [boxes, setBoxes] = useState<BlindboxViewModel[]>([]);
  const [rooms, setRooms] = useState<AuctionRoom[]>([]);
  const [auctions, setAuctions] = useState<AuctionSummary[]>([]);
  const [categories, setCategories] = useState<ShoppingCategory[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const load = async () => {
      const [bbRes, roomRes, aucRes, catRes] = await Promise.allSettled([
        listBlindboxes({ limit: 20, offset: 0 }),
        listAuctionRooms(),
        listAuctions({ limit: 8, offset: 0 }),
        listShoppingCategories(),
      ]);
      if (!active) return;
      if (bbRes.status === "fulfilled") {
        const sorted = [...bbRes.value.items].sort(
          (a, b) =>
            Number((a.randomness_disclosure?.display_order as number | undefined) ?? 999) -
            Number((b.randomness_disclosure?.display_order as number | undefined) ?? 999)
        );
        setBoxes(sorted.map(mapBlindbox));
      }
      if (roomRes.status === "fulfilled") setRooms(roomRes.value.items);
      if (aucRes.status === "fulfilled") setAuctions(aucRes.value.items);
      if (catRes.status === "fulfilled") setCategories(catRes.value.items);
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const liveRoom = rooms.find((r) => r.status === "live") ?? rooms[0] ?? null;
  const featuredAuction = auctions.find((a) => a.status === "live") ?? auctions[0] ?? null;
  const heroBox = boxes[0] ?? null;
  const heroBid =
    featuredAuction?.current_bid_minor ?? featuredAuction?.starting_bid_minor ?? 418_000;

  return (
    <>
      {/* Screen 1: Clean Editorial Hero (One section per screen, balanced split, <=2 buttons) */}
      <section className="h2h-enter mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl items-center px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid w-full items-center gap-8 lg:grid-cols-[1fr_1.06fr] lg:gap-12">
          <div className="max-w-xl">
            <p className="inline-flex items-center gap-2 text-sm font-medium text-rust">
              <span className="size-2 rounded-full bg-rust" aria-hidden="true" />
              Sàn đồ cũ kiểm định cho người trẻ tại Việt Nam
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
              Đồ cũ tuyển chọn, mở hộp và đấu giá minh bạch.
            </h1>
            <p className="mt-5 text-base leading-relaxed text-muted sm:text-lg">
              Mỗi sản phẩm đi qua 12 bước kiểm định và vệ sinh trước khi niêm phong QR. Mua Blindbox từ 299.000₫ để nhận vé vào phòng đấu giá C2C hoặc chọn trực tiếp món độc bản với bảo vệ Escrow 48 giờ.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/blindbox"
                className="group h2h-btn h2h-hero-cta inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-rust px-6 text-base font-medium text-paper hover:bg-rust-hover"
              >
                Khám phá Blindbox{" "}
                <ArrowRight
                  size={18}
                  aria-hidden="true"
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </Link>
              <Link
                href="/auctions"
                className="h2h-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-ink/25 bg-surface px-6 text-base font-medium text-ink hover:border-ink hover:bg-sand"
              >
                <Gavel size={17} aria-hidden="true" /> Vào phòng đấu giá
              </Link>
            </div>

            <dl className="mt-8 grid grid-cols-3 gap-4 border-t border-ink/12 pt-6">
              <div>
                <dt className="text-sm text-muted">Kiểm định</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-ink">12 bước</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Bảo vệ tiền</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-ink">Escrow 48h</dd>
              </div>
              <div>
                <dt className="text-sm text-muted">Hoàn tiền lỗi ẩn</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-ink">7 ngày</dd>
              </div>
            </dl>
          </div>

          <div className="space-y-3">
            <Blindbox3DViewer
              title={heroBox?.name ?? "Blindbox Vintage Curated"}
              priceLabel={formatMoney(heroBox?.price ?? 299_000)}
              accentHex="#BF4520"
              rarityLabel="Thẻ HypeFox · Secret 3.2%"
              mascotCardImage="/images/mascot/card-secret.jpg"
              fallbackImage="/h2h-hero.png"
              fallbackAlt="Hộp Blindbox carton niêm phong kèm áo khoác denim vintage đã kiểm định"
            />
            <Link
              href="/auctions"
              className="group h2h-card flex items-center justify-between gap-3 rounded-xl bg-ink px-4 py-3.5 text-paper shadow-md hover:bg-ink/95"
            >
              <div className="min-w-0">
                <p className="font-mono text-[13px] font-medium text-live">
                  {liveRoom?.status === "live" ? "● Đang đấu giá" : "● Sắp mở phiên"} ·{" "}
                  {rooms.length > 0 ? `${rooms.length} phòng` : "C2C Auction"}
                </p>
                <p className="mt-0.5 truncate text-base font-semibold text-paper">
                  {featuredAuction?.title ?? liveRoom?.title ?? "Phiên đấu giá đồ sưu tầm"}
                </p>
                <p className="mt-0.5 font-mono text-sm text-paper/80 tabular-nums">
                  Giá hiện tại {formatMoney(heroBid)}
                </p>
              </div>
              <ArrowDownRight
                size={22}
                aria-hidden="true"
                className="shrink-0 text-live transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
              />
            </Link>
          </div>
        </div>
      </section>

      {/* Screen 2: Curated Blindbox Collection */}
      <section className="border-t border-ink/10 bg-surface/45 py-16 backdrop-blur-[2px]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-rust">Cửa hàng B2C</p>
              <h2 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                Blindbox đồ cũ tuyển chọn
              </h2>
              <p className="mt-2 text-base text-muted">
                Công khai tỷ lệ vật phẩm 100%, lọc đúng cỡ áo và tặng kèm 01 Free Session Pass vào phòng đấu giá.
              </p>
            </div>
            <Link
              href="/blindbox"
              className="inline-flex min-h-11 items-center gap-1.5 text-base font-medium text-rust underline-offset-4 hover:underline"
            >
              Xem tất cả Blindbox <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5" aria-busy="true">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="overflow-hidden rounded-xl border border-ink/10 bg-surface p-4">
                  <div className="aspect-[4/3] animate-pulse rounded-lg bg-sand" />
                  <div className="mt-4 h-5 w-3/4 animate-pulse rounded bg-sand" />
                  <div className="mt-2 h-4 w-1/2 animate-pulse rounded bg-sand" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-5">
              {boxes.slice(0, 5).map((item) => (
                <TiltSurface key={item.id} maxTilt={4.5} className="rounded-xl">
                  <Link
                    href={`/blindbox?box=${encodeURIComponent(item.id)}`}
                    className="group h2h-card flex h-full flex-col overflow-hidden rounded-xl border border-paper/70 bg-surface/82 shadow-xs backdrop-blur-md"
                  >
                    <SmartPhoto
                      src={item.image}
                      alt={item.name}
                      ratio="aspect-[4/3]"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 20vw"
                      zoomOnHover
                    />
                    <div className="flex flex-1 flex-col p-4">
                      <span className="inline-flex w-fit items-center gap-1 rounded-full bg-verified-soft px-2.5 py-0.5 text-[13px] font-medium text-verified-ink">
                        <Gift size={13} aria-hidden="true" /> +01 vé đấu giá
                      </span>
                      <h3 className="mt-2.5 text-base font-semibold leading-snug text-ink">
                        {item.name}
                      </h3>
                      <p className="mt-1 font-mono text-base font-semibold text-rust tabular-nums">
                        {formatMoney(item.price)}
                      </p>
                      <p className="mt-auto pt-3 text-sm text-muted">
                        Còn <span className="font-mono font-medium text-ink">{item.stock}</span> hộp
                      </p>
                    </div>
                  </Link>
                </TiltSurface>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Screen 3: Live Auctions & Direct Secondhand Categories */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-2">
          <div className="min-w-0">
            <p className="text-sm font-medium text-rust">Sàn đấu giá C2C</p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-ink">
              Phòng đấu giá theo lô tuần tự
            </h2>
            <p className="mt-2 text-base text-muted">
              Định giá minh bạch cho món sưu tầm hiếm với cọc hoàn 100% khi không thắng và bảo vệ Escrow 48 giờ.
            </p>
            <div className="mt-6 space-y-3">
              {(rooms.length ? rooms.slice(0, 3) : []).map((r) => (
                <Link
                  key={r.room_id}
                  href={`/auctions?room=${encodeURIComponent(r.room_id)}`}
                  className="h2h-card flex items-center justify-between gap-4 rounded-xl border border-paper/70 bg-surface/82 p-4 shadow-xs backdrop-blur-md"
                >
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                        r.status === "live" ? "text-rust" : "text-muted"
                      }`}
                    >
                      <span
                        className={`size-2 rounded-full ${
                          r.status === "live" ? "bg-rust" : "bg-muted/50"
                        }`}
                        aria-hidden="true"
                      />
                      {r.status === "live" ? "Đang diễn ra" : "Sắp mở"} · {r.lot_count ?? 4} lô
                    </span>
                    <h3 className="mt-1 truncate text-base font-semibold text-ink">{r.title}</h3>
                    <p className="mt-0.5 text-sm text-muted">
                      Cọc vào phòng:{" "}
                      <span className="font-mono font-medium text-ink tabular-nums">
                        {formatMoney(r.entry_deposit_minor)}
                      </span>{" "}
                      hoặc dùng vé miễn phí
                    </p>
                  </div>
                  <ArrowRight size={18} aria-hidden="true" className="shrink-0 text-rust" />
                </Link>
              ))}
              {!loading && rooms.length === 0 && (
                <p className="rounded-xl border border-ink/12 bg-surface p-4 text-base text-muted">
                  Các phiên đấu giá tiếp theo đang được chuẩn bị.
                </p>
              )}
            </div>
            <Link
              href="/auctions"
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-base font-medium text-rust underline-offset-4 hover:underline"
            >
              Mở toàn bộ sàn đấu giá <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>

          <div className="min-w-0">
            <p className="text-sm font-medium text-rust">Mua trực tiếp</p>
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-ink">
              Sàn đồ cũ theo danh mục
            </h2>
            <p className="mt-2 text-base text-muted">
              Hơn 200 sản phẩm chọn lọc, công khai ảnh lỗi thực tế và đánh giá từ người mua đã xác thực.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/marketplace?category=${encodeURIComponent(cat.slug)}`}
                  className="h2h-card flex items-center justify-between gap-3 rounded-xl border border-paper/70 bg-surface/82 p-4 shadow-xs backdrop-blur-md"
                >
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-ink">{cat.name}</h3>
                    <p className="mt-0.5 font-mono text-sm text-muted tabular-nums">
                      {cat.product_count} sản phẩm
                    </p>
                  </div>
                  <Sparkles size={17} aria-hidden="true" className="shrink-0 text-rust" />
                </Link>
              ))}
            </div>
            <Link
              href="/marketplace"
              className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-base font-medium text-rust underline-offset-4 hover:underline"
            >
              Khám phá toàn bộ sàn đồ cũ <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Screen 4: Circular Re-commerce Loop + Interactive 3D Collector Card */}
      <section className="border-y border-ink/10 bg-surface/45 py-16 backdrop-blur-[2px]">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:px-8">
          <div className="min-w-0 max-w-2xl">
            <span className="inline-flex items-center gap-2 text-sm font-medium text-verified-ink">
              <Recycle size={17} aria-hidden="true" /> Vòng đời tuần hoàn & Thẻ sưu tầm xác thực
            </span>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Mở hộp chưa hợp gu? Đăng bán lại ngay trong một chạm.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Mỗi hộp Blindbox đi kèm 01 thẻ Lucky 64 phát hành xác định theo mã đơn hàng và 01 vé vào phòng đấu giá miễn phí. Bạn cũng có thể chuyển thẳng món đồ sang sàn C2C với nhãn kiểm định Hype2Hand Curated và hỗ trợ khấu trừ thuế tự động theo Nghị định 117/2025/NĐ-CP.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/account"
                className="h2h-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-ink px-6 text-base font-medium text-paper hover:bg-ink/90"
              >
                Mở ví & Đăng bán C2C <ArrowRight size={17} aria-hidden="true" />
              </Link>
              <Link
                href="/policies"
                className="h2h-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-ink/20 bg-surface px-5 text-base font-medium text-ink hover:bg-paper"
              >
                <ShieldCheck size={17} aria-hidden="true" /> Xem chính sách Escrow
              </Link>
            </div>
          </div>

          <div className="flex justify-center">
            <CollectorCard3D />
          </div>
        </div>
      </section>

      {/* Screen 5: Live 5-Post Journal */}
      {journal}
    </>
  );
}
