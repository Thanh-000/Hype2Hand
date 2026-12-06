"use client";

import { useEffect, useRef } from "react";
import { useTheme } from "@/lib/theme";

type Star = {
  x: number;
  y: number;
  r: number;
  baseAlpha: number;
  speed: number;
  phase: number;
  tint: string;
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
];

/**
 * Ambient twinkling starfield + occasional shooting star layered over the
 * cosmic violet-blue hologram backdrop when Dark Mode is active.
 */
export function StarfieldNight() {
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (theme !== "dark") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const stars: Star[] = [];
    const buildStars = () => {
      stars.length = 0;
      const count = Math.min(180, Math.max(95, Math.floor((width * height) / 9200)));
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
          r: sparkle ? 1.55 + rand() * 1.1 : 0.55 + rand() * 1.25,
          baseAlpha: sparkle ? 0.62 + rand() * 0.34 : 0.24 + rand() * 0.58,
          speed: 0.7 + rand() * 1.9,
          phase: rand() * Math.PI * 2,
          tint: STAR_TINTS[i % STAR_TINTS.length],
          sparkle,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildStars();
    };
    resize();
    window.addEventListener("resize", resize);

    let meteor: ShootingStar | null = null;
    let nextMeteorAt = 2.8;
    let elapsed = 0;
    let prev = performance.now();
    let rafId = 0;

    const drawFrame = (now: number) => {
      const dt = Math.min(Math.max((now - prev) / 1000, 0), 0.05);
      prev = now;
      if (!document.hidden) {
        elapsed += dt;
        ctx.clearRect(0, 0, width, height);

        for (const s of stars) {
          const twinkle = reducedMotion
            ? 1
            : 0.58 + 0.42 * Math.sin(elapsed * s.speed + s.phase);
          const alpha = Math.min(1, s.baseAlpha * twinkle);

          ctx.fillStyle = `rgba(${s.tint}, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          ctx.fill();

          if (s.sparkle) {
            const arm = s.r * (3.1 + twinkle * 1.6);
            ctx.strokeStyle = `rgba(${s.tint}, ${(alpha * 0.65).toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.moveTo(s.x - arm, s.y);
            ctx.lineTo(s.x + arm, s.y);
            ctx.moveTo(s.x, s.y - arm);
            ctx.lineTo(s.x, s.y + arm);
            ctx.stroke();
          }
        }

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

              ctx.fillStyle = `rgba(255, 255, 255, ${fade.toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(meteor.x, meteor.y, 2.2, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    if (reducedMotion) {
      drawFrame(performance.now());
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [theme]);

  if (theme !== "dark") return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full opacity-95 transition-opacity duration-700"
    />
  );
}
