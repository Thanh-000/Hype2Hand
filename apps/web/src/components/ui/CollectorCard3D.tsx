"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Gift, RotateCw, ShieldCheck, Sparkles, Star } from "lucide-react";

type CardTier = "normal" | "rare" | "legendary" | "ultra" | "secret";

const TIERS: Record<
  CardTier,
  {
    shortLabel: string;
    label: string;
    rate: string;
    stars: number;
    serial: string;
    title: string;
    role: string;
    image: string;
    frameGradient: string;
    badgeBg: string;
    foilOpacity: number;
    glareTint: string;
  }
> = {
  normal: {
    shortLabel: "Normal",
    label: "Normal · 50%",
    rate: "50%",
    stars: 1,
    serial: "H2H-N-008/64",
    title: "Cáo Kiểm Định",
    role: "Kính lúp 12 bước · Hộp Kraft chuẩn",
    image: "/images/mascot/card-normal.jpg",
    frameGradient: "from-[#E5D7C3] via-[#FAF6EF] to-[#C8B296]",
    badgeBg: "bg-ink text-paper",
    foilOpacity: 0.22,
    glareTint: "rgba(255, 248, 232, 0.34)",
  },
  rare: {
    shortLabel: "Rare",
    label: "Rare · 25%",
    rate: "25%",
    stars: 2,
    serial: "H2H-R-019/64",
    title: "Cáo Nhiếp Ảnh 35mm",
    role: "Áo Denim Vintage · Máy film cổ điển",
    image: "/images/mascot/card-rare.jpg",
    frameGradient: "from-[#1B7F5C] via-[#9EE6C7] to-[#145D45]",
    badgeBg: "bg-verified text-paper",
    foilOpacity: 0.38,
    glareTint: "rgba(154, 240, 206, 0.42)",
  },
  legendary: {
    shortLabel: "Legendary",
    label: "Legendary · 12.5%",
    rate: "12.5%",
    stars: 3,
    serial: "H2H-L-048/64",
    title: "Cáo Đấu Giá Vinyl",
    role: "Búa gõ phiên C2C · Bomber di sản",
    image: "/images/mascot/card-legendary.jpg",
    frameGradient: "from-[#E8B96A] via-[#FF9966] to-[#BF4520]",
    badgeBg: "bg-rust text-paper",
    foilOpacity: 0.48,
    glareTint: "rgba(255, 212, 148, 0.48)",
  },
  ultra: {
    shortLabel: "Ultra",
    label: "Ultra · 9.3%",
    rate: "9.3%",
    stars: 4,
    serial: "H2H-U-059/64",
    title: "Cáo Lưu Trữ Di Sản",
    role: "Vòng lăng kính · Kho báu sưu tầm",
    image: "/images/mascot/card-ultra.jpg",
    frameGradient: "from-[#7DD3C0] via-[#F2D399] to-[#2D3142]",
    badgeBg: "bg-[#1B2338] text-amber-200",
    foilOpacity: 0.56,
    glareTint: "rgba(182, 232, 234, 0.5)",
  },
  secret: {
    shortLabel: "Secret",
    label: "Secret · 3.2%",
    rate: "3.2%",
    stars: 5,
    serial: "H2H-S-064/64",
    title: "Vua Mở Hộp H²H",
    role: "Áo choàng ngọc trai · Vương miện Secret",
    image: "/images/mascot/card-secret.jpg",
    frameGradient: "from-[#FF784F] via-[#FFE5A8] to-[#1B7F5C]",
    badgeBg: "bg-live text-ink",
    foilOpacity: 0.68,
    glareTint: "rgba(255, 240, 200, 0.58)",
  },
};

const TIER_ORDER: CardTier[] = ["normal", "rare", "legendary", "ultra", "secret"];

export function CollectorCard3D({ defaultTier = "secret" }: { defaultTier?: CardTier }) {
  const [tier, setTier] = useState<CardTier>(defaultTier);
  const [flipped, setFlipped] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const prismRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef(0);
  const disabledRef = useRef(false);

  useEffect(() => {
    const coarseMql = window.matchMedia("(pointer: coarse)");
    const reducedMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncDisabled = () => {
      disabledRef.current = coarseMql.matches || reducedMql.matches;
      if (disabledRef.current) {
        rectRef.current = null;
      }
    };
    syncDisabled();
    coarseMql.addEventListener("change", syncDisabled);
    reducedMql.addEventListener("change", syncDisabled);
    return () => {
      coarseMql.removeEventListener("change", syncDisabled);
      reducedMql.removeEventListener("change", syncDisabled);
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const current = TIERS[tier];

  const handleEnter = () => {
    if (disabledRef.current) return;
    const el = stageRef.current;
    if (el) {
      rectRef.current = el.getBoundingClientRect();
    }
  };

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabledRef.current || e.pointerType === "touch") return;
    const el = stageRef.current;
    if (!el) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-py * 20).toFixed(2);
    const ry = (px * 20).toFixed(2);
    const gx = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const gy = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = 0;
      el.style.transition = "transform 60ms ease-out";
      el.style.transform = `perspective(1050px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (glareRef.current) {
        glareRef.current.style.opacity = "1";
        glareRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, ${current.glareTint}, transparent 54%)`;
      }
      if (prismRef.current) {
        prismRef.current.style.opacity = String(current.foilOpacity);
        prismRef.current.style.backgroundPosition = `${gx}% ${gy}%`;
      }
    });
  };

  const handleLeave = () => {
    rectRef.current = null;
    if (disabledRef.current) return;
    const el = stageRef.current;
    if (!el) return;
    if (rafRef.current) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    el.style.transition = "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)";
    el.style.transform = "perspective(1050px) rotateX(0deg) rotateY(0deg)";
    if (glareRef.current) glareRef.current.style.opacity = "0";
    if (prismRef.current) prismRef.current.style.opacity = String(current.foilOpacity * 0.45);
  };

  return (
    <div className="flex w-full flex-col items-center">
      {/* 5-Rarity Pill Switcher */}
      <div
        className="mb-4 flex flex-wrap justify-center gap-1.5"
        role="tablist"
        aria-label="Chọn 1 trong 5 hạng thẻ linh vật HypeFox"
      >
        {TIER_ORDER.map((key) => {
          const active = tier === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setTier(key);
                setFlipped(false);
              }}
              className={`h2h-btn min-h-9 rounded-full px-3 text-[12px] font-semibold sm:text-[13px] ${
                active
                  ? "bg-ink text-paper shadow-md"
                  : "border border-ink/15 bg-surface/90 text-ink hover:bg-sand"
              }`}
            >
              {TIERS[key].label}
            </button>
          );
        })}
      </div>

      {/* 3D Tilt + Holographic Full-Art Trading Card */}
      <div
        ref={stageRef}
        onPointerEnter={handleEnter}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className="w-full max-w-[312px] will-change-transform"
      >
        <button
          type="button"
          onClick={() => setFlipped((prev) => !prev)}
          aria-pressed={flipped}
          aria-label={
            flipped
              ? "Lật về mặt trước thẻ sưu tầm 3D"
              : "Lật xem chứng nhận kiểm định mặt sau thẻ 3D"
          }
          className="h2h-flip-scene block aspect-[3/4] w-full text-left focus-visible:rounded-[22px]"
        >
          <div className={`h2h-flip-inner ${flipped ? "is-flipped" : ""}`}>
            {/* FRONT FACE — Metallic Beveled Frame + Full-Art Chibi Mascot + Hologram Foil */}
            <div
              className={`h2h-flip-face rounded-[22px] bg-gradient-to-br p-[4px] shadow-[0_24px_48px_-16px_rgba(45,49,66,0.42)] ${current.frameGradient}`}
            >
              <div className="h2h-photo-overlay relative h-full w-full overflow-hidden rounded-[18px] bg-[#1B1E2B]">
                {/* Full-bleed Chibi HypeFox Artwork */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={current.image}
                  alt={`Thẻ sưu tầm linh vật HypeFox hạng ${current.shortLabel}: ${current.title}`}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                  draggable={false}
                />

                {/* Animated Prismatic Hologram Foil Layer */}
                <div
                  ref={prismRef}
                  aria-hidden="true"
                  style={{ opacity: current.foilOpacity * 0.45 }}
                  className="h2h-foil-prism pointer-events-none absolute inset-0 transition-opacity duration-300"
                />

                {/* Specular Spotlight Glare */}
                <div
                  ref={glareRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen transition-opacity duration-300"
                />

                {/* Top Floating Compact Metadata Bar */}
                <div className="absolute top-2.5 right-2.5 left-2.5 z-10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-ink/82 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-200 backdrop-blur-xs">
                    <Sparkles size={11} aria-hidden="true" />
                    {current.serial}
                  </span>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold shadow-sm ${current.badgeBg}`}
                  >
                    {Array.from({ length: current.stars }).map((_, i) => (
                      <Star key={i} size={10} aria-hidden="true" className="fill-current" />
                    ))}
                    <span className="ml-1">{current.rate}</span>
                  </span>
                </div>

                {/* Bottom Sleek Frosted Nameplate */}
                <div className="absolute right-2.5 bottom-2.5 left-2.5 z-10 rounded-xl border border-paper/20 bg-ink/84 p-3 text-paper backdrop-blur-md">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-base font-bold leading-tight text-paper">
                        {current.title}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-paper/78">{current.role}</p>
                    </div>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-verified/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-paper">
                      <Gift size={11} aria-hidden="true" /> +1 Vé
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between border-t border-paper/15 pt-1.5 text-[11px] text-paper/75">
                    <span className="font-mono text-amber-200/90">HYPEFOX · SERIES 64</span>
                    <span className="inline-flex items-center gap-1 font-medium text-paper">
                      <RotateCw size={11} aria-hidden="true" /> Chạm để lật
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* BACK FACE — Engraved HypeVerified Foil Certificate */}
            <div
              className={`h2h-flip-face h2h-flip-back rounded-[22px] bg-gradient-to-br p-[4px] shadow-[0_24px_48px_-16px_rgba(45,49,66,0.42)] ${current.frameGradient}`}
            >
              <div className="h2h-holo-stage flex h-full w-full flex-col justify-between overflow-hidden rounded-[18px] p-5 text-ink">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="inline-flex items-center gap-1.5 text-[12px] font-bold text-verified-ink">
                      <ShieldCheck size={15} aria-hidden="true" /> CHỨNG NHẬN HYPEVERIFIED
                    </p>
                    <span className="rounded-full bg-ink px-2 py-0.5 font-mono text-[11px] font-semibold text-paper">
                      {current.shortLabel.toUpperCase()}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-ink/10 bg-surface/80 p-2.5">
                    <div className="size-12 shrink-0 overflow-hidden rounded-lg border border-ink/15">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={current.image}
                        alt={current.title}
                        loading="lazy"
                        decoding="async"
                        className="h-full w-full object-cover"
                        draggable={false}
                      />
                    </div>
                    <div className="min-w-0">
                      <h3 className="truncate text-base font-bold text-ink">{current.title}</h3>
                      <p className="font-mono text-[12px] text-rust">{current.serial} · {current.rate}</p>
                    </div>
                  </div>
                </div>

                <ul className="my-2 space-y-2 text-[13px] text-ink">
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                    Hồ sơ kiểm định 12 bước & ảnh cận cảnh
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                    Vệ sinh khử khuẩn UV + niêm phong Kraft
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                    Phân bổ ngẫu nhiên xác định bằng SHA-256
                  </li>
                  <li className="flex items-center gap-2">
                    <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                    Bảo vệ Escrow 48h & hoàn tiền 7 ngày
                  </li>
                </ul>

                <div className="flex items-center justify-between border-t border-ink/12 pt-3 font-mono text-[12px] text-muted">
                  <span>SHA256 · VERIFIED</span>
                  <span className="inline-flex items-center gap-1 font-sans font-semibold text-rust">
                    <RotateCw size={12} aria-hidden="true" /> Lật mặt trước
                  </span>
                </div>
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
