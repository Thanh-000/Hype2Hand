"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ThemeMode = "light" | "dark";
type TransitionDirection = "to-dark" | "to-light" | null;

type ThemeContextValue = {
  theme: ThemeMode;
  isTransitioning: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
};

const STORAGE_KEY = "h2h_theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}

function applyDomTheme(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", mode === "dark" ? "#0B1026" : "#FAF9F6");
  }
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [transitionDir, setTransitionDir] = useState<TransitionDirection>(null);
  const [transitionKey, setTransitionKey] = useState(0);

  const themeRef = useRef<ThemeMode>("light");
  const transitioningRef = useRef(false);
  const swapCleanupRafRef = useRef(0);

  const clearSwapCleanup = useCallback(() => {
    if (swapCleanupRafRef.current) {
      window.cancelAnimationFrame(swapCleanupRafRef.current);
      swapCleanupRafRef.current = 0;
    }
  }, []);

  const commitThemeInstant = useCallback(
    (next: ThemeMode) => {
      themeRef.current = next;
      if (typeof document === "undefined") {
        setThemeState(next);
        return;
      }

      const root = document.documentElement;
      root.classList.add("h2h-theme-swapping");
      applyDomTheme(next);
      setThemeState(next);

      // Keep transitions disabled for 2 rAFs so both DOM attribute invalidation
      // and React state commit complete cleanly with zero transition storms.
      clearSwapCleanup();
      swapCleanupRafRef.current = window.requestAnimationFrame(() => {
        swapCleanupRafRef.current = window.requestAnimationFrame(() => {
          root.classList.remove("h2h-theme-swapping");
          swapCleanupRafRef.current = 0;
        });
      });
    },
    [clearSwapCleanup]
  );

  // Hydrate saved theme from localStorage on client mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        themeRef.current = saved;
        setThemeState(saved);
        applyDomTheme(saved);
      } else {
        themeRef.current = "light";
        applyDomTheme("light");
      }
    } catch {
      themeRef.current = "light";
      applyDomTheme("light");
    }

    return () => {
      clearSwapCleanup();
      if (typeof document !== "undefined") {
        document.documentElement.classList.remove(
          "h2h-theme-swapping",
          "h2h-theme-transitioning"
        );
      }
    };
  }, [clearSwapCleanup]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      // Guard against rapid double-clicks during an active transition flight
      if (transitioningRef.current || next === themeRef.current) return;

      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reducedMotion || typeof window === "undefined") {
        commitThemeInstant(next);
        return;
      }

      transitioningRef.current = true;
      document.documentElement.classList.add("h2h-theme-transitioning");
      const dir: TransitionDirection = next === "dark" ? "to-dark" : "to-light";
      setTransitionKey((k) => k + 1);
      setTransitionDir(dir);
    },
    [commitThemeInstant]
  );

  const toggleTheme = useCallback(() => {
    setTheme(themeRef.current === "dark" ? "light" : "dark");
  }, [setTheme]);

  const handleTransitionSwap = useCallback(
    (dir: Exclude<TransitionDirection, null>) => {
      commitThemeInstant(dir === "to-dark" ? "dark" : "light");
    },
    [commitThemeInstant]
  );

  const handleTransitionComplete = useCallback(() => {
    transitioningRef.current = false;
    if (typeof document !== "undefined") {
      document.documentElement.classList.remove("h2h-theme-transitioning");
    }
    setTransitionDir(null);
  }, []);

  const value = useMemo(
    () => ({
      theme,
      isTransitioning: transitionDir !== null,
      setTheme,
      toggleTheme,
    }),
    [theme, transitionDir, setTheme, toggleTheme]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
      {transitionDir && (
        <StarlightTransitionCanvas
          key={transitionKey}
          direction={transitionDir}
          onSwap={handleTransitionSwap}
          onComplete={handleTransitionComplete}
        />
      )}
    </ThemeContext.Provider>
  );
}

/* ========================================================================== */
/* Hardware-Accelerated Single-Canvas 60fps Star-Comet / Dawn Transition      */
/* ========================================================================== */

type EmberSpec = {
  xFrac: number;
  startYFrac: number;
  riseFrac: number;
  driftX: number;
  size: number;
  delay: number;
  phase: number;
  twinkleFreq: number;
};

type CurtainStarSpec = {
  xFrac: number;
  yFrac: number;
  size: number;
  phase: number;
  bright: boolean;
};

// 28 deterministic stardust embers rising in the comet's wake (no per-mount allocations)
const STARDUST_EMBERS: EmberSpec[] = Array.from({ length: 28 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 1.7) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(i * 78.233 + 3.1) * 43758.5453;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin(i * 39.425 + 5.9) * 43758.5453;
  const r3 = s3 - Math.floor(s3);
  // Concentrate ~60% near the central comet beam corridor, rest flanking softly
  const centered = i % 5 !== 0;
  const xFrac = centered ? 0.3 + r1 * 0.4 : 0.1 + r1 * 0.8;
  return {
    xFrac,
    startYFrac: 0.92 + r2 * 0.24,
    riseFrac: 0.72 + r3 * 0.44,
    driftX: (xFrac - 0.5) * 95 + (r2 - 0.5) * 34,
    size: 4 + r3 * 6.5,
    delay: (i % 14) * 0.022,
    phase: r1 * Math.PI * 2,
    twinkleFreq: 8 + r2 * 10,
  };
});

// 32 subtle stars painted directly inside the rising midnight sky curtain
const CURTAIN_STARS: CurtainStarSpec[] = Array.from({ length: 32 }, (_, i) => {
  const s1 = Math.sin(i * 91.73 + 2.3) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(i * 47.11 + 8.7) * 43758.5453;
  const r2 = s2 - Math.floor(s2);
  return {
    xFrac: 0.04 + r1 * 0.92,
    yFrac: 0.05 + r2 * 0.9,
    size: i % 5 === 0 ? 5.8 : 2.8 + (i % 3) * 1.1,
    phase: r1 * Math.PI * 2,
    bright: i % 5 === 0,
  };
});

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const u = 1 - t;
  return 1 - u * u * u;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createRadialSprite(
  size: number,
  stops: ReadonlyArray<readonly [number, string]>
): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const g = off.getContext("2d");
  if (!g) return off;
  const half = size * 0.5;
  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return off;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rotation: number,
  fillStyle: string
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.moveTo(0, -outerR);
  ctx.lineTo(innerR, -innerR);
  ctx.lineTo(outerR, 0);
  ctx.lineTo(innerR, innerR);
  ctx.lineTo(0, outerR);
  ctx.lineTo(-innerR, innerR);
  ctx.lineTo(-outerR, 0);
  ctx.lineTo(-innerR, -innerR);
  ctx.closePath();
  ctx.fillStyle = fillStyle;
  ctx.fill();
  ctx.restore();
}

function StarlightTransitionCanvas({
  direction,
  onSwap,
  onComplete,
}: {
  direction: Exclude<TransitionDirection, null>;
  onSwap: (dir: Exclude<TransitionDirection, null>) => void;
  onComplete: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onSwapRef = useRef(onSwap);
  const onCompleteRef = useRef(onComplete);
  onSwapRef.current = onSwap;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      onSwapRef.current(direction);
      onCompleteRef.current();
      return;
    }

    const isDark = direction === "to-dark";
    const totalDuration = isDark ? 880 : 680;
    const swapPoint = isDark ? 0.58 : 0.56;
    const dissolveStart = isDark ? 0.62 : 0.6;

    // Pre-render ultra-lightweight radial glow textures ONCE (eliminates blur/shadowBlur)
    const heroHaloSprite = isDark
      ? createRadialSprite(128, [
          [0, "rgba(255, 255, 255, 0.98)"],
          [0.2, "rgba(186, 230, 253, 0.85)"],
          [0.48, "rgba(139, 92, 246, 0.42)"],
          [0.76, "rgba(79, 70, 229, 0.12)"],
          [1, "rgba(79, 70, 229, 0)"],
        ])
      : createRadialSprite(128, [
          [0, "rgba(255, 255, 255, 0.98)"],
          [0.24, "rgba(254, 240, 138, 0.84)"],
          [0.54, "rgba(251, 146, 60, 0.42)"],
          [0.8, "rgba(249, 115, 22, 0.1)"],
          [1, "rgba(249, 115, 22, 0)"],
        ]);

    const sparkSprite = isDark
      ? createRadialSprite(32, [
          [0, "rgba(255, 255, 255, 1)"],
          [0.32, "rgba(165, 243, 252, 0.85)"],
          [0.68, "rgba(167, 139, 250, 0.35)"],
          [1, "rgba(79, 70, 229, 0)"],
        ])
      : createRadialSprite(32, [
          [0, "rgba(255, 255, 255, 1)"],
          [0.34, "rgba(253, 224, 71, 0.82)"],
          [0.7, "rgba(251, 146, 60, 0.32)"],
          [1, "rgba(249, 115, 22, 0)"],
        ]);

    const nebulaA = isDark
      ? createRadialSprite(160, [
          [0, "rgba(139, 92, 246, 0.38)"],
          [0.48, "rgba(99, 102, 241, 0.16)"],
          [1, "rgba(79, 70, 229, 0)"],
        ])
      : createRadialSprite(160, [
          [0, "rgba(255, 174, 96, 0.44)"],
          [0.5, "rgba(255, 210, 132, 0.2)"],
          [1, "rgba(255, 174, 96, 0)"],
        ]);

    const nebulaB = isDark
      ? createRadialSprite(160, [
          [0, "rgba(56, 189, 248, 0.28)"],
          [0.5, "rgba(37, 99, 235, 0.14)"],
          [1, "rgba(30, 58, 138, 0)"],
        ])
      : createRadialSprite(160, [
          [0, "rgba(255, 152, 138, 0.3)"],
          [0.52, "rgba(255, 200, 158, 0.14)"],
          [1, "rgba(255, 152, 138, 0)"],
        ]);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let skyGradient: CanvasGradient;
    let rimOuterGrad: CanvasGradient;
    let rimMidGrad: CanvasGradient;
    let rimCoreGrad: CanvasGradient;

    const buildGradients = () => {
      skyGradient = ctx.createLinearGradient(0, 0, 0, height);
      if (isDark) {
        skyGradient.addColorStop(0, "#141846");
        skyGradient.addColorStop(0.45, "#0D1234");
        skyGradient.addColorStop(1, "#090E28");
      } else {
        skyGradient.addColorStop(0, "#FFF7EE");
        skyGradient.addColorStop(0.5, "#FFEBD7");
        skyGradient.addColorStop(1, "#FFE1C6");
      }

      rimOuterGrad = ctx.createLinearGradient(0, 0, width, 0);
      rimMidGrad = ctx.createLinearGradient(0, 0, width, 0);
      rimCoreGrad = ctx.createLinearGradient(0, 0, width, 0);

      if (isDark) {
        rimOuterGrad.addColorStop(0, "rgba(99, 102, 241, 0.08)");
        rimOuterGrad.addColorStop(0.26, "rgba(139, 92, 246, 0.42)");
        rimOuterGrad.addColorStop(0.5, "rgba(125, 211, 252, 0.62)");
        rimOuterGrad.addColorStop(0.74, "rgba(96, 165, 250, 0.42)");
        rimOuterGrad.addColorStop(1, "rgba(99, 102, 241, 0.08)");

        rimMidGrad.addColorStop(0, "rgba(139, 92, 246, 0.12)");
        rimMidGrad.addColorStop(0.28, "rgba(167, 139, 250, 0.72)");
        rimMidGrad.addColorStop(0.5, "rgba(224, 242, 254, 0.94)");
        rimMidGrad.addColorStop(0.72, "rgba(125, 211, 252, 0.74)");
        rimMidGrad.addColorStop(1, "rgba(99, 102, 241, 0.12)");

        rimCoreGrad.addColorStop(0, "rgba(186, 230, 253, 0)");
        rimCoreGrad.addColorStop(0.22, "rgba(224, 242, 254, 0.68)");
        rimCoreGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
        rimCoreGrad.addColorStop(0.78, "rgba(224, 242, 254, 0.68)");
        rimCoreGrad.addColorStop(1, "rgba(186, 230, 253, 0)");
      } else {
        rimOuterGrad.addColorStop(0, "rgba(251, 146, 60, 0.1)");
        rimOuterGrad.addColorStop(0.28, "rgba(253, 186, 116, 0.48)");
        rimOuterGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.72)");
        rimOuterGrad.addColorStop(0.72, "rgba(253, 186, 116, 0.48)");
        rimOuterGrad.addColorStop(1, "rgba(251, 146, 60, 0.1)");

        rimMidGrad.addColorStop(0, "rgba(251, 146, 60, 0.16)");
        rimMidGrad.addColorStop(0.3, "rgba(254, 215, 170, 0.78)");
        rimMidGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.95)");
        rimMidGrad.addColorStop(0.7, "rgba(254, 215, 170, 0.78)");
        rimMidGrad.addColorStop(1, "rgba(251, 146, 60, 0.16)");

        rimCoreGrad.addColorStop(0, "rgba(255, 247, 237, 0)");
        rimCoreGrad.addColorStop(0.25, "rgba(254, 243, 199, 0.72)");
        rimCoreGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
        rimCoreGrad.addColorStop(0.75, "rgba(254, 243, 199, 0.72)");
        rimCoreGrad.addColorStop(1, "rgba(255, 247, 237, 0)");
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
      buildGradients();
    };
    resize();
    window.addEventListener("resize", resize);

    let startTime = -1;
    let swapped = false;
    let rafId = 0;

    const drawSideComet = (
      xPos: number,
      progress: number,
      delay: number,
      alphaScale: number
    ) => {
      const localP = clamp01((progress - delay) / (swapPoint - delay * 0.4));
      if (localP <= 0 || alphaScale <= 0.01) return;
      const ease = 0.45 * easeOutCubic(localP) + 0.55 * easeInOutCubic(localP);
      const headY = height * (1.06 - 1.24 * ease);
      const tailLen = height * 0.28;
      if (headY - 24 > height || headY + tailLen < -40) return;

      const fade = Math.sin(Math.min(1, localP * 1.08) * Math.PI) * alphaScale;
      if (fade <= 0.01) return;

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = fade;

      const tailGrad = ctx.createLinearGradient(xPos, headY, xPos, headY + tailLen);
      tailGrad.addColorStop(0, "rgba(255, 255, 255, 0.9)");
      tailGrad.addColorStop(0.26, "rgba(125, 211, 252, 0.65)");
      tailGrad.addColorStop(0.65, "rgba(139, 92, 246, 0.28)");
      tailGrad.addColorStop(1, "rgba(79, 70, 229, 0)");

      ctx.beginPath();
      ctx.moveTo(xPos - 2.6, headY);
      ctx.lineTo(xPos + 2.6, headY);
      ctx.lineTo(xPos + 0.6, headY + tailLen);
      ctx.lineTo(xPos - 0.6, headY + tailLen);
      ctx.closePath();
      ctx.fillStyle = tailGrad;
      ctx.fill();

      const headR = 16;
      ctx.drawImage(sparkSprite, xPos - headR, headY - headR, headR * 2, headR * 2);
      ctx.restore();
    };

    const drawFrame = (now: number) => {
      if (startTime < 0) {
        // Seed 16ms forward on first paint so bottom edge lights up immediately on click
        startTime = now - 16;
      }

      const elapsed = Math.max(0, now - startTime);
      const progress = clamp01(elapsed / totalDuration);

      ctx.clearRect(0, 0, width, height);

      // Phase 1 (0 -> swapPoint): rising star-comet & curved horizon sweeps bottom -> top
      const p1 = clamp01(progress / swapPoint);
      const sweep = 0.22 * easeOutCubic(p1) + 0.78 * easeInOutCubic(p1);

      // Phase 2 (dissolveStart -> 1): silky dissolve revealing swapped page underneath
      const dissolveP =
        progress <= dissolveStart
          ? 0
          : clamp01((progress - dissolveStart) / (1 - dissolveStart));
      const curtainAlpha = 1 - easeInOutCubic(dissolveP);

      const starX = width * 0.5;
      const starY = height * (1.08 - 1.26 * sweep);

      // Horizon rim directly attached to the rising star's exact Y-front
      const domeArc = Math.min(height * 0.085, 72) * Math.sin(p1 * Math.PI);
      const curtainApexY = p1 >= 1 ? -40 : Math.min(height + 24, starY + height * 0.015);
      const curtainSideY = p1 >= 1 ? -40 : curtainApexY + domeArc;

      // 1) Sky Curtain (Deep Starry Midnight Violet-Blue or Warm Sunset Pearl Dawn)
      if (curtainAlpha > 0.004 && curtainApexY < height + 20) {
        const isFullScreen = curtainSideY <= 0 && curtainApexY <= 0;
        ctx.save();
        ctx.globalAlpha = curtainAlpha;
        if (isFullScreen) {
          ctx.fillStyle = skyGradient;
          ctx.fillRect(0, 0, width, height);
        } else {
          ctx.beginPath();
          ctx.moveTo(0, height + 2);
          ctx.lineTo(0, curtainSideY);
          ctx.quadraticCurveTo(width * 0.5, curtainApexY - domeArc * 0.45, width, curtainSideY);
          ctx.lineTo(width, height + 2);
          ctx.closePath();
          ctx.fillStyle = skyGradient;
          ctx.fill();
          // Clip soft hologram nebula washes + subtle painted stars inside the rising curtain
          ctx.clip();
        }

        const nebSizeA = Math.max(width, height) * 0.62;
        const nebSizeB = Math.max(width, height) * 0.54;
        ctx.drawImage(
          nebulaA,
          width * 0.18 - nebSizeA * 0.5,
          height * 0.42 - nebSizeA * 0.5,
          nebSizeA,
          nebSizeA
        );
        ctx.drawImage(
          nebulaB,
          width * 0.8 - nebSizeB * 0.5,
          height * 0.34 - nebSizeB * 0.5,
          nebSizeB,
          nebSizeB
        );
        ctx.drawImage(
          nebulaA,
          width * 0.54 - nebSizeB * 0.45,
          height * 0.82 - nebSizeB * 0.45,
          nebSizeB * 0.9,
          nebSizeB * 0.9
        );

        if (isDark) {
          for (let i = 0; i < CURTAIN_STARS.length; i++) {
            const st = CURTAIN_STARS[i];
            const sy = st.yFrac * height;
            if (sy < curtainApexY - 12) continue;
            const sx = st.xFrac * width;
            const twinkle = 0.55 + 0.45 * Math.sin(progress * 11 + st.phase);
            ctx.globalAlpha = curtainAlpha * (st.bright ? 0.92 : 0.64) * twinkle;
            const sz = st.size * (0.85 + 0.25 * twinkle);
            ctx.drawImage(sparkSprite, sx - sz, sy - sz, sz * 2, sz * 2);
          }
        }
        ctx.restore();
      }

      // 2) Luminous Curved Horizon Aurora Rim (3 stacked soft strokes — zero blur filter!)
      if (p1 < 1 && curtainApexY < height + 30 && curtainSideY > -50) {
        const rimAlpha = Math.sin(Math.min(1, p1 * 1.04) * Math.PI);
        if (rimAlpha > 0.01) {
          const ctrlY = curtainApexY - domeArc * 0.45;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          ctx.lineCap = "round";

          ctx.beginPath();
          ctx.moveTo(-12, curtainSideY);
          ctx.quadraticCurveTo(width * 0.5, ctrlY, width + 12, curtainSideY);

          ctx.globalAlpha = 0.46 * rimAlpha;
          ctx.lineWidth = isDark ? 34 : 38;
          ctx.strokeStyle = rimOuterGrad;
          ctx.stroke();

          ctx.globalAlpha = 0.78 * rimAlpha;
          ctx.lineWidth = isDark ? 12 : 14;
          ctx.strokeStyle = rimMidGrad;
          ctx.stroke();

          ctx.globalAlpha = 0.95 * rimAlpha;
          ctx.lineWidth = 2.6;
          ctx.strokeStyle = rimCoreGrad;
          ctx.stroke();

          ctx.restore();
        }
      }

      // 3) Flanking Side Star-Streaks (Light -> Dark)
      if (isDark && progress < 0.78) {
        const sideAlpha = progress > 0.56 ? clamp01(1 - (progress - 0.56) / 0.22) : 1;
        drawSideComet(width * 0.22, progress, 0.055, sideAlpha);
        drawSideComet(width * 0.78, progress, 0.09, sideAlpha);
      }

      // 4) Hero Rising Vertical Comet Light Trail + Radiant 4-Point Crystalline Star
      if (progress < 0.78) {
        const heroFadeIn = clamp01(progress / 0.07);
        const heroFadeOut = progress > 0.54 ? clamp01(1 - (progress - 0.54) / 0.24) : 1;
        const heroAlpha = heroFadeIn * heroFadeOut;

        if (heroAlpha > 0.01) {
          const tailLen = height * (isDark ? 0.58 : 0.46);

          ctx.save();
          ctx.globalCompositeOperation = "lighter";

          // Broad atmospheric vertical light beam
          const beamTopW = isDark ? 34 : 44;
          const beamBotW = isDark ? 68 : 88;
          const beamGrad = ctx.createLinearGradient(starX, starY, starX, starY + tailLen);
          if (isDark) {
            beamGrad.addColorStop(0, "rgba(125, 211, 252, 0.46)");
            beamGrad.addColorStop(0.32, "rgba(139, 92, 246, 0.28)");
            beamGrad.addColorStop(0.68, "rgba(59, 130, 246, 0.11)");
            beamGrad.addColorStop(1, "rgba(30, 27, 75, 0)");
          } else {
            beamGrad.addColorStop(0, "rgba(254, 240, 138, 0.48)");
            beamGrad.addColorStop(0.38, "rgba(251, 146, 60, 0.24)");
            beamGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
          }
          ctx.globalAlpha = heroAlpha;
          ctx.beginPath();
          ctx.moveTo(starX - beamTopW, starY + 8);
          ctx.lineTo(starX + beamTopW, starY + 8);
          ctx.lineTo(starX + beamBotW, starY + tailLen);
          ctx.lineTo(starX - beamBotW, starY + tailLen);
          ctx.closePath();
          ctx.fillStyle = beamGrad;
          ctx.fill();

          // Luminous inner comet light trail (vệt sáng từ dưới lên)
          const innerTailLen = tailLen * 0.88;
          const ribbonGrad = ctx.createLinearGradient(
            starX,
            starY,
            starX,
            starY + innerTailLen
          );
          if (isDark) {
            ribbonGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
            ribbonGrad.addColorStop(0.16, "rgba(186, 230, 253, 0.88)");
            ribbonGrad.addColorStop(0.48, "rgba(167, 139, 250, 0.54)");
            ribbonGrad.addColorStop(0.8, "rgba(79, 70, 229, 0.18)");
            ribbonGrad.addColorStop(1, "rgba(79, 70, 229, 0)");
          } else {
            ribbonGrad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
            ribbonGrad.addColorStop(0.24, "rgba(254, 240, 138, 0.76)");
            ribbonGrad.addColorStop(0.65, "rgba(251, 146, 60, 0.28)");
            ribbonGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
          }
          ctx.beginPath();
          ctx.moveTo(starX - 9, starY);
          ctx.lineTo(starX + 9, starY);
          ctx.lineTo(starX + 2, starY + innerTailLen);
          ctx.lineTo(starX - 2, starY + innerTailLen);
          ctx.closePath();
          ctx.fillStyle = ribbonGrad;
          ctx.fill();

          // Incandescent razor core streak
          const coreLen = innerTailLen * 0.56;
          const coreGrad = ctx.createLinearGradient(starX, starY, starX, starY + coreLen);
          coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
          coreGrad.addColorStop(0.4, isDark ? "rgba(224, 242, 254, 0.72)" : "rgba(254, 249, 195, 0.72)");
          coreGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.beginPath();
          ctx.moveTo(starX - 3.2, starY);
          ctx.lineTo(starX + 3.2, starY);
          ctx.lineTo(starX + 0.6, starY + coreLen);
          ctx.lineTo(starX - 0.6, starY + coreLen);
          ctx.closePath();
          ctx.fillStyle = coreGrad;
          ctx.fill();

          // Radiant Star Head Aura Halo (blitted sprite — zero blur filter)
          const haloR = Math.min(126, Math.max(76, Math.min(width, height) * 0.135));
          ctx.globalAlpha = heroAlpha * 0.96;
          ctx.drawImage(
            heroHaloSprite,
            starX - haloR,
            starY - haloR,
            haloR * 2,
            haloR * 2
          );

          // Crisp rotating 4-point crystalline star + diagonal prism glint
          const scale = 0.84 + 0.24 * Math.sin(p1 * Math.PI);
          const rot = p1 * Math.PI * 0.72;
          ctx.globalAlpha = heroAlpha;
          drawFourPointStar(
            ctx,
            starX,
            starY,
            44 * scale,
            7.2 * scale,
            rot,
            "#FFFFFF"
          );
          ctx.globalAlpha = heroAlpha * 0.84;
          drawFourPointStar(
            ctx,
            starX,
            starY,
            27 * scale,
            4.5 * scale,
            rot + Math.PI * 0.25,
            isDark ? "#E0F2FE" : "#FEF3C7"
          );

          ctx.restore();
        }
      }

      // 5) 28 Delicate Glowing Stardust Embers Rising & Gently Shimmering Out
      const emberCount = isDark ? STARDUST_EMBERS.length : 20;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < emberCount; i++) {
        const e = STARDUST_EMBERS[i];
        const localP = clamp01((progress - e.delay) / (1 - e.delay));
        if (localP <= 0 || localP >= 1) continue;
        const riseEase = easeOutCubic(localP);
        const ex =
          e.xFrac * width +
          e.driftX * riseEase +
          Math.sin(localP * 6 + e.phase) * 8;
        const ey = (e.startYFrac - e.riseFrac * riseEase) * height;
        if (ey < -24 || ey > height + 24) continue;

        const env =
          localP < 0.18
            ? localP / 0.18
            : clamp01(1 - (localP - 0.18) / 0.82);
        const twinkle = 0.65 + 0.35 * Math.sin(localP * e.twinkleFreq + e.phase);
        const emberAlpha = env * twinkle * (isDark ? 0.92 : 0.78);
        if (emberAlpha <= 0.01) continue;

        const sz = e.size * (0.75 + 0.35 * Math.sin(localP * Math.PI));
        ctx.globalAlpha = emberAlpha;
        ctx.drawImage(sparkSprite, ex - sz, ey - sz, sz * 2, sz * 2);
      }
      ctx.restore();

      // Trigger exact 1-frame theme swap the moment the opaque curtain covers 100% of screen
      if (!swapped && progress >= swapPoint) {
        swapped = true;
        onSwapRef.current(direction);
      }

      if (progress < 1) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        if (!swapped) {
          swapped = true;
          onSwapRef.current(direction);
        }
        onCompleteRef.current();
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [direction]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-theme-transition={direction}
      className="pointer-events-none fixed inset-0 z-[120] h-full w-full"
      style={{ willChange: "opacity, transform", transform: "translateZ(0)" }}
    />
  );
}
