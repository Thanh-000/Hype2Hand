"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/lib/theme";

type Star = {
  x: number;
  y: number;
  size: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  tintIdx: number;
  sparkle: boolean;
};

type ShootingStar = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  len: number;
  life: number;
  maxLife: number;
};

const STAR_TINTS = [
  "255, 255, 255",
  "219, 234, 254", // Starlight blue
  "196, 181, 253", // Soft violet
  "165, 243, 252", // Cyan starlight
  "245, 208, 254", // Lavender prism
] as const;

type StarfieldSprites = {
  dots: HTMLCanvasElement[];
  sparkles: HTMLCanvasElement[];
  meteor: HTMLCanvasElement;
};

let CACHED_STARFIELD_SPRITES: StarfieldSprites | null = null;

function createCpuSpriteCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  return [off, off.getContext("2d", { willReadFrequently: true })];
}

function createStarDotSprite(rgb: string): HTMLCanvasElement {
  const size = 16;
  const [off, g] = createCpuSpriteCanvas(size, size);
  if (!g) return off;
  const half = size * 0.5;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${rgb}, 0.82)`);
  grad.addColorStop(0.7, `rgba(${rgb}, 0.22)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return off;
}

function createSparkleSprite(rgb: string): HTMLCanvasElement {
  const size = 32;
  const [off, g] = createCpuSpriteCanvas(size, size);
  if (!g) return off;
  const half = size * 0.5;

  const grad = g.createRadialGradient(half, half, 0, half, half, half * 0.65);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${rgb}, 0.65)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  g.strokeStyle = `rgba(${rgb}, 0.72)`;
  g.lineWidth = 1.25;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(2, half);
  g.lineTo(size - 2, half);
  g.moveTo(half, 2);
  g.lineTo(half, size - 2);
  g.stroke();

  return off;
}

function createMeteorSprite(): HTMLCanvasElement {
  const w = 148;
  const h = 14;
  const cy = h * 0.5;
  const [off, g] = createCpuSpriteCanvas(w, h);
  if (!g) return off;

  // Tail runs from x=0 (transparent) to x=w-7 (incandescent head)
  const grad = g.createLinearGradient(0, cy, w - 6, cy);
  grad.addColorStop(0, "rgba(79, 70, 229, 0)");
  grad.addColorStop(0.35, "rgba(167, 139, 250, 0.35)");
  grad.addColorStop(0.72, "rgba(125, 211, 252, 0.76)");
  grad.addColorStop(1, "rgba(255, 255, 255, 0.98)");

  g.strokeStyle = grad;
  g.lineWidth = 2.2;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(2, cy);
  g.lineTo(w - 7, cy);
  g.stroke();

  const head = g.createRadialGradient(w - 7, cy, 0, w - 7, cy, 6.5);
  head.addColorStop(0, "rgba(255, 255, 255, 1)");
  head.addColorStop(0.45, "rgba(186, 230, 253, 0.72)");
  head.addColorStop(1, "rgba(125, 211, 252, 0)");
  g.fillStyle = head;
  g.fillRect(w - 14, 0, 14, h);

  return off;
}

function getStarfieldSprites(): StarfieldSprites {
  if (CACHED_STARFIELD_SPRITES) return CACHED_STARFIELD_SPRITES;
  CACHED_STARFIELD_SPRITES = {
    dots: STAR_TINTS.map((rgb) => createStarDotSprite(rgb)),
    sparkles: STAR_TINTS.map((rgb) => createSparkleSprite(rgb)),
    meteor: createMeteorSprite(),
  };
  return CACHED_STARFIELD_SPRITES;
}

/**
 * Ambient twinkling starfield + occasional shooting star layered over the
 * cosmic violet-blue hologram backdrop when Dark Mode is active.
 *
 * Deferred cleanly until theme transitions finish (`!isTransitioning`) so
 * mounting Dark Mode causes zero mid-transition frame drops, and renders
 * exclusively via pre-baked CPU sprites (`drawImage` + `source-over`) with
 * DPR capped at 1.5 so Skia Graphite/Dawn compiles zero extra shaders.
 */
export function StarfieldNight() {
  const { theme, isTransitioning } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
  const syncLoopRef = useRef<(() => void) | null>(null);
  const [activated, setActivated] = useState(false);
  const [visible, setVisible] = useState(false);

  pausedRef.current = isTransitioning;

  // Defer mounting until Light -> Dark transition has finished; keep static frame
  // visible during Dark -> Light launch so stars never pop out before the dawn wave covers them.
  useEffect(() => {
    if (theme !== "dark") {
      setActivated(false);
      setVisible(false);
      return;
    }
    if (!isTransitioning) {
      setActivated(true);
    }
  }, [theme, isTransitioning]);

  // Wake or suspend the rAF loop whenever a theme transition starts/completes
  useEffect(() => {
    syncLoopRef.current?.();
  }, [isTransitioning]);

  useEffect(() => {
    if (!activated) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reducedMotion = motionMql.matches;
    const sprites = getStarfieldSprites();

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 768;
    let isLowEnd = isMobile || (navigator.hardwareConcurrency || 4) <= 4;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);

    const stars: Star[] = [];
    const buildStars = () => {
      stars.length = 0;
      const area = width * height;
      const count = isMobile
        ? Math.min(48, Math.max(28, Math.floor(area / 8500)))
        : isLowEnd
        ? Math.min(85, Math.max(55, Math.floor(area / 13500)))
        : Math.min(140, Math.max(80, Math.floor(area / 10500)));

      // Deterministic pseudo-random distribution so star sky feels calm & balanced
      let seed = 24072026;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) % 4294967296;
        return seed / 4294967296;
      };
      for (let i = 0; i < count; i++) {
        const sparkle = i % 11 === 0;
        stars.push({
          x: rand() * width,
          y: rand() * height,
          size: sparkle ? 7.5 + rand() * 5.2 : 2.1 + rand() * 3.1,
          baseAlpha: sparkle ? 0.68 + rand() * 0.3 : 0.28 + rand() * 0.56,
          speed: 0.7 + rand() * 1.8,
          phase: rand() * Math.PI * 2,
          tintIdx: i % STAR_TINTS.length,
          sparkle,
        });
      }
    };

    let meteor: ShootingStar | null = null;
    let nextMeteorAt = 2.8;
    let elapsed = 0;
    let prev = performance.now();
    let lastDrawAt = 0;
    let rafId = 0;
    let inViewport = true;
    let tabVisible = !document.hidden;

    const renderStars = (dt: number) => {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 1
          : 0.58 + 0.42 * Math.sin(elapsed * s.speed + s.phase);
        const alpha = Math.min(1, s.baseAlpha * twinkle);
        const sprite = s.sparkle ? sprites.sparkles[s.tintIdx] : sprites.dots[s.tintIdx];
        const half = s.sparkle ? s.size * (0.86 + 0.22 * twinkle) : s.size;

        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, s.x - half, s.y - half, half * 2, half * 2);
      }

      // Gentle occasional shooting star blitted via pre-baked sprite (zero gradient/stroke)
      if (!reducedMotion) {
        if (!meteor && elapsed >= nextMeteorAt) {
          const fromLeft = Math.sin(elapsed * 3.1) > 0;
          const vx = fromLeft ? 480 : -460;
          const vy = 230;
          meteor = {
            x: fromLeft ? width * (0.12 + (elapsed % 0.45)) : width * (0.55 + (elapsed % 0.35)),
            y: height * (0.08 + ((elapsed * 0.17) % 0.28)),
            vx,
            vy,
            angle: Math.atan2(vy, vx),
            len: 148,
            life: 0,
            maxLife: 0.85,
          };
          nextMeteorAt = elapsed + 5.2 + (elapsed % 2.8);
        }

        if (meteor) {
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
          meteor.life += dt;
          const progress = meteor.life / meteor.maxLife;
          if (progress >= 1) {
            meteor = null;
          } else {
            const fade = Math.sin(progress * Math.PI);
            ctx.save();
            ctx.translate(meteor.x, meteor.y);
            ctx.rotate(meteor.angle);
            ctx.globalAlpha = fade;
            ctx.drawImage(sprites.meteor, -(meteor.len - 7), -7, meteor.len, 14);
            ctx.restore();
          }
        }
      }

      ctx.globalAlpha = 1;
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const drawFrame = (now: number) => {
      if (!inViewport || !tabVisible || pausedRef.current || reducedMotion) {
        rafId = 0;
        return;
      }
      rafId = window.requestAnimationFrame(drawFrame);

      // Throttle to ~30fps on mobile viewports while keeping desktop locked at 60fps
      if (isMobile && now - lastDrawAt < 33) {
        return;
      }
      lastDrawAt = now;

      const dt = Math.min(Math.max((now - prev) / 1000, 0), 0.06);
      prev = now;
      renderStars(dt);
    };

    const syncLoop = () => {
      if (!inViewport || !tabVisible || pausedRef.current || reducedMotion) {
        stopLoop();
        return;
      }
      if (!rafId) {
        prev = performance.now();
        lastDrawAt = 0;
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    syncLoopRef.current = syncLoop;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      isLowEnd = isMobile || (navigator.hardwareConcurrency || 4) <= 4;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
      renderStars(0);
    };
    resize();

    let resizeRaf = 0;
    const handleResize = () => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        resize();
      });
    };
    window.addEventListener("resize", handleResize);

    const io = new IntersectionObserver(
      (entries) => {
        inViewport = entries[0]?.isIntersecting ?? true;
        syncLoop();
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const onVisibility = () => {
      tabVisible = !document.hidden;
      syncLoop();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      if (reducedMotion) {
        meteor = null;
        renderStars(0);
      }
      syncLoop();
    };
    motionMql.addEventListener("change", onMotionChange);

    // Smoothly fade opacity-0 -> opacity-95 after initial sky frame painted in resize()
    const fadeRaf = window.requestAnimationFrame(() => {
      setVisible(true);
    });

    syncLoop();

    return () => {
      syncLoopRef.current = null;
      window.cancelAnimationFrame(fadeRaf);
      stopLoop();
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      io.disconnect();
      window.removeEventListener("resize", handleResize);
      document.removeEventListener("visibilitychange", onVisibility);
      motionMql.removeEventListener("change", onMotionChange);
    };
  }, [activated]);

  if (!activated) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[1] h-full w-full transition-opacity duration-700 ${
        visible ? "opacity-95" : "opacity-0"
      }`}
    />
  );
}
