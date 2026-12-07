"use client";

import dynamic from "next/dynamic";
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
import type { ThemeTransitionDirection } from "@/components/ThemeTransitionCanvas";

export type ThemeMode = "light" | "dark";
type TransitionDirection = ThemeTransitionDirection | null;

type ThemeContextValue = {
  theme: ThemeMode;
  isTransitioning: boolean;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  preloadTransition: () => void;
};

const STORAGE_KEY = "h2h_theme";
const ThemeContext = createContext<ThemeContextValue | null>(null);

const DynamicStarlightTransitionCanvas = dynamic(
  () =>
    import("@/components/ThemeTransitionCanvas").then(
      (mod) => mod.StarlightTransitionCanvas
    ),
  { ssr: false }
);

let transitionPreloaded = false;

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

  const preloadTransition = useCallback(() => {
    if (transitionPreloaded || typeof window === "undefined") return;
    transitionPreloaded = true;
    void import("@/components/ThemeTransitionCanvas").catch(() => {
      transitionPreloaded = false;
    });
  }, []);

  const setTheme = useCallback(
    (next: ThemeMode) => {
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
      const dir: ThemeTransitionDirection = next === "dark" ? "to-dark" : "to-light";
      setTransitionKey((k) => k + 1);
      setTransitionDir(dir);
    },
    [commitThemeInstant]
  );

  const toggleTheme = useCallback(() => {
    setTheme(themeRef.current === "dark" ? "light" : "dark");
  }, [setTheme]);

  const handleTransitionSwap = useCallback(
    (dir: ThemeTransitionDirection) => {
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
      preloadTransition,
    }),
    [theme, transitionDir, setTheme, toggleTheme, preloadTransition]
  );

  return (
    <ThemeContext.Provider value={value}>
      {children}
      {transitionDir && (
        <DynamicStarlightTransitionCanvas
          key={transitionKey}
          direction={transitionDir}
          onSwap={handleTransitionSwap}
          onComplete={handleTransitionComplete}
        />
      )}
    </ThemeContext.Provider>
  );
}
