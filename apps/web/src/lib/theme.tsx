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
type ActiveDirection = Exclude<TransitionDirection, null>;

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
  const [warmupActive, setWarmupActive] = useState(false);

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

  // Hydrate saved theme from localStorage on client mount & lazily pre-warm
  // offscreen transition sprites + the single ImageShader GPU pipeline while idle.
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

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isLowEndOrMobile =
      window.innerWidth < 768 || (navigator.hardwareConcurrency || 4) <= 4;
    let warmTimer = 0;
    let idleId = 0;

    // Defer offscreen sprite + GPU warmup to idle on desktop only; skip eager startup warmup on mobile/low-end
    if (!reducedMotion && !isLowEndOrMobile && !gpuPipelineWarmed) {
      const runWarmup = () => {
        if (document.hidden || gpuPipelineWarmed) return;
        getSpritePack("to-dark");
        getSpritePack("to-light");
        setWarmupActive(true);
      };
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
          cancelIdleCallback?: (id: number) => void;
        }
      ).requestIdleCallback;
      if (typeof ric === "function") {
        idleId = ric(runWarmup, { timeout: 2200 });
      } else {
        warmTimer = window.setTimeout(runWarmup, 1800);
      }
    }

    return () => {
      if (warmTimer) window.clearTimeout(warmTimer);
      const cic = (
        window as Window & { cancelIdleCallback?: (id: number) => void }
      ).cancelIdleCallback;
      if (idleId && typeof cic === "function") cic(idleId);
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
      const dir: ActiveDirection = next === "dark" ? "to-dark" : "to-light";
      setTransitionKey((k) => k + 1);
      setTransitionDir(dir);
    },
    [commitThemeInstant]
  );

  const toggleTheme = useCallback(() => {
    setTheme(themeRef.current === "dark" ? "light" : "dark");
  }, [setTheme]);

  const handleTransitionSwap = useCallback(
    (dir: ActiveDirection) => {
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

  const handleWarmupDone = useCallback(() => {
    setWarmupActive(false);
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
      {warmupActive && !transitionDir && (
        <GpuPipelineWarmupCanvas onDone={handleWarmupDone} />
      )}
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
/* Pure drawImage Single-Pipeline 60fps Star-Comet / Dawn Transition          */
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

type SpritePack = {
  curtainTex: HTMLCanvasElement;
  cometBeamSprite: HTMLCanvasElement;
  sideCometSprite: HTMLCanvasElement | null;
  starCoreSprite: HTMLCanvasElement;
  sparkSprite: HTMLCanvasElement;
};

const CURTAIN_TEX_W = 512;
const CURTAIN_TEX_H = 640;
const CURTAIN_APEX_FRAC = 48 / CURTAIN_TEX_H; // 0.075
const CURTAIN_SIDE_FRAC = 108 / CURTAIN_TEX_H; // 0.16875

// Module-level sprite cache baked ONCE on CPU (`willReadFrequently: true`) so
// Skia Graphite/Dawn compiles ZERO clip/stroke/gradient/blend shaders on click.
const SPRITE_PACK_CACHE: Partial<Record<ActiveDirection, SpritePack>> = {};
let gpuPipelineWarmed = false;

// 28 deterministic stardust embers rising in the comet's wake
const STARDUST_EMBERS: EmberSpec[] = Array.from({ length: 28 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898 + 1.7) * 43758.5453;
  const r1 = s1 - Math.floor(s1);
  const s2 = Math.sin(i * 78.233 + 3.1) * 43758.5453;
  const r2 = s2 - Math.floor(s2);
  const s3 = Math.sin(i * 39.425 + 5.9) * 43758.5453;
  const r3 = s3 - Math.floor(s3);
  const centered = i % 5 !== 0;
  const xFrac = centered ? 0.3 + r1 * 0.4 : 0.1 + r1 * 0.8;
  return {
    xFrac,
    startYFrac: 0.92 + r2 * 0.24,
    riseFrac: 0.72 + r3 * 0.44,
    driftX: (xFrac - 0.5) * 95 + (r2 - 0.5) * 34,
    size: 4.5 + r3 * 6.5,
    delay: (i % 14) * 0.022,
    phase: r1 * Math.PI * 2,
    twinkleFreq: 8 + r2 * 10,
  };
});

// 32 subtle stars painted inside the rising midnight sky curtain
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

function createCpuCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  return [off, off.getContext("2d", { willReadFrequently: true })];
}

function drawFourPointPath(
  g: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  rotation: number,
  fillStyle: string
) {
  g.save();
  g.translate(cx, cy);
  g.rotate(rotation);
  g.beginPath();
  g.moveTo(0, -outerR);
  g.lineTo(innerR, -innerR);
  g.lineTo(outerR, 0);
  g.lineTo(innerR, innerR);
  g.lineTo(0, outerR);
  g.lineTo(-innerR, innerR);
  g.lineTo(-outerR, 0);
  g.lineTo(-innerR, -innerR);
  g.closePath();
  g.fillStyle = fillStyle;
  g.fill();
  g.restore();
}

function buildCurtainTexture(isDark: boolean): HTMLCanvasElement {
  const [off, g] = createCpuCanvas(CURTAIN_TEX_W, CURTAIN_TEX_H);
  if (!g) return off;

  const sideY = 108;
  const ctrlY = -12; // Midpoint at x=256 is 0.5*108 + 0.5*(-12) = 48px

  // 1) Curved deep midnight sky or warm sunrise curtain with soft radial nebulae baked in
  g.save();
  g.beginPath();
  g.moveTo(0, CURTAIN_TEX_H);
  g.lineTo(0, sideY);
  g.quadraticCurveTo(CURTAIN_TEX_W * 0.5, ctrlY, CURTAIN_TEX_W, sideY);
  g.lineTo(CURTAIN_TEX_W, CURTAIN_TEX_H);
  g.closePath();

  const skyGrad = g.createLinearGradient(0, 48, 0, CURTAIN_TEX_H);
  if (isDark) {
    skyGrad.addColorStop(0, "#151A4A");
    skyGrad.addColorStop(0.42, "#0D1234");
    skyGrad.addColorStop(1, "#090E28");
  } else {
    skyGrad.addColorStop(0, "#FFF8F0");
    skyGrad.addColorStop(0.5, "#FFEBD7");
    skyGrad.addColorStop(1, "#FFE1C6");
  }
  g.fillStyle = skyGrad;
  g.fill();

  g.clip();
  const drawNebula = (
    cx: number,
    cy: number,
    r: number,
    c0: string,
    c1: string,
    c2: string
  ) => {
    const ng = g.createRadialGradient(cx, cy, 0, cx, cy, r);
    ng.addColorStop(0, c0);
    ng.addColorStop(0.48, c1);
    ng.addColorStop(1, c2);
    g.fillStyle = ng;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
  };

  if (isDark) {
    drawNebula(96, 280, 210, "rgba(139, 92, 246, 0.36)", "rgba(99, 102, 241, 0.14)", "rgba(79, 70, 229, 0)");
    drawNebula(412, 235, 195, "rgba(56, 189, 248, 0.28)", "rgba(37, 99, 235, 0.12)", "rgba(30, 58, 138, 0)");
    drawNebula(280, 510, 200, "rgba(139, 92, 246, 0.28)", "rgba(99, 102, 241, 0.1)", "rgba(79, 70, 229, 0)");
  } else {
    drawNebula(110, 290, 210, "rgba(255, 174, 96, 0.42)", "rgba(255, 210, 132, 0.18)", "rgba(255, 174, 96, 0)");
    drawNebula(405, 250, 190, "rgba(255, 152, 138, 0.28)", "rgba(255, 200, 158, 0.12)", "rgba(255, 152, 138, 0)");
    drawNebula(260, 500, 200, "rgba(255, 196, 118, 0.34)", "rgba(255, 222, 162, 0.14)", "rgba(255, 196, 118, 0)");
  }
  g.restore();

  // 2) Luminous 3-layer curved aurora / sunrise horizon rim baked directly along the arch
  const outerGrad = g.createLinearGradient(0, 0, CURTAIN_TEX_W, 0);
  const midGrad = g.createLinearGradient(0, 0, CURTAIN_TEX_W, 0);
  const coreGrad = g.createLinearGradient(0, 0, CURTAIN_TEX_W, 0);

  if (isDark) {
    outerGrad.addColorStop(0, "rgba(99, 102, 241, 0.08)");
    outerGrad.addColorStop(0.24, "rgba(139, 92, 246, 0.44)");
    outerGrad.addColorStop(0.5, "rgba(125, 211, 252, 0.68)");
    outerGrad.addColorStop(0.76, "rgba(96, 165, 250, 0.44)");
    outerGrad.addColorStop(1, "rgba(99, 102, 241, 0.08)");

    midGrad.addColorStop(0, "rgba(139, 92, 246, 0.14)");
    midGrad.addColorStop(0.28, "rgba(167, 139, 250, 0.78)");
    midGrad.addColorStop(0.5, "rgba(224, 242, 254, 0.96)");
    midGrad.addColorStop(0.72, "rgba(125, 211, 252, 0.78)");
    midGrad.addColorStop(1, "rgba(99, 102, 241, 0.14)");

    coreGrad.addColorStop(0, "rgba(186, 230, 253, 0)");
    coreGrad.addColorStop(0.22, "rgba(224, 242, 254, 0.72)");
    coreGrad.addColorStop(0.5, "rgba(255, 255, 255, 1)");
    coreGrad.addColorStop(0.78, "rgba(224, 242, 254, 0.72)");
    coreGrad.addColorStop(1, "rgba(186, 230, 253, 0)");
  } else {
    outerGrad.addColorStop(0, "rgba(251, 146, 60, 0.1)");
    outerGrad.addColorStop(0.26, "rgba(253, 186, 116, 0.5)");
    outerGrad.addColorStop(0.5, "rgba(254, 240, 138, 0.76)");
    outerGrad.addColorStop(0.74, "rgba(253, 186, 116, 0.5)");
    outerGrad.addColorStop(1, "rgba(251, 146, 60, 0.1)");

    midGrad.addColorStop(0, "rgba(251, 146, 60, 0.16)");
    midGrad.addColorStop(0.28, "rgba(254, 215, 170, 0.8)");
    midGrad.addColorStop(0.5, "rgba(255, 255, 255, 0.98)");
    midGrad.addColorStop(0.72, "rgba(254, 215, 170, 0.8)");
    midGrad.addColorStop(1, "rgba(251, 146, 60, 0.16)");

    coreGrad.addColorStop(0, "rgba(255, 247, 237, 0)");
    coreGrad.addColorStop(0.24, "rgba(254, 243, 199, 0.76)");
    coreGrad.addColorStop(0.5, "rgba(255, 255, 255, 1)");
    coreGrad.addColorStop(0.76, "rgba(254, 243, 199, 0.76)");
    coreGrad.addColorStop(1, "rgba(255, 247, 237, 0)");
  }

  g.save();
  g.globalCompositeOperation = "lighter";
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(-10, sideY + 2);
  g.quadraticCurveTo(CURTAIN_TEX_W * 0.5, ctrlY, CURTAIN_TEX_W + 10, sideY + 2);

  g.globalAlpha = 0.44;
  g.lineWidth = 38;
  g.strokeStyle = outerGrad;
  g.stroke();

  g.globalAlpha = 0.78;
  g.lineWidth = 13;
  g.strokeStyle = midGrad;
  g.stroke();

  g.globalAlpha = 0.96;
  g.lineWidth = 3;
  g.strokeStyle = coreGrad;
  g.stroke();
  g.restore();

  return off;
}

function buildCometBeamSprite(isDark: boolean): HTMLCanvasElement {
  const w = 160;
  const h = 384;
  const cx = w * 0.5;
  const [off, g] = createCpuCanvas(w, h);
  if (!g) return off;

  g.globalCompositeOperation = "lighter";

  // Soft outer feathered vertical light column (3 stacked soft widths for zero hard edge)
  const outerLayers = [
    { topW: 44, botW: 78, alpha: 0.24 },
    { topW: 28, botW: 52, alpha: 0.36 },
    { topW: 16, botW: 30, alpha: 0.46 },
  ];
  const outerGrad = g.createLinearGradient(cx, 0, cx, h);
  if (isDark) {
    outerGrad.addColorStop(0, "rgba(125, 211, 252, 0.85)");
    outerGrad.addColorStop(0.28, "rgba(139, 92, 246, 0.56)");
    outerGrad.addColorStop(0.68, "rgba(59, 130, 246, 0.2)");
    outerGrad.addColorStop(1, "rgba(30, 27, 75, 0)");
  } else {
    outerGrad.addColorStop(0, "rgba(254, 240, 138, 0.85)");
    outerGrad.addColorStop(0.36, "rgba(251, 146, 60, 0.48)");
    outerGrad.addColorStop(0.76, "rgba(251, 146, 60, 0.14)");
    outerGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
  }

  for (const layer of outerLayers) {
    g.globalAlpha = layer.alpha;
    g.beginPath();
    g.moveTo(cx - layer.topW, 6);
    g.lineTo(cx + layer.topW, 6);
    g.lineTo(cx + layer.botW, h);
    g.lineTo(cx - layer.botW, h);
    g.closePath();
    g.fillStyle = outerGrad;
    g.fill();
  }

  // Glowing mid comet ribbon
  const ribbonGrad = g.createLinearGradient(cx, 0, cx, h * 0.88);
  if (isDark) {
    ribbonGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    ribbonGrad.addColorStop(0.18, "rgba(186, 230, 253, 0.9)");
    ribbonGrad.addColorStop(0.5, "rgba(167, 139, 250, 0.56)");
    ribbonGrad.addColorStop(0.84, "rgba(79, 70, 229, 0.16)");
    ribbonGrad.addColorStop(1, "rgba(79, 70, 229, 0)");
  } else {
    ribbonGrad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
    ribbonGrad.addColorStop(0.24, "rgba(254, 240, 138, 0.8)");
    ribbonGrad.addColorStop(0.66, "rgba(251, 146, 60, 0.28)");
    ribbonGrad.addColorStop(1, "rgba(251, 146, 60, 0)");
  }
  g.globalAlpha = 1;
  g.beginPath();
  g.moveTo(cx - 10, 0);
  g.lineTo(cx + 10, 0);
  g.lineTo(cx + 2.2, h * 0.88);
  g.lineTo(cx - 2.2, h * 0.88);
  g.closePath();
  g.fillStyle = ribbonGrad;
  g.fill();

  // Razor-sharp incandescent inner white streak
  const coreGrad = g.createLinearGradient(cx, 0, cx, h * 0.56);
  coreGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
  coreGrad.addColorStop(0.4, isDark ? "rgba(224, 242, 254, 0.78)" : "rgba(254, 249, 195, 0.78)");
  coreGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
  g.beginPath();
  g.moveTo(cx - 3.6, 0);
  g.lineTo(cx + 3.6, 0);
  g.lineTo(cx + 0.7, h * 0.56);
  g.lineTo(cx - 0.7, h * 0.56);
  g.closePath();
  g.fillStyle = coreGrad;
  g.fill();

  return off;
}

function buildSideCometSprite(): HTMLCanvasElement {
  const w = 44;
  const h = 240;
  const cx = w * 0.5;
  const headY = 22;
  const [off, g] = createCpuCanvas(w, h);
  if (!g) return off;

  g.globalCompositeOperation = "lighter";

  // Slim luminous vertical light tail
  const tailGrad = g.createLinearGradient(cx, headY, cx, h);
  tailGrad.addColorStop(0, "rgba(255, 255, 255, 0.94)");
  tailGrad.addColorStop(0.24, "rgba(125, 211, 252, 0.7)");
  tailGrad.addColorStop(0.64, "rgba(139, 92, 246, 0.3)");
  tailGrad.addColorStop(1, "rgba(79, 70, 229, 0)");
  g.beginPath();
  g.moveTo(cx - 3, headY);
  g.lineTo(cx + 3, headY);
  g.lineTo(cx + 0.7, h);
  g.lineTo(cx - 0.7, h);
  g.closePath();
  g.fillStyle = tailGrad;
  g.fill();

  // Soft cyan-white comet head glow
  const headGrad = g.createRadialGradient(cx, headY, 0, cx, headY, 20);
  headGrad.addColorStop(0, "rgba(255, 255, 255, 1)");
  headGrad.addColorStop(0.32, "rgba(165, 243, 252, 0.86)");
  headGrad.addColorStop(0.68, "rgba(167, 139, 250, 0.36)");
  headGrad.addColorStop(1, "rgba(79, 70, 229, 0)");
  g.fillStyle = headGrad;
  g.fillRect(0, 0, w, 44);

  return off;
}

function buildStarCoreSprite(isDark: boolean): HTMLCanvasElement {
  const size = 224;
  const half = size * 0.5;
  const [off, g] = createCpuCanvas(size, size);
  if (!g) return off;

  // Radiant outer bloom halo
  const halo = g.createRadialGradient(half, half, 0, half, half, half);
  if (isDark) {
    halo.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    halo.addColorStop(0.2, "rgba(186, 230, 253, 0.86)");
    halo.addColorStop(0.46, "rgba(139, 92, 246, 0.42)");
    halo.addColorStop(0.75, "rgba(79, 70, 229, 0.12)");
    halo.addColorStop(1, "rgba(79, 70, 229, 0)");
  } else {
    halo.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    halo.addColorStop(0.22, "rgba(254, 240, 138, 0.86)");
    halo.addColorStop(0.5, "rgba(251, 146, 60, 0.42)");
    halo.addColorStop(0.78, "rgba(249, 115, 22, 0.1)");
    halo.addColorStop(1, "rgba(249, 115, 22, 0)");
  }
  g.fillStyle = halo;
  g.fillRect(0, 0, size, size);

  // Crisp 4-point crystalline white diamond star + diagonal prism glint
  drawFourPointPath(g, half, half, 54, 8.8, 0, "#FFFFFF");
  g.globalAlpha = 0.86;
  drawFourPointPath(
    g,
    half,
    half,
    33,
    5.4,
    Math.PI * 0.25,
    isDark ? "#E0F2FE" : "#FEF3C7"
  );
  g.globalAlpha = 1;

  return off;
}

function buildSparkSprite(isDark: boolean): HTMLCanvasElement {
  const size = 32;
  const half = size * 0.5;
  const [off, g] = createCpuCanvas(size, size);
  if (!g) return off;

  const grad = g.createRadialGradient(half, half, 0, half, half, half);
  if (isDark) {
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.32, "rgba(165, 243, 252, 0.88)");
    grad.addColorStop(0.68, "rgba(167, 139, 250, 0.36)");
    grad.addColorStop(1, "rgba(79, 70, 229, 0)");
  } else {
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.34, "rgba(253, 224, 71, 0.84)");
    grad.addColorStop(0.7, "rgba(251, 146, 60, 0.32)");
    grad.addColorStop(1, "rgba(249, 115, 22, 0)");
  }
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return off;
}

function getSpritePack(direction: ActiveDirection): SpritePack {
  const cached = SPRITE_PACK_CACHE[direction];
  if (cached) return cached;
  const isDark = direction === "to-dark";
  const pack: SpritePack = {
    curtainTex: buildCurtainTexture(isDark),
    cometBeamSprite: buildCometBeamSprite(isDark),
    sideCometSprite: isDark ? buildSideCometSprite() : null,
    starCoreSprite: buildStarCoreSprite(isDark),
    sparkSprite: buildSparkSprite(isDark),
  };
  SPRITE_PACK_CACHE[direction] = pack;
  return pack;
}

/**
 * Invisible GPU-accelerated 260x260 canvas (sized above Chromium's 128x129
 * ShouldAccelerate threshold, displayed at 2x2px with 0.002 opacity) mounted
 * briefly during post-load idle (3 frames) to pre-compile Skia Graphite/Dawn's
 * `ImageShader + source-over` RenderPipeline before the user clicks Moon/Sun.
 */
function GpuPipelineWarmupCanvas({ onDone }: { onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) {
      onDoneRef.current();
      return;
    }
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) {
      gpuPipelineWarmed = true;
      onDoneRef.current();
      return;
    }

    const darkPack = getSpritePack("to-dark");
    const lightPack = getSpritePack("to-light");
    let raf1 = 0;
    let raf2 = 0;
    let raf3 = 0;

    raf1 = window.requestAnimationFrame(() => {
      ctx.clearRect(0, 0, 260, 260);
      // Warm opaque & translucent axis-aligned drawImage + edge-clipped drawImage
      ctx.globalAlpha = 1;
      ctx.drawImage(darkPack.curtainTex, 0, -24, 260, 320);
      ctx.globalAlpha = 0.85;
      ctx.drawImage(darkPack.cometBeamSprite, 80, 20, 100, 220);
      if (darkPack.sideCometSprite) {
        ctx.drawImage(darkPack.sideCometSprite, 24, 40, 32, 160);
      }
      ctx.drawImage(darkPack.sparkSprite, 40, 40, 16, 16);
      // Warm rotated translucent drawImage
      ctx.save();
      ctx.translate(130, 130);
      ctx.rotate(0.45);
      ctx.globalAlpha = 0.78;
      ctx.drawImage(darkPack.starCoreSprite, -64, -64, 128, 128);
      ctx.restore();
      ctx.globalAlpha = 1;

      raf2 = window.requestAnimationFrame(() => {
        ctx.clearRect(0, 0, 260, 260);
        ctx.globalAlpha = 0.65;
        ctx.drawImage(lightPack.curtainTex, 0, 0, 260, 260);
        ctx.drawImage(lightPack.cometBeamSprite, 90, 20, 80, 180);
        ctx.drawImage(lightPack.sparkSprite, 60, 60, 18, 18);
        ctx.save();
        ctx.translate(130, 130);
        ctx.rotate(0.85);
        ctx.drawImage(lightPack.starCoreSprite, -56, -56, 112, 112);
        ctx.restore();
        ctx.globalAlpha = 1;

        raf3 = window.requestAnimationFrame(() => {
          gpuPipelineWarmed = true;
          onDoneRef.current();
        });
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.cancelAnimationFrame(raf3);
    };
  }, []);

  return (
    <canvas
      ref={ref}
      width={260}
      height={260}
      aria-hidden="true"
      className="pointer-events-none fixed right-0 bottom-0 z-[119]"
      style={{ width: 2, height: 2, opacity: 0.002 }}
    />
  );
}

function StarlightTransitionCanvas({
  direction,
  onSwap,
  onComplete,
}: {
  direction: ActiveDirection;
  onSwap: (dir: ActiveDirection) => void;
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
    const sprites = getSpritePack(direction);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let isMobile = width < 768;
    let dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      isMobile = width < 768;
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    let startTime = -1;
    let swapped = false;
    let finished = false;
    let rafId = 0;

    const finishImmediately = () => {
      if (finished) return;
      finished = true;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (!swapped) {
        swapped = true;
        onSwapRef.current(direction);
      }
      onCompleteRef.current();
    };

    // If tab backgrounds mid-transition, finish cleanly without spinning background rAF
    const onVisibility = () => {
      if (document.hidden) {
        finishImmediately();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    const drawSideComet = (
      xPos: number,
      progress: number,
      delay: number,
      alphaScale: number
    ) => {
      if (!sprites.sideCometSprite || alphaScale <= 0.01) return;
      const localP = clamp01((progress - delay) / (swapPoint - delay * 0.4));
      if (localP <= 0) return;
      const ease = 0.25 * easeOutCubic(localP) + 0.75 * easeInOutCubic(localP);
      const headY = height * (1.06 - 1.28 * ease);
      const spriteH = height * 0.3;
      const spriteW = 44;
      if (headY - 24 > height || headY + spriteH < -40) return;

      const fade = Math.sin(Math.min(1, localP * 1.08) * Math.PI) * alphaScale;
      if (fade <= 0.01) return;

      ctx.globalAlpha = fade;
      ctx.drawImage(
        sprites.sideCometSprite,
        xPos - spriteW * 0.5,
        headY - spriteH * (22 / 240),
        spriteW,
        spriteH
      );
    };

    const drawFrame = (now: number) => {
      if (startTime < 0) {
        // Seed 16ms forward on first paint so bottom edge lights up immediately on click
        startTime = now - 16;
      }

      const elapsed = Math.max(0, now - startTime);
      const progress = clamp01(elapsed / totalDuration);

      ctx.clearRect(0, 0, width, height);

      // Phase 1 (0 -> swapPoint): rising star-comet & curved aurora horizon sweeps bottom -> top
      const p1 = clamp01(progress / swapPoint);
      const sweep = 0.22 * easeOutCubic(p1) + 0.78 * easeInOutCubic(p1);

      // Phase 2 (dissolveStart -> 1): silky dissolve revealing swapped page underneath
      const dissolveP =
        progress <= dissolveStart
          ? 0
          : clamp01((progress - dissolveStart) / (1 - dissolveStart));
      const curtainAlpha = 1 - easeInOutCubic(dissolveP);

      const starX = width * 0.5;
      const starY = height * (1.08 - 1.32 * sweep);

      // Pre-baked curved curtain + glowing aurora rim directly anchored to starY
      const drawH = height * 1.44;
      const apexOffset = drawH * CURTAIN_APEX_FRAC;
      const sideOffset = drawH * CURTAIN_SIDE_FRAC;
      const apexY = starY + height * 0.015;
      const drawTopY = apexY - apexOffset;
      const sideY = drawTopY + sideOffset;

      // 1) Sky Curtain + Curved Luminous Aurora Horizon Rim (single drawImage — ZERO clip/stroke!)
      if (curtainAlpha > 0.004 && drawTopY < height + 16) {
        ctx.globalAlpha = curtainAlpha;
        ctx.drawImage(sprites.curtainTex, 0, drawTopY, width, drawH);

        // Subtle painted stars inside the midnight curtain using analytical parabola bound (zero clip!)
        if (isDark) {
          const domeDelta = sideY - apexY;
          const starStep = isMobile ? 2 : 1;
          for (let i = 0; i < CURTAIN_STARS.length; i += starStep) {
            const st = CURTAIN_STARS[i];
            const sy = st.yFrac * height;
            const u = 2 * st.xFrac - 1;
            const rimYAtX = apexY + domeDelta * u * u;
            if (sy < rimYAtX + 10) continue;

            const sx = st.xFrac * width;
            const twinkle = 0.55 + 0.45 * Math.sin(progress * 11 + st.phase);
            ctx.globalAlpha = curtainAlpha * (st.bright ? 0.92 : 0.64) * twinkle;
            const sz = st.size * (0.85 + 0.25 * twinkle);
            ctx.drawImage(sprites.sparkSprite, sx - sz, sy - sz, sz * 2, sz * 2);
          }
        }
      }

      // 2) Flanking Companion Side Star-Streaks (Light -> Dark)
      if (isDark && progress < 0.78) {
        const sideAlpha = progress > 0.56 ? clamp01(1 - (progress - 0.56) / 0.22) : 1;
        drawSideComet(width * 0.22, progress, 0.055, sideAlpha);
        drawSideComet(width * 0.78, progress, 0.09, sideAlpha);
      }

      // 3) Hero Vertical Comet Light Trail + Rotating Radiant 4-Point Crystalline Star
      if (progress < 0.78) {
        const heroFadeIn = clamp01(progress / 0.07);
        const heroFadeOut = progress > 0.54 ? clamp01(1 - (progress - 0.54) / 0.24) : 1;
        const heroAlpha = heroFadeIn * heroFadeOut;

        if (heroAlpha > 0.01) {
          const beamW = isDark ? 156 : 192;
          const tailLen = height * (isDark ? 0.6 : 0.48);

          ctx.globalAlpha = heroAlpha;
          ctx.drawImage(
            sprites.cometBeamSprite,
            starX - beamW * 0.5,
            starY - 4,
            beamW,
            tailLen
          );

          const scale = 0.84 + 0.24 * Math.sin(p1 * Math.PI);
          const starR =
            Math.min(126, Math.max(78, Math.min(width, height) * 0.138)) * scale;
          const rot = p1 * Math.PI * 0.72;

          ctx.save();
          ctx.translate(starX, starY);
          ctx.rotate(rot);
          ctx.globalAlpha = heroAlpha;
          ctx.drawImage(sprites.starCoreSprite, -starR, -starR, starR * 2, starR * 2);
          ctx.restore();
        }
      }

      // 4) Delicate Glowing Stardust Embers Rising & Gently Shimmering Out
      const emberCount = isMobile
        ? isDark
          ? 14
          : 10
        : isDark
        ? STARDUST_EMBERS.length
        : 20;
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
        const emberAlpha = env * twinkle * (isDark ? 0.94 : 0.8);
        if (emberAlpha <= 0.01) continue;

        const sz = e.size * (0.75 + 0.35 * Math.sin(localP * Math.PI));
        ctx.globalAlpha = emberAlpha;
        ctx.drawImage(sprites.sparkSprite, ex - sz, ey - sz, sz * 2, sz * 2);
      }

      ctx.globalAlpha = 1;

      // Trigger exact 1-frame theme swap the moment the opaque curtain covers 100% of screen
      if (!swapped && progress >= swapPoint) {
        swapped = true;
        onSwapRef.current(direction);
      }

      if (progress < 1 && !finished) {
        rafId = window.requestAnimationFrame(drawFrame);
      } else {
        finishImmediately();
      }
    };

    if (document.hidden) {
      finishImmediately();
    } else {
      rafId = window.requestAnimationFrame(drawFrame);
    }

    return () => {
      finished = true;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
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
