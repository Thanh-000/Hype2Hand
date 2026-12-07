"use client";

import Image from "next/image";
import { startTransition, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gavel,
  Layers,
  ShieldCheck,
  Sparkles,
  Ticket,
} from "lucide-react";
import { formatMoney } from "@/lib/format";
import type { AuctionRoom } from "@/lib/types";

interface AuctionRingCarousel3DProps {
  rooms: AuctionRoom[];
  initialRoomId?: string;
  passes: number;
  onEnterRoom: (roomId: string) => void;
}

const ROOM_CURATION_META = [
  {
    image: "/images/auction-hero-lot.png",
    theme: "Gốm & Di sản",
    tagline: "Cổ vật gốm men lam, trang sức bạc & đồ sưu tầm độc bản",
  },
  {
    image: "/images/auction-camera.png",
    theme: "Máy ảnh Film 35mm",
    tagline: "Body máy ảnh cơ, ống kính vintage & phụ kiện nhiếp ảnh",
  },
  {
    image: "/images/auction-handheld.png",
    theme: "Handheld & Retro Tech",
    tagline: "Máy chơi game cầm tay, bàn phím cơ & thiết bị âm thanh cổ",
  },
  {
    image: "/images/collection-sneakers.png",
    theme: "Sneaker & Streetwear",
    tagline: "Giày sneaker cổ điển, áo khoác vintage đã vệ sinh khử khuẩn UV",
  },
  {
    image: "/images/collection-accessories.png",
    theme: "Đồng hồ & Phụ kiện",
    tagline: "Đồng hồ kim cổ điển, kính gọng và túi da kiểm định 12 bước",
  },
];

// Fixed auto-spin speed: 1.5x relative to original 14 deg/s = 21 deg/s (non-configurable by user)
const AUTO_SPIN_DEG_PER_SEC = 14 * 1.5;

interface RingSlot {
  slotIndex: number;
  roomIndex: number;
  room: AuctionRoom;
  key: string;
}

/**
 * Silky 60fps 3D Cylindrical Auction Ring Carousel:
 * - Pre-blurred GPU-composited frosted-glass product backdrop (zero per-frame blur repaints).
 * - Pure transform + opacity GPU animation loop (zero per-frame filter/backdrop-filter stalls).
 * - Fixed 1.5x smooth continuous auto-spin with eased velocity transitions on hover/drag/select.
 * - Full user interaction: drag to steer, click arrows/tabs/flanking cards to focus, click CTA to enter.
 */
export function AuctionRingCarousel3D({
  rooms,
  initialRoomId,
  passes,
  onEnterRoom,
}: AuctionRingCarousel3DProps) {
  const slots: RingSlot[] = useMemo(() => {
    if (rooms.length === 0) return [];
    const targetSlots = rooms.length < 8 ? Math.max(rooms.length * 2, 10) : rooms.length;
    return Array.from({ length: targetSlots }, (_, slotIndex) => {
      const roomIndex = slotIndex % rooms.length;
      const room = rooms[roomIndex];
      return {
        slotIndex,
        roomIndex,
        room,
        key: `${room.room_id}-slot-${slotIndex}`,
      };
    });
  }, [rooms]);

  const slotCount = Math.max(slots.length, 1);
  const stepDeg = 360 / slotCount;

  const initialRoomIdx = Math.max(
    0,
    rooms.findIndex((r) => r.room_id === initialRoomId)
  );
  const [activeSlot, setActiveSlot] = useState(initialRoomIdx);

  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const angleRef = useRef(-initialRoomIdx * stepDeg);
  const manualTargetRef = useRef<number | null>(null);
  const spinRateRef = useRef(-AUTO_SPIN_DEG_PER_SEC);
  const draggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const hoverPausedRef = useRef(false);
  const holdRemainingRef = useRef(0);
  const lastXRef = useRef(0);
  const flickVelRef = useRef(0);
  const radiusRef = useRef(440);
  const activeSlotRef = useRef(activeSlot);
  const wakeLoopRef = useRef<(() => void) | null>(null);
  activeSlotRef.current = activeSlot;

  useEffect(() => {
    const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = motionMql.matches;
    const stageEl = stageRef.current;

    let inViewport = true;
    let tabVisible = !document.hidden;
    let rafId = 0;
    let lastTime = performance.now();
    let lastRenderAt = 0;

    const applyCardLayout = () => {
      const radius = radiusRef.current;
      const curAngle = angleRef.current;
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(0,0,-${radius}px) rotateX(-3.5deg) rotateY(${curAngle.toFixed(3)}deg)`;
      }

      let bestSlot = 0;
      let bestCos = -2;
      for (let i = 0; i < slotCount; i++) {
        const cardAngleDeg = i * stepDeg + curAngle;
        const rad = (cardAngleDeg * Math.PI) / 180;
        const cosVal = Math.cos(rad);
        if (cosVal > bestCos) {
          bestCos = cosVal;
          bestSlot = i;
        }

        const el = cardRefs.current[i];
        if (!el) continue;

        const depth = (cosVal + 1) * 0.5;
        const opacity =
          cosVal > 0.15
            ? 0.78 + ((cosVal - 0.15) / 0.85) * 0.22
            : cosVal > -0.25
            ? 0.36 + ((cosVal + 0.25) / 0.4) * 0.42
            : 0.14 + ((cosVal + 1) / 0.75) * 0.22;

        const scale = 0.9 + depth * 0.1;
        el.style.transform = `rotateY(${(i * stepDeg).toFixed(2)}deg) translate3d(0,0,${radius}px) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(depth * 50));
        el.style.pointerEvents = cosVal > 0.12 ? "auto" : "none";
      }

      if (bestSlot !== activeSlotRef.current) {
        activeSlotRef.current = bestSlot;
        startTransition(() => setActiveSlot(bestSlot));
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const needsAnimationInReducedMode = () =>
      draggingRef.current ||
      manualTargetRef.current !== null ||
      Math.abs(flickVelRef.current) > 0.6;

    const tick = (now: number) => {
      if (!inViewport || !tabVisible) {
        rafId = 0;
        return;
      }

      // Throttle idle mobile auto-spin to ~30fps while keeping drag/snap & desktop silky 60fps
      const isIdleMobile =
        window.innerWidth < 768 &&
        !draggingRef.current &&
        manualTargetRef.current === null &&
        Math.abs(flickVelRef.current) <= 0.6;
      if (isIdleMobile && now - lastRenderAt < 33) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastRenderAt = now;

      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.04);
      lastTime = now;

      if (holdRemainingRef.current > 0) {
        holdRemainingRef.current = Math.max(0, holdRemainingRef.current - dt);
      }

      if (draggingRef.current) {
        // Direct 1:1 pointer control while dragging
        spinRateRef.current = 0;
      } else if (manualTargetRef.current !== null) {
        // Smooth critically damped ease toward user-selected room (arrow / tab / side card)
        const diff = manualTargetRef.current - angleRef.current;
        if (Math.abs(diff) < 0.08) {
          angleRef.current = manualTargetRef.current;
          manualTargetRef.current = null;
          spinRateRef.current = 0;
          holdRemainingRef.current = 2.0;
        } else {
          angleRef.current += diff * (1 - Math.exp(-dt * (reduced ? 20 : 9.5)));
        }
      } else if (Math.abs(flickVelRef.current) > 0.6) {
        // Coast smoothly from drag flick directly back into continuous auto-spin (no abrupt stop!)
        angleRef.current += flickVelRef.current * dt;
        const targetFlow = reduced || hoverPausedRef.current ? 0 : -AUTO_SPIN_DEG_PER_SEC;
        flickVelRef.current += (targetFlow - flickVelRef.current) * (1 - Math.exp(-dt * 4.2));
        if (Math.abs(flickVelRef.current - targetFlow) < 1.2) {
          spinRateRef.current = flickVelRef.current;
          flickVelRef.current = 0;
        }
      } else {
        // Silky continuous 1.5x auto-spin with smooth velocity easing on hover/resume
        const desiredRate =
          reduced || hoverPausedRef.current || holdRemainingRef.current > 0
            ? 0
            : -AUTO_SPIN_DEG_PER_SEC;
        const easeFactor = 1 - Math.exp(-dt * (desiredRate === 0 ? 7.5 : 3.2));
        spinRateRef.current += (desiredRate - spinRateRef.current) * easeFactor;
        angleRef.current += spinRateRef.current * dt;
      }

      applyCardLayout();

      // Stop loop completely once settled under prefers-reduced-motion (0% idle CPU)
      if (reduced && !needsAnimationInReducedMode() && Math.abs(spinRateRef.current) < 0.05) {
        spinRateRef.current = 0;
        rafId = 0;
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const syncLoop = () => {
      if (!inViewport || !tabVisible) {
        stopLoop();
        return;
      }
      if (reduced && !needsAnimationInReducedMode()) {
        stopLoop();
        applyCardLayout();
        return;
      }
      if (!rafId) {
        lastTime = performance.now();
        lastRenderAt = 0;
        rafId = window.requestAnimationFrame(tick);
      }
    };

    wakeLoopRef.current = syncLoop;

    const recomputeRadius = () => {
      const w = stageEl?.clientWidth ?? 1120;
      const cardW = w < 560 ? 226 : w < 900 ? 244 : 262;
      const gap = w < 560 ? 16 : 22;
      radiusRef.current = Math.round((cardW + gap) / (2 * Math.tan(Math.PI / slotCount)));
      applyCardLayout();
    };
    recomputeRadius();

    const ro = stageEl ? new ResizeObserver(recomputeRadius) : null;
    if (stageEl && ro) ro.observe(stageEl);

    const io = stageEl
      ? new IntersectionObserver(
          (entries) => {
            inViewport = entries[0]?.isIntersecting ?? true;
            syncLoop();
          },
          { threshold: 0.05 }
        )
      : null;
    if (stageEl && io) io.observe(stageEl);

    const onVisibility = () => {
      tabVisible = !document.hidden;
      syncLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      syncLoop();
    };
    motionMql.addEventListener("change", onMotionChange);

    syncLoop();
    return () => {
      wakeLoopRef.current = null;
      stopLoop();
      ro?.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      motionMql.removeEventListener("change", onMotionChange);
    };
  }, [slotCount, stepDeg]);

  const snapToSlot = (slotIdx: number) => {
    const baseAngle = manualTargetRef.current ?? angleRef.current;
    const currentNorm = -baseAngle / stepDeg;
    const baseCycle = Math.floor(currentNorm / slotCount) * slotCount;
    const candidates = [
      baseCycle + slotIdx - slotCount,
      baseCycle + slotIdx,
      baseCycle + slotIdx + slotCount,
    ];
    let best = candidates[0];
    let bestDist = Infinity;
    for (const c of candidates) {
      const dist = Math.abs(c - currentNorm);
      if (dist < bestDist) {
        bestDist = dist;
        best = c;
      }
    }
    flickVelRef.current = 0;
    manualTargetRef.current = -best * stepDeg;
    wakeLoopRef.current?.();
  };

  const snapToRoomIndex = (roomIdx: number) => {
    const baseAngle = manualTargetRef.current ?? angleRef.current;
    const currentNorm = -baseAngle / stepDeg;
    const matchingSlots = slots
      .filter((s) => s.roomIndex === roomIdx)
      .map((s) => s.slotIndex);
    const baseCycle = Math.floor(currentNorm / slotCount) * slotCount;
    let best = baseCycle + roomIdx;
    let bestDist = Infinity;
    for (const s of matchingSlots) {
      for (const offset of [-slotCount, 0, slotCount]) {
        const candidate = baseCycle + s + offset;
        const dist = Math.abs(candidate - currentNorm);
        if (dist < bestDist) {
          bestDist = dist;
          best = candidate;
        }
      }
    }
    flickVelRef.current = 0;
    manualTargetRef.current = -best * stepDeg;
    wakeLoopRef.current?.();
  };

  const stepBy = (delta: number) => {
    const baseAngle = manualTargetRef.current ?? angleRef.current;
    const currentSlot = Math.round(-baseAngle / stepDeg);
    flickVelRef.current = 0;
    manualTargetRef.current = -(currentSlot + delta) * stepDeg;
    wakeLoopRef.current?.();
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    draggingRef.current = true;
    dragMovedRef.current = false;
    manualTargetRef.current = null;
    lastXRef.current = e.clientX;
    flickVelRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    wakeLoopRef.current?.();
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    if (Math.abs(dx) > 3) dragMovedRef.current = true;
    lastXRef.current = e.clientX;
    angleRef.current += dx * 0.28;
    flickVelRef.current = dx * 12;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (Math.abs(flickVelRef.current) <= 4) {
      flickVelRef.current = 0;
      holdRemainingRef.current = 1.6;
    }
  };

  const activeRoomIndex = slots[activeSlot]?.roomIndex ?? 0;
  const activeRoom = rooms[activeRoomIndex] ?? rooms[0] ?? null;
  const activeMeta = ROOM_CURATION_META[activeRoomIndex % ROOM_CURATION_META.length];

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === "Enter" && activeRoom) {
      onEnterRoom(activeRoom.room_id);
    }
  };

  return (
    <section
      aria-label="Vòng xoay 3D chọn phòng đấu giá"
      className="h2h-obsidian relative overflow-hidden rounded-3xl border border-paper/35 bg-[#1B1E2B] px-4 pt-5 pb-6 text-paper shadow-[0_28px_70px_-22px_rgba(32,36,52,0.52)] ring-1 ring-inset ring-paper/15 sm:px-8 sm:pt-6 sm:pb-7"
    >
      {/* iOS/visionOS-grade downsampled GPU-cached frosted product backdrop (sub-millisecond cross-fade, zero blur stalls!) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute top-1/2 left-1/2 h-[220px] w-[360px]"
          style={{ transform: "translate3d(-50%,-50%,0) scale(4.2)" }}
        >
          {ROOM_CURATION_META.map((meta, idx) => {
            const isActive = idx === activeRoomIndex % ROOM_CURATION_META.length;
            return (
              <Image
                key={meta.image}
                src={meta.image}
                alt=""
                fill
                sizes="(max-width: 640px) 226px, 262px"
                quality={70}
                priority={idx === 0}
                className={`object-cover blur-[8px] saturate-[1.4] brightness-[0.78] transition-opacity duration-1000 ease-in-out will-change-[opacity] ${
                  isActive ? "opacity-100" : "opacity-[0.005]"
                }`}
                draggable={false}
              />
            );
          })}
        </div>
        {/* Frosted optical glass veil (pure GPU gradient — zero nested backdrop-blur repaints) */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_82%_72%_at_50%_42%,rgba(255,255,255,0.14)_0%,rgba(20,23,36,0.52)_100%)]" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#121521]/72 to-transparent" />
      </div>

      {/* Minimalist Top Glass Header Strip (no speed controls) */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-ink/45 px-3.5 py-1.5 font-mono text-[12px] font-medium text-paper backdrop-blur-sm">
          <Sparkles size={13} aria-hidden="true" className="text-amber-200" />
          {activeMeta.theme} · Kéo ngang để chọn phòng
        </span>

        {passes > 0 && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-verified/92 px-3 py-1 font-mono text-[12px] font-semibold text-paper shadow-sm">
            <Ticket size={13} aria-hidden="true" /> {passes} Free Pass sẵn sàng
          </span>
        )}
      </div>

      {/* 3D Cylindrical Showcase Stage */}
      <div
        ref={stageRef}
        role="region"
        tabIndex={0}
        aria-label="Kéo ngang hoặc dùng phím mũi tên trái phải để điều chỉnh vòng chọn phòng đấu giá, nhấn Enter để vào phòng"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKeyDown}
        className="relative z-10 mx-auto mt-3 flex h-[355px] w-full cursor-grab items-center justify-center select-none active:cursor-grabbing sm:h-[385px]"
        style={{ perspective: "1380px" }}
      >
        <div
          ref={ringRef}
          className="relative h-[300px] w-[226px] will-change-transform sm:h-[330px] sm:w-[262px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {slots.map((slot) => {
            const { slotIndex, roomIndex, room, key } = slot;
            const isFront = slotIndex === activeSlot;
            const isLive = room.status === "live";
            const isLightCard = slotIndex % 2 === 0;
            const meta = ROOM_CURATION_META[roomIndex % ROOM_CURATION_META.length];

            return (
              <div
                key={key}
                ref={(el) => {
                  cardRefs.current[slotIndex] = el;
                }}
                onMouseEnter={() => {
                  hoverPausedRef.current = true;
                }}
                onMouseLeave={() => {
                  hoverPausedRef.current = false;
                }}
                onClick={() => {
                  if (dragMovedRef.current) return;
                  if (!isFront) {
                    snapToSlot(slotIndex);
                  }
                }}
                className={`absolute inset-0 flex flex-col overflow-hidden rounded-[20px] border shadow-[0_22px_44px_-14px_rgba(10,12,22,0.52)] will-change-[transform,opacity] ${
                  isLightCard
                    ? isFront
                      ? "h2h-ring-light-card border-amber-200/90 bg-[#FAF9F6]/96 text-ink ring-2 ring-amber-200/75"
                      : "h2h-ring-light-card border-paper/45 bg-[#FAF9F6]/92 text-ink"
                    : isFront
                    ? "border-live/85 bg-[#171B29]/95 text-paper ring-2 ring-live/70"
                    : "border-paper/20 bg-[#171B29]/90 text-paper"
                }`}
                style={{ backfaceVisibility: "visible", contain: "layout style paint" }}
              >
                {/* Full-Bleed Editorial Hero Photo Top Half */}
                <div className="relative h-[132px] w-full shrink-0 overflow-hidden bg-ink/20 sm:h-[148px]">
                  <Image
                    src={meta.image}
                    alt={`${meta.theme} — ${room.title}`}
                    fill
                    sizes="(max-width: 640px) 226px, 262px"
                    quality={70}
                    priority={isFront}
                    className="object-cover"
                    draggable={false}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/20" />

                  <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full border border-paper/30 bg-ink/78 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-paper">
                      PHÒNG {String(roomIndex + 1).padStart(2, "0")}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-ink/72 px-2.5 py-0.5 text-[11px] font-semibold text-paper">
                      <span
                        className={`size-1.5 rounded-full ${isLive ? "bg-live" : "bg-emerald-400"}`}
                        aria-hidden="true"
                      />
                      {isLive ? "Đang đấu" : room.status === "completed" ? "Đã kết" : "Sắp mở"}
                    </span>
                  </div>

                  <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 font-mono text-[11px] font-medium text-paper/95">
                    <Layers size={11} aria-hidden="true" /> {room.lot_count ?? 4} lô ·{" "}
                    {room.countdown_seconds}s
                  </span>
                </div>

                {/* Refined Editorial Lower Card Body */}
                <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
                  <div className="min-w-0">
                    <h2 className="truncate font-display text-[16px] font-bold leading-snug sm:text-[17px]">
                      {meta.theme}
                    </h2>
                    <p
                      className={`mt-0.5 line-clamp-2 text-[12px] leading-snug ${
                        isLightCard ? "text-muted" : "text-paper/75"
                      }`}
                    >
                      {meta.tagline}
                    </p>
                  </div>

                  <div className="pt-2.5">
                    <div
                      className={`mb-2.5 flex items-baseline justify-between border-t pt-2 text-[12px] ${
                        isLightCard ? "border-ink/10" : "border-paper/15"
                      }`}
                    >
                      <span className={isLightCard ? "text-muted" : "text-paper/70"}>
                        Cọc vào phòng
                      </span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          isLightCard ? "text-rust" : "text-amber-300"
                        }`}
                      >
                        {formatMoney(room.entry_deposit_minor)}
                      </span>
                    </div>

                    {isFront ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onEnterRoom(room.room_id);
                        }}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-rust px-3 text-[13px] font-semibold text-paper shadow-md hover:bg-rust-hover"
                      >
                        <Gavel size={14} aria-hidden="true" />
                        Vào phòng đấu giá <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          snapToSlot(slotIndex);
                        }}
                        className={`inline-flex min-h-9 w-full items-center justify-center rounded-xl border px-3 text-[12px] font-medium ${
                          isLightCard
                            ? "border-ink/15 bg-ink/5 text-ink hover:bg-ink/10"
                            : "border-paper/20 bg-paper/10 text-paper hover:bg-paper/20"
                        }`}
                      >
                        Xoay chọn phòng {String(roomIndex + 1).padStart(2, "0")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom Glass Controls Bar */}
      <div className="relative z-20 mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-paper/18 pt-4">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => stepBy(-1)}
            aria-label="Xoay sang phòng trước"
            className="h2h-btn grid size-10 place-items-center rounded-full border border-paper/25 bg-paper/12 text-paper hover:bg-paper/25"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>

          <div
            className="flex items-center gap-1.5"
            role="tablist"
            aria-label="Chọn nhanh phòng đấu giá"
          >
            {rooms.map((r, i) => {
              const active = i === activeRoomIndex;
              return (
                <button
                  key={r.room_id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => snapToRoomIndex(i)}
                  className={`min-h-9 rounded-full px-3 font-mono text-[12px] font-semibold transition-colors duration-150 ${
                    active
                      ? "bg-paper text-ink shadow-sm"
                      : "border border-paper/22 bg-paper/10 text-paper/85 hover:bg-paper/22"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => stepBy(1)}
            aria-label="Xoay sang phòng tiếp theo"
            className="h2h-btn grid size-10 place-items-center rounded-full border border-paper/25 bg-paper/12 text-paper hover:bg-paper/25"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>

        {activeRoom && (
          <div className="flex flex-wrap items-center gap-3">
            <p className="hidden items-center gap-1.5 text-[13px] text-paper/88 md:inline-flex">
              <ShieldCheck size={15} aria-hidden="true" className="text-emerald-300" />
              Hoàn cọc 100% nếu không thắng · Escrow 48h
            </p>
            <button
              type="button"
              onClick={() => onEnterRoom(activeRoom.room_id)}
              className="h2h-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-paper px-5 text-sm font-semibold text-ink shadow-lg hover:bg-sand"
            >
              Mở phòng {String(activeRoomIndex + 1).padStart(2, "0")}{" "}
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
