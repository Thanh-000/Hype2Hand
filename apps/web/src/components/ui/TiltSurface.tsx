"use client";

import { useEffect, useRef, type ReactNode } from "react";

interface TiltSurfaceProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}

/**
 * Editorial 3D tilt surface following immersive-3d-web micro-interaction guards:
 * - Writes transform directly to DOM ref in rAF (zero React re-renders per pointer move).
 * - Automatically skipped on touch/coarse pointers and prefers-reduced-motion.
 * - Instant tracking on move, ease-out-expo return on pointer leave.
 */
export function TiltSurface({
  children,
  className = "",
  maxTilt = 5.5,
  glare = true,
}: TiltSurfaceProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const disabledRef = useRef(false);

  useEffect(() => {
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    disabledRef.current = coarse || reduced;
    return () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabledRef.current || e.pointerType === "touch") return;
    const node = cardRef.current;
    if (!node) return;
    const rect = node.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    const rx = (-py * maxTilt * 2).toFixed(2);
    const ry = (px * maxTilt * 2).toFixed(2);
    const gx = (((e.clientX - rect.left) / rect.width) * 100).toFixed(1);
    const gy = (((e.clientY - rect.top) / rect.height) * 100).toFixed(1);

    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    rafRef.current = window.requestAnimationFrame(() => {
      node.style.transition = "transform 60ms ease-out";
      node.style.transform = `perspective(920px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(0)`;
      if (glareRef.current) {
        glareRef.current.style.opacity = "1";
        glareRef.current.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255, 250, 240, 0.24), transparent 58%)`;
      }
    });
  };

  const handleLeave = () => {
    if (disabledRef.current) return;
    const node = cardRef.current;
    if (!node) return;
    if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    node.style.transition = "transform 360ms cubic-bezier(0.16, 1, 0.3, 1)";
    node.style.transform = "perspective(920px) rotateX(0deg) rotateY(0deg) translateZ(0)";
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {glare && (
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
        />
      )}
    </div>
  );
}
