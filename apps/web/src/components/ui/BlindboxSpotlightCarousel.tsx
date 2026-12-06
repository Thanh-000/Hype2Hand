"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Gift, Sparkles } from "lucide-react";
import { formatMoney, type BlindboxViewModel } from "@/lib/format";

interface BlindboxSpotlightCarouselProps {
  boxes: BlindboxViewModel[];
  /** Currently selected box id when used interactively on /blindbox */
  activeId?: string;
  /** Callback fired when user selects a box (or when spotlight changes in controlled/sync mode) */
  onSelect?: (box: BlindboxViewModel) => void;
  /** Mode: 'link' navigates to /blindbox?box=id (Home), 'select' focuses studio below (/blindbox) */
  mode?: "link" | "select";
  /** Optional callback for CTA button in 'select' mode (e.g. scroll to 3D Studio) */
  onInspectStudio?: (box: BlindboxViewModel) => void;
}

const BOX_TAGLINES: Record<string, string> = {
  "Streetwear & Vintage": "Áo khoác gió, bomber vintage & hoodie tuyển chọn",
  "Công nghệ Retro": "Máy ảnh film, máy nghe nhạc & đồ tech hoài cổ",
  "Sưu tầm Độc bản": "Đồng hồ cổ, kỷ vật độc nhất & phụ kiện hiếm",
  "Sneaker Cổ Điển": "Giày sneaker cổ điển đã vệ sinh khử khuẩn UV",
  "Công nghệ Hiện đại": "Chuột công thái học, bàn phím cơ & phụ kiện số",
};

/**
 * Spotlight Expanding Carousel (Auto-shifting + Drag/Click/Dots):
 * - Centers the active Blindbox in an expanded editorial showcase card with
 *   dark atmospheric scrim, price/stock highlight, and crisp pill CTA.
 * - Flanking neighbor boxes compress symmetrically on left & right with subtle
 *   stepped heights and soft outer-edge fade, smoothly gliding on every shift.
 * - Auto-advances smoothly every 3.6s (pauses gently on hover or drag).
 */
export function BlindboxSpotlightCarousel({
  boxes,
  activeId,
  onSelect,
  mode = "select",
  onInspectStudio,
}: BlindboxSpotlightCarouselProps) {
  const count = boxes.length;
  const externalIndex = activeId ? boxes.findIndex((b) => b.id === activeId) : -1;
  const [internalIndex, setInternalIndex] = useState(externalIndex >= 0 ? externalIndex : 0);
  const [holdAuto, setHoldAuto] = useState(false);
  const [timerResetKey, setTimerResetKey] = useState(0);
  const [stageWidth, setStageWidth] = useState(960);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartXRef = useRef<number | null>(null);
  const dragDeltaRef = useRef(0);
  const didDragRef = useRef(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const syncWidth = () => {
      const next = Math.round(el.clientWidth || window.innerWidth);
      if (next > 0) setStageWidth(next);
    };
    syncWidth();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(syncWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }
    window.addEventListener("resize", syncWidth);
    return () => window.removeEventListener("resize", syncWidth);
  }, []);

  // Sync only when parent activeId explicitly changes (e.g., URL param)
  useEffect(() => {
    if (externalIndex >= 0) {
      setInternalIndex(externalIndex);
    }
  }, [externalIndex]);

  const activeIndex = count > 0 ? ((internalIndex % count) + count) % count : 0;

  // Continuous automatic shifting every 2.2s (pauses only while dragging or hovering the center CTA button)
  useEffect(() => {
    if (count <= 1 || holdAuto) return;

    const timer = window.setInterval(() => {
      setInternalIndex((prev) => (prev + 1) % count);
    }, 2200);

    return () => window.clearInterval(timer);
  }, [count, holdAuto, timerResetKey]);

  const goTo = (nextIdx: number) => {
    if (count === 0) return;
    const normalized = ((nextIdx % count) + count) % count;
    setInternalIndex(normalized);
    setTimerResetKey((k) => k + 1);
    if (onSelect && boxes[normalized]) {
      onSelect(boxes[normalized]);
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a, button")) return;
    dragStartXRef.current = e.clientX;
    dragDeltaRef.current = 0;
    didDragRef.current = false;
    setHoldAuto(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    dragDeltaRef.current = e.clientX - dragStartXRef.current;
    if (Math.abs(dragDeltaRef.current) > 8) {
      didDragRef.current = true;
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartXRef.current === null) return;
    const delta = dragDeltaRef.current;
    dragStartXRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (Math.abs(delta) > 42) {
      goTo(activeIndex + (delta < 0 ? 1 : -1));
    }
    setHoldAuto(false);
  };

  if (count === 0) return null;

  // Compute circular signed offset (-2, -1, 0, +1, +2) for each box so active sits center Spotlight
  const getRelativeOffset = (idx: number) => {
    let diff = idx - activeIndex;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    return diff;
  };

  const isCompactMobile = stageWidth < 480;
  const isTabletBand = stageWidth >= 480 && stageWidth < 768;

  const centerW = isCompactMobile
    ? Math.min(284, Math.max(224, stageWidth - 64))
    : isTabletBand
      ? 310
      : 336;
  const nearW = isCompactMobile ? Math.round(centerW * 0.44) : isTabletBand ? 142 : 158;
  const farW = isCompactMobile ? Math.round(centerW * 0.32) : isTabletBand ? 102 : 114;

  const centerH = isCompactMobile ? Math.min(314, Math.round(centerW * 1.12)) : isTabletBand ? 338 : 356;
  const nearH = isCompactMobile ? Math.round(centerH * 0.84) : isTabletBand ? 286 : 304;
  const farH = isCompactMobile ? Math.round(centerH * 0.7) : isTabletBand ? 236 : 254;

  const nearOffset = isCompactMobile ? Math.round(centerW * 0.68) : isTabletBand ? 214 : 240;
  const farOffset = isCompactMobile ? Math.round(centerW * 1.12) : isTabletBand ? 344 : 390;
  const hiddenOffset = Math.round(farOffset * 1.32);

  return (
    <div className="relative overflow-hidden">
      {/* Interactive Spotlight Stage */}
      <div
        ref={stageRef}
        role="region"
        aria-label="Bộ sưu tập Blindbox tự dịch chuyển — kéo ngang, bấm ảnh hoặc chọn chấm để xem hộp"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative mx-auto flex h-[328px] w-full touch-pan-y cursor-grab items-center justify-center overflow-hidden select-none active:cursor-grabbing sm:h-[388px]"
      >
        {/* Soft translucent frosted-glass navigation arrows */}
        <button
          type="button"
          onClick={() => goTo(activeIndex - 1)}
          aria-label="Xem hộp Blindbox trước"
          className="h2h-btn absolute top-1/2 left-1.5 z-30 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-paper/55 bg-surface/45 text-ink/70 opacity-75 shadow-xs backdrop-blur-md transition-all duration-200 hover:bg-surface/80 hover:text-ink hover:opacity-100 focus-visible:opacity-100 sm:left-2 sm:size-10"
        >
          <ChevronLeft size={17} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => goTo(activeIndex + 1)}
          aria-label="Xem hộp Blindbox tiếp theo"
          className="h2h-btn absolute top-1/2 right-1.5 z-30 grid size-8 -translate-y-1/2 place-items-center rounded-full border border-paper/55 bg-surface/45 text-ink/70 opacity-75 shadow-xs backdrop-blur-md transition-all duration-200 hover:bg-surface/80 hover:text-ink hover:opacity-100 focus-visible:opacity-100 sm:right-2 sm:size-10"
        >
          <ChevronRight size={17} aria-hidden="true" />
        </button>

        {/* Smooth GPU-positioned Spotlight Cards */}
        <div className="relative h-full w-full overflow-hidden">
          {boxes.map((box, idx) => {
            const offset = getRelativeOffset(idx);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;
            const isNear = absOffset === 1;
            const isFar = absOffset === 2;
            const isHidden = absOffset > 2 || (isCompactMobile && isFar);

            // Responsive horizontal slot offsets scaled smoothly to stage width
            const xOffsetPct =
              offset === 0
                ? 0
                : offset === -1
                  ? -nearOffset
                  : offset === 1
                    ? nearOffset
                    : offset === -2
                      ? -farOffset
                      : offset === 2
                        ? farOffset
                        : offset < 0
                          ? -hiddenOffset
                          : hiddenOffset;

            const cardWidth = isCenter ? centerW : isNear ? nearW : farW;
            const cardHeight = isCenter ? centerH : isNear ? nearH : farH;
            const opacity = isHidden ? 0 : isCenter ? 1 : isNear ? 0.9 : 0.52;
            const zIndex = isCenter ? 20 : isNear ? 12 : isFar ? 6 : 1;
            const tagline = BOX_TAGLINES[box.name] ?? "Tuyển chọn kiểm định 12 bước · kèm 01 vé đấu giá";

            return (
              <div
                key={box.id}
                onClick={() => {
                  if (didDragRef.current) return;
                  if (!isCenter) {
                    goTo(idx);
                  } else if (mode === "select" && onInspectStudio) {
                    onInspectStudio(box);
                  }
                }}
                style={{
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                  transform: `translate3d(calc(-50% + ${xOffsetPct}px), -50%, 0)`,
                  opacity,
                  zIndex,
                  pointerEvents: isHidden ? "none" : "auto",
                  transition:
                    "transform 680ms cubic-bezier(0.22, 1, 0.36, 1), width 680ms cubic-bezier(0.22, 1, 0.36, 1), height 680ms cubic-bezier(0.22, 1, 0.36, 1), opacity 520ms ease",
                }}
                className={`group absolute top-1/2 left-1/2 max-w-[calc(100vw-56px)] overflow-hidden rounded-[20px] border will-change-transform sm:rounded-[22px] ${isCenter
                  ? "cursor-default border-paper/85 shadow-[0_24px_50px_-18px_rgba(32,24,20,0.48)] ring-2 ring-rust/35"
                  : "cursor-pointer border-paper/55 shadow-[0_14px_30px_-14px_rgba(32,24,20,0.34)] hover:brightness-105"
                  }`}
              >
                {/* Full-bleed high-contrast product photo */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={box.image}
                  alt={box.name}
                  draggable={false}
                  loading={mode === "select" ? "eager" : "lazy"}
                  fetchPriority={mode === "select" && idx === 0 ? "high" : "auto"}
                  decoding="async"
                  className={`h-full w-full object-cover transition-transform duration-700 ease-out ${isCenter ? "scale-[1.03]" : "scale-100 group-hover:scale-105"
                    }`}
                />

                {/* Cinematic scrim */}
                <div
                  className={`absolute inset-0 transition-opacity duration-500 ${isCenter
                    ? "bg-gradient-to-t from-[#141722]/92 via-[#141722]/45 to-[#141722]/15"
                    : "bg-gradient-to-t from-[#141722]/80 via-[#141722]/25 to-transparent"
                    }`}
                />

                {/* Outer-edge soft fade for far side cards (like Image 3) */}
                {isFar && !isCompactMobile && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 ${offset < 0
                      ? "bg-gradient-to-r from-[#FFF4E8]/70 via-transparent to-transparent"
                      : "bg-gradient-to-l from-[#FFF4E8]/70 via-transparent to-transparent"
                      }`}
                  />
                )}

                {/* Center Spotlight Editorial Content */}
                {isCenter ? (
                  <div className="h2h-photo-overlay absolute inset-0 flex flex-col justify-between p-4 text-paper sm:p-5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full border border-paper/25 bg-ink/65 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-200 backdrop-blur-sm sm:px-2.5 sm:py-1 sm:text-[11px]">
                        <Gift size={11} aria-hidden="true" /> +01 Free Pass
                      </span>
                      <span className="rounded-full bg-paper/18 px-2 py-0.5 font-mono text-[10px] font-semibold text-paper backdrop-blur-sm tabular-nums sm:px-2.5 sm:py-1 sm:text-[11px]">
                        Còn {box.stock} hộp
                      </span>
                    </div>

                    <div className="text-center">
                      <p className="inline-flex items-center gap-1 font-mono text-[10px] font-medium tracking-wide text-amber-200/95 uppercase sm:text-[11px]">
                        <Sparkles size={11} aria-hidden="true" /> Hype2Hand Curated
                      </p>
                      <h3 className="mt-1 font-display text-xl font-bold leading-tight text-paper sm:text-2xl">
                        {box.name}
                      </h3>
                      <p className="mx-auto mt-1 max-w-[240px] line-clamp-2 text-xs leading-snug text-paper/82 sm:mt-1.5 sm:max-w-[260px] sm:text-[13px]">
                        {tagline}
                      </p>
                      <p className="mt-1.5 font-mono text-base font-bold text-amber-300 tabular-nums sm:mt-2 sm:text-lg">
                        {formatMoney(box.price)}
                      </p>

                      <div
                        className="mt-2.5 flex justify-center sm:mt-3.5"
                        onMouseEnter={() => setHoldAuto(true)}
                        onMouseLeave={() => setHoldAuto(false)}
                      >
                        {mode === "link" ? (
                          <Link
                            href={`/blindbox?box=${encodeURIComponent(box.id)}`}
                            className="h2h-btn inline-flex min-h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-xs font-semibold text-ink shadow-lg hover:bg-sand sm:min-h-10 sm:px-5 sm:text-[13px]"
                          >
                            Khám phá hộp 3D <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelect?.(box);
                              onInspectStudio?.(box);
                            }}
                            className="h2h-btn inline-flex min-h-9 items-center gap-1.5 rounded-full bg-paper px-4 text-xs font-semibold text-ink shadow-lg hover:bg-sand sm:min-h-10 sm:px-5 sm:text-[13px]"
                          >
                            Mở hộp 3D này <ArrowRight size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Flanking compressed card minimalist bottom label */
                  <div className="h2h-photo-overlay absolute inset-x-0 bottom-0 p-2.5 text-paper sm:p-3">
                    <p className="truncate font-display text-xs font-semibold leading-tight text-paper sm:text-[13px]">
                      {box.name}
                    </p>
                    {isNear && (
                      <p className="mt-0.5 font-mono text-[11px] font-semibold text-amber-300 tabular-nums sm:text-[12px]">
                        {formatMoney(box.price)}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Minimalist Spotlight Dot Indicators (just like Image 3!) */}
      <div
        className="mt-3 flex items-center justify-center gap-2"
        role="tablist"
        aria-label="Chọn nhanh hộp Blindbox"
      >
        {boxes.map((box, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={box.id}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Chọn ${box.name}`}
              onClick={() => goTo(idx)}
              className={`h-2.5 rounded-full transition-all duration-300 ${active
                ? "w-8 bg-ink shadow-xs"
                : "w-2.5 bg-ink/25 hover:bg-ink/50"
                }`}
            />
          );
        })}
      </div>
    </div>
  );
}
