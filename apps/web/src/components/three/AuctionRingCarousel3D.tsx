"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Gauge,
  Gavel,
  Layers,
  Pause,
  Play,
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

// Base auto-spin speed (14 deg/s previously) -> default 1.25x faster = 17.5 deg/s
const BASE_SPIN_DEG_PER_SEC = 14;
const SPEED_PRESETS = [
  { label: "1×", mult: 1.0 },
  { label: "1.25×", mult: 1.25 },
  { label: "1.75×", mult: 1.75 },
] as const;

interface RingSlot {
  slotIndex: number;
  roomIndex: number;
  room: AuctionRoom;
  key: string;
}

/**
 * Gallery-Grade 3D Cylindrical Auction Ring Carousel:
 * - Dynamic frosted-glass backdrop driven by the centered room's hero product photo
 *   (cross-fading smoothly as the 3D cylinder rotates).
 * - Continuous 10-slot 360° cylinder (36° per slot) with luxury editorial showcase cards.
 * - Auto-spins by default at 1.25x faster speed while preserving full user control:
 *   drag-to-spin with momentum, hover-to-pause on cards, arrow/tab navigation,
 *   and speed/pause controls.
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
  const [autoSpin, setAutoSpin] = useState(true);
  const [speedMult, setSpeedMult] = useState<number>(1.25);

  const stageRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const angleRef = useRef(-initialRoomIdx * stepDeg);
  const targetAngleRef = useRef(-initialRoomIdx * stepDeg);
  const draggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const hoverPausedRef = useRef(false);
  const pauseRemainingRef = useRef(0);
  const lastXRef = useRef(0);
  const velocityRef = useRef(0);

  const autoSpinRef = useRef(autoSpin);
  autoSpinRef.current = autoSpin;
  const speedMultRef = useRef(speedMult);
  speedMultRef.current = speedMult;
  const activeSlotRef = useRef(activeSlot);
  activeSlotRef.current = activeSlot;

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) setAutoSpin(false);

    let rafId = 0;
    let lastTime = performance.now();

    const getGeometry = () => {
      const w = stageRef.current?.clientWidth ?? 1120;
      const cardW = w < 560 ? 226 : w < 900 ? 244 : 262;
      const gap = w < 560 ? 16 : 22;
      const computedR = (cardW + gap) / (2 * Math.tan(Math.PI / slotCount));
      return { radius: Math.round(computedR), cardW };
    };

    const tick = (now: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (pauseRemainingRef.current > 0) {
        pauseRemainingRef.current = Math.max(0, pauseRemainingRef.current - dt);
      }

      if (!draggingRef.current) {
        if (Math.abs(velocityRef.current) > 0.04) {
          targetAngleRef.current += velocityRef.current;
          velocityRef.current *= Math.pow(0.06, dt);
          if (Math.abs(velocityRef.current) <= 0.04) {
            velocityRef.current = 0;
            const snappedSlot = Math.round(-targetAngleRef.current / stepDeg);
            targetAngleRef.current = -snappedSlot * stepDeg;
            pauseRemainingRef.current = 2.2;
          }
        } else if (
          autoSpinRef.current &&
          !reduced &&
          !hoverPausedRef.current &&
          pauseRemainingRef.current <= 0
        ) {
          targetAngleRef.current -= dt * BASE_SPIN_DEG_PER_SEC * speedMultRef.current;
        }
      }

      const damp = reduced ? 1 : 1 - Math.exp(-dt * 11);
      angleRef.current += (targetAngleRef.current - angleRef.current) * damp;

      const { radius } = getGeometry();
      if (ringRef.current) {
        ringRef.current.style.transform = `translateZ(-${radius}px) rotateX(-3.5deg) rotateY(${angleRef.current.toFixed(2)}deg)`;
      }

      let bestSlot = 0;
      let bestCos = -2;
      for (let i = 0; i < slotCount; i++) {
        const cardAngleDeg = i * stepDeg + angleRef.current;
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
            ? 0.76 + ((cosVal - 0.15) / 0.85) * 0.24
            : cosVal > -0.25
            ? 0.36 + ((cosVal + 0.25) / 0.4) * 0.4
            : 0.14 + ((cosVal + 1) / 0.75) * 0.22;

        const scale = 0.9 + depth * 0.1;
        el.style.transform = `rotateY(${(i * stepDeg).toFixed(2)}deg) translateZ(${radius}px) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(Math.round(depth * 50));
        el.style.pointerEvents = cosVal > 0.12 ? "auto" : "none";
        el.style.filter =
          cosVal > 0.72
            ? "none"
            : cosVal > 0
            ? `brightness(${(0.84 + cosVal * 0.2).toFixed(2)})`
            : "brightness(0.66) blur(0.8px)";
      }

      if (bestSlot !== activeSlotRef.current) {
        activeSlotRef.current = bestSlot;
        setActiveSlot(bestSlot);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [slotCount, stepDeg]);

  const snapToSlot = (slotIdx: number) => {
    const currentNorm = -targetAngleRef.current / stepDeg;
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
    velocityRef.current = 0;
    targetAngleRef.current = -best * stepDeg;
    pauseRemainingRef.current = 3.2;
  };

  const snapToRoomIndex = (roomIdx: number) => {
    const currentNorm = -targetAngleRef.current / stepDeg;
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
    velocityRef.current = 0;
    targetAngleRef.current = -best * stepDeg;
    pauseRemainingRef.current = 3.2;
  };

  const stepBy = (delta: number) => {
    velocityRef.current = 0;
    const currentSlot = Math.round(-targetAngleRef.current / stepDeg);
    targetAngleRef.current = -(currentSlot + delta) * stepDeg;
    pauseRemainingRef.current = 3.2;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    draggingRef.current = true;
    dragMovedRef.current = false;
    lastXRef.current = e.clientX;
    velocityRef.current = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - lastXRef.current;
    if (Math.abs(dx) > 3) dragMovedRef.current = true;
    lastXRef.current = e.clientX;
    targetAngleRef.current += dx * 0.3;
    velocityRef.current = dx * 0.24;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (Math.abs(velocityRef.current) <= 0.12) {
      const snappedSlot = Math.round(-targetAngleRef.current / stepDeg);
      targetAngleRef.current = -snappedSlot * stepDeg;
      pauseRemainingRef.current = 2.4;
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
    } else if (e.key === " ") {
      e.preventDefault();
      setAutoSpin((prev) => !prev);
    }
  };

  return (
    <section
      aria-label="Vòng xoay 3D chọn phòng đấu giá"
      className="relative overflow-hidden rounded-3xl border border-paper/35 bg-[#1B1E2B] px-4 pt-5 pb-6 text-paper shadow-[0_28px_70px_-22px_rgba(32,36,52,0.52)] ring-1 ring-inset ring-paper/15 sm:px-8 sm:pt-6 sm:pb-7"
    >
      {/* Dynamic Frosted-Glass Product Backdrop (cross-fades per centered room!) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        {ROOM_CURATION_META.map((meta, idx) => {
          const isActive = idx === activeRoomIndex % ROOM_CURATION_META.length;
          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={meta.image}
              src={meta.image}
              alt=""
              className={`absolute inset-0 h-full w-full scale-115 object-cover blur-[22px] saturate-[1.42] brightness-[0.78] transition-opacity duration-700 ease-out ${
                isActive ? "opacity-100" : "opacity-0"
              }`}
              draggable={false}
            />
          );
        })}
        {/* Frosted optical glass frost + specular sheen + refined vignette */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_82%_72%_at_50%_42%,rgba(255,255,255,0.14)_0%,rgba(20,23,36,0.48)_100%)] backdrop-blur-xl" />
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#121521]/70 to-transparent" />
        {/* Soft reflective floor glow directly under the 3D cylinder */}
        <div className="absolute bottom-20 left-1/2 h-16 w-[65%] -translate-x-1/2 rounded-full bg-paper/12 blur-2xl" />
      </div>

      {/* Top Glass Studio Bar */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-paper/12 px-3 py-1 font-mono text-[12px] font-medium text-paper backdrop-blur-md">
            <Sparkles size={13} aria-hidden="true" className="text-amber-200" />
            {activeMeta.theme} · Kéo để điều chỉnh
          </span>
          {passes > 0 && (
            <span className="hidden items-center gap-1 rounded-full bg-verified/90 px-3 py-1 font-mono text-[12px] font-semibold text-paper shadow-sm sm:inline-flex">
              <Ticket size={13} aria-hidden="true" /> {passes} Free Pass sẵn sàng
            </span>
          )}
        </div>

        {/* Auto-Spin + Speed Controls */}
        <div className="flex items-center gap-1.5 rounded-full border border-paper/22 bg-ink/45 p-1 backdrop-blur-md">
          <button
            type="button"
            onClick={() => {
              pauseRemainingRef.current = 0;
              setAutoSpin((prev) => !prev);
            }}
            aria-pressed={autoSpin}
            className={`h2h-btn inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold ${
              autoSpin
                ? "bg-paper text-ink shadow-xs"
                : "text-paper/85 hover:bg-paper/15"
            }`}
          >
            {autoSpin ? (
              <>
                <Pause size={12} aria-hidden="true" /> Đang xoay
              </>
            ) : (
              <>
                <Play size={12} aria-hidden="true" /> Tự xoay
              </>
            )}
          </button>

          <div
            className="hidden items-center gap-0.5 pl-1 pr-1 sm:flex"
            role="group"
            aria-label="Tốc độ xoay vòng phòng đấu giá"
          >
            <Gauge size={12} aria-hidden="true" className="mr-1 text-paper/65" />
            {SPEED_PRESETS.map((preset) => {
              const selected = speedMult === preset.mult;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setSpeedMult(preset.mult);
                    setAutoSpin(true);
                    pauseRemainingRef.current = 0;
                  }}
                  aria-pressed={selected}
                  className={`min-h-7 rounded-full px-2 font-mono text-[11px] font-semibold transition-colors ${
                    selected
                      ? "bg-live text-ink"
                      : "text-paper/75 hover:bg-paper/15 hover:text-paper"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3D Cylindrical Showcase Stage */}
      <div
        ref={stageRef}
        role="region"
        tabIndex={0}
        aria-label="Kéo ngang hoặc dùng phím mũi tên trái phải để xoay vòng chọn phòng đấu giá, nhấn Enter để vào phòng, Space để tạm dừng xoay tự động"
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
          className="relative h-[300px] w-[226px] sm:h-[330px] sm:w-[262px]"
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
                className={`absolute inset-0 flex flex-col overflow-hidden rounded-[20px] border shadow-[0_24px_48px_-14px_rgba(10,12,22,0.55)] backdrop-blur-md transition-colors duration-200 ${
                  isLightCard
                    ? isFront
                      ? "border-paper/90 bg-paper/92 text-ink ring-2 ring-amber-200/75"
                      : "border-paper/45 bg-paper/86 text-ink"
                    : isFront
                    ? "border-paper/40 bg-[#171B29]/90 text-paper ring-2 ring-live/70"
                    : "border-paper/20 bg-[#171B29]/82 text-paper"
                }`}
                style={{ backfaceVisibility: "visible" }}
              >
                {/* Full-Bleed Editorial Hero Photo Top Half */}
                <div className="relative h-[132px] w-full shrink-0 overflow-hidden bg-ink/20 sm:h-[148px]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={meta.image}
                    alt={`${meta.theme} — ${room.title}`}
                    className="h-full w-full object-cover"
                    draggable={false}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-black/20" />

                  {/* Floating Frosted Glass Room Pill + Status Pill */}
                  <div className="absolute top-2.5 right-2.5 left-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full border border-paper/30 bg-ink/72 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-paper backdrop-blur-md">
                      PHÒNG {String(roomIndex + 1).padStart(2, "0")}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-ink/65 px-2.5 py-0.5 text-[11px] font-semibold text-paper backdrop-blur-md">
                      <span
                        className={`size-1.5 rounded-full ${isLive ? "bg-live" : "bg-emerald-400"}`}
                        aria-hidden="true"
                      />
                      {isLive ? "Đang đấu" : room.status === "completed" ? "Đã kết" : "Sắp mở"}
                    </span>
                  </div>

                  {/* Subtle lot count overlay bottom-left */}
                  <span className="absolute bottom-2 left-2.5 inline-flex items-center gap-1 rounded-md bg-black/55 px-2 py-0.5 font-mono text-[11px] font-medium text-paper/95 backdrop-blur-xs">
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
                        className="h2h-btn inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-rust px-3 text-[13px] font-semibold text-paper shadow-md hover:bg-rust-hover"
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
            className="h2h-btn grid size-10 place-items-center rounded-full border border-paper/25 bg-paper/12 text-paper backdrop-blur-md hover:bg-paper/25"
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
                  className={`h2h-btn min-h-9 rounded-full px-3 font-mono text-[12px] font-semibold backdrop-blur-md ${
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
            className="h2h-btn grid size-10 place-items-center rounded-full border border-paper/25 bg-paper/12 text-paper backdrop-blur-md hover:bg-paper/25"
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
