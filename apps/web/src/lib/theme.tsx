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

const STARDUST_PARTICLES = [
  { left: 16, bottom: 8, delay: 90, size: 5, driftX: -28 },
  { left: 24, bottom: 14, delay: 140, size: 7, driftX: -18 },
  { left: 31, bottom: 6, delay: 60, size: 4, driftX: -24 },
  { left: 38, bottom: 18, delay: 180, size: 6, driftX: -12 },
  { left: 43, bottom: 10, delay: 40, size: 8, driftX: -16 },
  { left: 47, bottom: 4, delay: 110, size: 5, driftX: -8 },
  { left: 50, bottom: 12, delay: 20, size: 9, driftX: 4 },
  { left: 53, bottom: 6, delay: 95, size: 5, driftX: 10 },
  { left: 57, bottom: 15, delay: 150, size: 7, driftX: 18 },
  { left: 62, bottom: 9, delay: 70, size: 6, driftX: 22 },
  { left: 69, bottom: 16, delay: 190, size: 4, driftX: 26 },
  { left: 76, bottom: 11, delay: 120, size: 7, driftX: 20 },
  { left: 83, bottom: 7, delay: 165, size: 5, driftX: 30 },
  { left: 45, bottom: 26, delay: 210, size: 6, driftX: -22 },
  { left: 55, bottom: 24, delay: 230, size: 6, driftX: 24 },
  { left: 35, bottom: 30, delay: 250, size: 5, driftX: -32 },
  { left: 65, bottom: 28, delay: 265, size: 5, driftX: 32 },
  { left: 50, bottom: 34, delay: 200, size: 8, driftX: -6 },
];

const CURTAIN_STARS = [
  { left: 8, top: 14, size: 2.5, delay: 0 },
  { left: 15, top: 42, size: 3.5, delay: 120 },
  { left: 22, top: 24, size: 2, delay: 80 },
  { left: 29, top: 68, size: 3, delay: 200 },
  { left: 36, top: 18, size: 4, delay: 60 },
  { left: 44, top: 52, size: 2.5, delay: 150 },
  { left: 52, top: 28, size: 3.5, delay: 90 },
  { left: 61, top: 16, size: 2.5, delay: 180 },
  { left: 68, top: 46, size: 4, delay: 40 },
  { left: 74, top: 72, size: 2.5, delay: 210 },
  { left: 81, top: 22, size: 3.5, delay: 110 },
  { left: 89, top: 38, size: 3, delay: 160 },
  { left: 93, top: 64, size: 2, delay: 70 },
  { left: 12, top: 78, size: 3, delay: 130 },
  { left: 41, top: 82, size: 3.5, delay: 190 },
  { left: 58, top: 66, size: 2.5, delay: 50 },
  { left: 86, top: 84, size: 3, delay: 140 },
];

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
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  // Hydrate saved theme from localStorage on client mount
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "dark" || saved === "light") {
        setThemeState(saved);
        applyDomTheme(saved);
      } else {
        applyDomTheme("light");
      }
    } catch {
      applyDomTheme("light");
    }
    return () => clearTimers();
  }, [clearTimers]);

  const setTheme = useCallback(
    (next: ThemeMode) => {
      if (next === theme) return;
      clearTimers();

      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage restrictions
      }

      if (reducedMotion) {
        setThemeState(next);
        applyDomTheme(next);
        setTransitionDir(null);
        return;
      }

      const dir: TransitionDirection = next === "dark" ? "to-dark" : "to-light";
      setTransitionKey((k) => k + 1);
      setTransitionDir(dir);

      // Flip actual page theme right as the rising starlight wave / dawn veil peaks across viewport
      const swapDelay = next === "dark" ? 470 : 320;
      const endDelay = next === "dark" ? 1180 : 780;

      const tSwap = window.setTimeout(() => {
        setThemeState(next);
        applyDomTheme(next);
      }, swapDelay);

      const tEnd = window.setTimeout(() => {
        setTransitionDir(null);
      }, endDelay);

      timersRef.current = [tSwap, tEnd];
    },
    [theme, clearTimers]
  );

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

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
        <StarlightTransitionOverlay key={transitionKey} direction={transitionDir} />
      )}
    </ThemeContext.Provider>
  );
}

function StarlightTransitionOverlay({
  direction,
}: {
  direction: Exclude<TransitionDirection, null>;
}) {
  if (direction === "to-light") {
    return (
      <div
        aria-hidden="true"
        data-theme-transition="to-light"
        className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
      >
        <div className="h2h-dawn-curtain absolute inset-0" />
        <div className="h2h-dawn-orb" />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-theme-transition="to-dark"
      className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
    >
      {/* Rising Starry Night & Violet-Blue Hologram Curtain pulled upward behind the comet */}
      <div className="h2h-star-curtain absolute inset-0">
        <div className="h2h-star-curtain-rim" />
        {CURTAIN_STARS.map((st, idx) => (
          <span
            key={idx}
            className="h2h-curtain-star"
            style={{
              left: `${st.left}%`,
              top: `${st.top}%`,
              width: `${st.size}px`,
              height: `${st.size}px`,
              animationDelay: `${st.delay}ms`,
            }}
          />
        ))}
      </div>

      {/* Flanking Companion Rising Star Trails */}
      <div className="h2h-side-comet h2h-side-comet-left">
        <span className="h2h-side-comet-head" />
        <span className="h2h-side-comet-tail" />
      </div>
      <div className="h2h-side-comet h2h-side-comet-right">
        <span className="h2h-side-comet-head" />
        <span className="h2h-side-comet-tail" />
      </div>

      {/* Main Hero Rising Star + Luminous Vertical Light Trail (từ dưới lên màn hình) */}
      <div className="h2h-rising-comet">
        <div className="h2h-rising-comet-aura" />
        <div className="h2h-rising-comet-tail" />
        <div className="h2h-rising-comet-beam" />
        <svg
          viewBox="0 0 120 120"
          className="h2h-rising-star-svg"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id="h2hStarCore" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="35%" stopColor="#BAE6FD" stopOpacity="0.95" />
              <stop offset="70%" stopColor="#A78BFA" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="54" fill="url(#h2hStarCore)" />
          {/* 4-point diamond star */}
          <path
            d="M60 4 L69 51 L116 60 L69 69 L60 116 L51 69 L4 60 L51 51 Z"
            fill="#FFFFFF"
          />
          {/* Secondary diagonal prism glint */}
          <path
            d="M60 22 L65 55 L98 60 L65 65 L60 98 L55 65 L22 60 L55 55 Z"
            fill="#E0F2FE"
            transform="rotate(45 60 60)"
            opacity="0.82"
          />
        </svg>
      </div>

      {/* Sparkling Stardust Embers Rising in the Comet's Wake */}
      {STARDUST_PARTICLES.map((p, idx) => (
        <span
          key={idx}
          className="h2h-stardust"
          style={
            {
              left: `${p.left}%`,
              bottom: `${p.bottom}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: `${p.delay}ms`,
              "--drift-x": `${p.driftX}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
