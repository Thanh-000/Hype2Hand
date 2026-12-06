"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Gift, RotateCw, ShieldCheck, Sparkles } from "lucide-react";

type CardTier = "rare" | "legendary" | "secret";

const TIERS: Record<
  CardTier,
  {
    label: string;
    rate: string;
    serial: string;
    title: string;
    wish: string;
    borderClass: string;
    badgeBg: string;
    foilGradient: string;
  }
> = {
  rare: {
    label: "Rare · 25%",
    rate: "25.0%",
    serial: "H2H-R-019/64",
    title: "Bình Minh Tức Thì",
    wish: "Mỗi món đồ cũ qua tay đều mang một cơ hội sống mới trọn vẹn hơn.",
    borderClass: "border-verified/60",
    badgeBg: "bg-verified text-paper",
    foilGradient: "linear-gradient(125deg, rgba(27,127,92,0.18), rgba(255,250,240,0.42), rgba(45,49,66,0.12))",
  },
  legendary: {
    label: "Legendary · 12.5%",
    rate: "12.5%",
    serial: "H2H-L-048/64",
    title: "Ánh Dần Nở",
    wish: "Sự tinh tuyển tạo nên giá trị bền vững vượt qua mọi mùa mốt.",
    borderClass: "border-amber-300/70",
    badgeBg: "bg-rust text-paper",
    foilGradient: "linear-gradient(125deg, rgba(232,185,106,0.3), rgba(255,250,240,0.5), rgba(191,69,32,0.22))",
  },
  secret: {
    label: "Secret · 3.2%",
    rate: "3.2%",
    serial: "H2H-S-064/64",
    title: "Tái Sinh Hoàn Mỹ",
    wish: "Hiếm gặp nhất bộ 64 lá — mở khóa quyền ưu tiên chọn phòng đấu giá VIP.",
    borderClass: "border-live/80",
    badgeBg: "bg-live text-ink",
    foilGradient: "linear-gradient(125deg, rgba(255,120,79,0.34), rgba(255,248,230,0.55), rgba(27,127,92,0.3))",
  },
};

export function CollectorCard3D() {
  const [tier, setTier] = useState<CardTier>("legendary");
  const [flipped, setFlipped] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef(0);
  const disabledRef = useRef(false);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    disabledRef.current = coarse || reduced;
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const current = TIERS[tier];

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabledRef.current || e.pointerType === "touch") return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-py * 18).toFixed(2);
    const ry = (px * 18).toFixed(2);
    const gx = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const gy = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      el.style.transition = "transform 60ms ease-out";
      el.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg)`;
      if (sheenRef.current) {
        sheenRef.current.style.opacity = "1";
        sheenRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255,248,232,0.34), transparent 52%), ${current.foilGradient}`;
      }
    });
  };

  const handleLeave = () => {
    if (disabledRef.current) return;
    const el = stageRef.current;
    if (!el) return;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    el.style.transition = "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)";
    el.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
    if (sheenRef.current) {
      sheenRef.current.style.opacity = "0";
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Tier switcher */}
      <div className="mb-4 flex flex-wrap justify-center gap-1.5" role="tablist" aria-label="Xem hạng thẻ sưu tầm">
        {(Object.keys(TIERS) as CardTier[]).map((key) => {
          const active = tier === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTier(key)}
              className={`h2h-btn min-h-9 rounded-full px-3 text-[13px] font-medium ${
                active
                  ? "bg-ink text-paper"
                  : "border border-ink/15 bg-surface text-ink hover:bg-sand"
              }`}
            >
              {TIERS[key].label}
            </button>
          );
        })}
      </div>

      {/* 3D Tilt + Flip Card Container */}
      <div
        ref={stageRef}
        onPointerMove={handleMove}
        onPointerLeave={handleLeave}
        className="w-full max-w-[300px] will-change-transform"
      >
        <button
          type="button"
          onClick={() => setFlipped((prev) => !prev)}
          aria-pressed={flipped}
          aria-label={flipped ? "Lật về mặt trước thẻ sưu tầm 3D" : "Lật xem chứng nhận kiểm định mặt sau thẻ 3D"}
          className="h2h-flip-scene block aspect-[5/7] w-full text-left focus-visible:rounded-2xl"
        >
          <div className={`h2h-flip-inner ${flipped ? "is-flipped" : ""}`}>
            {/* FRONT FACE */}
            <div
              className={`h2h-flip-face relative flex flex-col justify-between overflow-hidden rounded-2xl border-2 bg-gradient-to-br from-[#242838] via-[#2D3142] to-[#1A2D28] p-5 text-paper shadow-2xl ${current.borderClass}`}
            >
              <div
                ref={sheenRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-0 mix-blend-screen transition-opacity duration-300"
              />

              <div className="relative z-10 flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-semibold tracking-wider text-amber-200/90">
                  {current.serial}
                </span>
                <span className={`rounded-full px-2.5 py-0.5 font-mono text-[12px] font-semibold ${current.badgeBg}`}>
                  {current.rate}
                </span>
              </div>

              <div className="relative z-10 my-auto flex flex-col items-center text-center">
                <div className="grid size-24 place-items-center rounded-full border border-amber-200/50 bg-paper/8 shadow-inner">
                  <div className="grid size-18 place-items-center rounded-full border border-live/60 bg-ink/80">
                    <span className="font-display text-2xl font-bold tracking-tight text-paper">
                      H²H
                    </span>
                  </div>
                </div>
                <p className="mt-4 inline-flex items-center gap-1 text-[12px] font-medium text-amber-200/90">
                  <Sparkles size={13} aria-hidden="true" /> Bộ thẻ Lucky 64 Foil
                </p>
                <h3 className="mt-1 text-xl font-semibold text-paper">{current.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-paper/80">{current.wish}</p>
              </div>

              <div className="relative z-10 flex items-center justify-between border-t border-paper/15 pt-3 text-[12px] text-paper/80">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <Gift size={13} aria-hidden="true" /> +01 Free Pass
                </span>
                <span className="inline-flex items-center gap-1 font-medium text-paper/90">
                  <RotateCw size={12} aria-hidden="true" /> Chạm để lật
                </span>
              </div>
            </div>

            {/* BACK FACE — Inspection Certificate */}
            <div className="h2h-flip-face h2h-flip-back flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-ink/20 bg-paper p-5 text-ink shadow-2xl">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-verified-ink">
                  <ShieldCheck size={15} aria-hidden="true" /> CHỨNG NHẬN HYPEVERIFIED
                </p>
                <h3 className="mt-1.5 text-lg font-semibold text-ink">Hồ sơ kiểm định 12 bước</h3>
                <p className="mt-1 text-[13px] text-muted">
                  Tất cả thẻ sưu tầm phát hành xác định bằng băm SHA-256 gắn liền mã đơn hàng thật.
                </p>
              </div>

              <ul className="my-3 space-y-2 text-[13px] text-ink">
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                  Đo kích thước & chụp ảnh cận cảnh lỗi
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                  Vệ sinh khử khuẩn UV + đóng hộp Kraft
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                  Tỷ lệ 5 hạng công khai minh bạch 100%
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 size={15} aria-hidden="true" className="shrink-0 text-verified" />
                  Bảo vệ Escrow 48h & hoàn tiền 7 ngày
                </li>
              </ul>

              <div className="flex items-center justify-between border-t border-ink/12 pt-3 font-mono text-[12px] text-muted">
                <span>SHA256 · VERIFIED</span>
                <span className="inline-flex items-center gap-1 font-sans font-medium text-rust">
                  <RotateCw size={12} aria-hidden="true" /> Lật mặt trước
                </span>
              </div>
            </div>
          </div>
        </button>
      </div>
    </div>
  );
}
