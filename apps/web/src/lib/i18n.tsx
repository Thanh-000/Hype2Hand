"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";

export type Locale = "vi" | "en";

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: (vi: string, en: string) => string;
};

const STORAGE_KEY = "h2h_locale";
const LocaleContext = createContext<LocaleContextValue | null>(null);

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error("useLocale must be used inside LocaleProvider");
  return ctx;
}

const ROUTE_TITLES: Record<string, { vi: string; en: string }> = {
  "/": {
    vi: "Hype2Hand — Đồ cũ kiểm định, Blindbox và Đấu giá C2C",
    en: "Hype2Hand — Verified Thrift, Blindbox & C2C Auctions",
  },
  "/blindbox": {
    vi: "Blindbox đồ cũ tuyển chọn · Hype2Hand",
    en: "Curated Secondhand Blindbox · Hype2Hand",
  },
  "/auctions": {
    vi: "Phòng đấu giá C2C · Hype2Hand",
    en: "C2C Auction Rooms · Hype2Hand",
  },
  "/marketplace": {
    vi: "Sàn đồ cũ đã kiểm định · Hype2Hand",
    en: "Verified Secondhand Marketplace · Hype2Hand",
  },
  "/journal": {
    vi: "Tạp chí H²H — Chuyện đồ cũ & Chuẩn kiểm định · Hype2Hand",
    en: "H²H Editorial Journal — Thrift Stories & Standards · Hype2Hand",
  },
  "/policies": {
    vi: "An toàn & Chính sách · Hype2Hand",
    en: "Trust & Safety Policies · Hype2Hand",
  },
  "/account": {
    vi: "Tài khoản & Ví H²H · Hype2Hand",
    en: "Account & H²H Wallet · Hype2Hand",
  },
  "/checkout": {
    vi: "Thanh toán Escrow 48h · Hype2Hand",
    en: "48h Escrow Checkout · Hype2Hand",
  },
  "/admin": {
    vi: "Bảng điều khiển vận hành · Hype2Hand",
    en: "Operations Console · Hype2Hand",
  },
};

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("vi");
  const pathname = usePathname();

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "en" || saved === "vi") {
        setLocaleState(saved);
        document.documentElement.lang = saved;
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
    const normalizedPath =
      pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
    const match = ROUTE_TITLES[normalizedPath];
    if (!match) return;

    const expectedTitle = match[locale];
    const syncTitle = () => {
      if (document.title !== expectedTitle) {
        document.title = expectedTitle;
      }
    };

    syncTitle();
    const rafId = window.requestAnimationFrame(syncTitle);

    // Only keep a live <head> observer when EN mode is active (Next.js App Router head
    // reconciliation writes Vietnamese metadata asynchronously on navigation).
    let headObserver: MutationObserver | null = null;
    if (locale === "en" && document.head) {
      headObserver = new MutationObserver(syncTitle);
      headObserver.observe(document.head, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      headObserver?.disconnect();
    };
  }, [locale, pathname]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
    if (typeof document !== "undefined") {
      document.documentElement.lang = next;
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale(locale === "vi" ? "en" : "vi");
  }, [locale, setLocale]);

  const t = useCallback(
    (vi: string, en: string) => (locale === "en" ? en : vi),
    [locale]
  );

  const value = useMemo(
    () => ({ locale, setLocale, toggleLocale, t }),
    [locale, setLocale, toggleLocale, t]
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}
