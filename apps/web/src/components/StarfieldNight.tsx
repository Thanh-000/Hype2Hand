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

function createStarDotSprite(rgb: string): HTMLCanvasElement {
  const size = 16;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const g = off.getContext("2d");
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
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const g = off.getContext("2d");
  if (!g) return off;
  const half = size * 0.5;

  // Soft core halo
  const grad = g.createRadialGradient(half, half, 0, half, half, half * 0.65);
  grad.addColorStop(0, `rgba(${rgb}, 1)`);
  grad.addColorStop(0.35, `rgba(${rgb}, 0.65)`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  // Crisp 4-point star flare baked once into sprite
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

/**
 * Ambient twinkling starfield + occasional shooting star layered over the
 * cosmic violet-blue hologram backdrop when Dark Mode is active.
 *
 * Deferred cleanly until theme transitions finish (`!isTransitioning`) so
 * mounting Dark Mode causes zero mid-transition frame drops, and uses
 * pre-rendered offscreen star sprites + DPR capped at 1.5 for ultra-low GPU cost.
 */
export function StarfieldNight() {
  const { theme, isTransitioning } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(false);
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

  useEffect(() => {
    if (!activated) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dotSprites = STAR_TINTS.map((rgb) => createStarDotSprite(rgb));
    const sparkleSprites = STAR_TINTS.map((rgb) => createSparkleSprite(rgb));

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const stars: Star[] = [];
    const buildStars = () => {
      stars.length = 0;
      const count = Math.min(150, Math.max(85, Math.floor((width * height) / 10200)));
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

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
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

    let meteor: ShootingStar | null = null;
    let nextMeteorAt = 2.8;
    let elapsed = 0;
    let prev = performance.now();
    let rafId = 0;

    const renderStars = (dt: number) => {
      elapsed += dt;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const twinkle = reducedMotion
          ? 1
          : 0.58 + 0.42 * Math.sin(elapsed * s.speed + s.phase);
        const alpha = Math.min(1, s.baseAlpha * twinkle);
        const sprite = s.sparkle ? sparkleSprites[s.tintIdx] : dotSprites[s.tintIdx];
        const half = s.sparkle ? s.size * (0.86 + 0.22 * twinkle) : s.size;

        ctx.globalAlpha = alpha;
        ctx.drawImage(sprite, s.x - half, s.y - half, half * 2, half * 2);
      }
      ctx.globalAlpha = 1;

      // Gentle occasional shooting star across the cosmic night sky
      if (!reducedMotion) {
        if (!meteor && elapsed >= nextMeteorAt) {
          const fromLeft = Math.sin(elapsed * 3.1) > 0;
          meteor = {
            x: fromLeft ? width * (0.12 + (elapsed % 0.45)) : width * (0.55 + (elapsed % 0.35)),
            y: height * (0.08 + ((elapsed * 0.17) % 0.28)),
            vx: fromLeft ? 480 : -460,
            vy: 230,
            len: 135,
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
            const mag = Math.hypot(meteor.vx, meteor.vy) || 1;
            const tx = meteor.x - (meteor.vx / mag) * meteor.len;
            const ty = meteor.y - (meteor.vy / mag) * meteor.len;
            const grad = ctx.createLinearGradient(meteor.x, meteor.y, tx, ty);
            grad.addColorStop(0, `rgba(255, 255, 255, ${(0.95 * fade).toFixed(3)})`);
            grad.addColorStop(0.28, `rgba(125, 211, 252, ${(0.72 * fade).toFixed(3)})`);
            grad.addColorStop(0.65, `rgba(167, 139, 250, ${(0.35 * fade).toFixed(3)})`);
            grad.addColorStop(1, "rgba(79, 70, 229, 0)");

            ctx.strokeStyle = grad;
            ctx.lineWidth = 2;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(meteor.x, meteor.y);
            ctx.lineTo(tx, ty);
            ctx.stroke();

            ctx.globalAlpha = fade;
            ctx.drawImage(dotSprites[0], meteor.x - 5, meteor.y - 5, 10, 10);
            ctx.globalAlpha = 1;
          }
        }
      }
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(Math.max((now - prev) / 1000, 0), 0.05);
      prev = now;

      // Skip all canvas work while tab is hidden or a theme transition canvas is flying
      if (!document.hidden && !pausedRef.current) {
        renderStars(dt);
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    // Draw initial sky frame then smoothly fade opacity-0 -> opacity-95
    renderStars(0);
    const fadeRaf = window.requestAnimationFrame(() => {
      setVisible(true);
    });

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.cancelAnimationFrame(fadeRaf);
      window.cancelAnimationFrame(rafId);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
      window.removeEventListener("resize", handleResize);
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
