"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowRight,
  BookOpen,
  Box,
  Gavel,
  Globe,
  Home,
  LogOut,
  Menu,
  Minus,
  MoonStar,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { getWallet } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import { FREE_SHIPPING_THRESHOLD, formatMoney } from "@/lib/format";
import { BrandLockup, BrandMark, SmartPhoto } from "@/components/BrandMark";
import { BilingualRuntime } from "@/components/BilingualRuntime";
import { DynamicCursorController } from "@/components/DynamicCursorController";

const DynamicHypeFoxCompanion = dynamic(
  () =>
    import("@/components/mascot/HypeFoxCompanion").then(
      (mod) => mod.HypeFoxCompanion
    ),
  { ssr: false }
);

const DynamicStarfieldNight = dynamic(
  () =>
    import("@/components/StarfieldNight").then((mod) => mod.StarfieldNight),
  { ssr: false }
);

function DeferredHypeFox() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    let idleId = 0;

    const mount = () => {
      if (!cancelled) setReady(true);
    };

    const schedule = () => {
      const ric = (
        window as Window & {
          requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        }
      ).requestIdleCallback;
      if (typeof ric === "function") {
        idleId = ric(mount, { timeout: 600 });
      } else {
        timer = window.setTimeout(mount, 220);
      }
    };

    const onLoad = () => {
      timer = window.setTimeout(schedule, 140);
    };

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", onLoad);
      if (timer) window.clearTimeout(timer);
      const cic = (
        window as Window & { cancelIdleCallback?: (id: number) => void }
      ).cancelIdleCallback;
      if (idleId && typeof cic === "function") cic(idleId);
    };
  }, []);

  return ready ? <DynamicHypeFoxCompanion /> : null;
}

function LazyStarfieldNight() {
  const { theme } = useTheme();
  return theme === "dark" ? <DynamicStarfieldNight /> : null;
}

const NAV_ITEMS: Array<{
  href: string;
  vi: string;
  en: string;
  cursor?: "mascot" | "gavel";
}> = [
  { href: "/blindbox", vi: "Blindbox", en: "Blindbox", cursor: "mascot" },
  { href: "/auctions", vi: "Đấu giá", en: "Auctions", cursor: "gavel" },
  { href: "/marketplace", vi: "Sàn đồ cũ", en: "Marketplace" },
  { href: "/journal", vi: "Tạp chí", en: "Journal" },
  { href: "/policies", vi: "An toàn & Chính sách", en: "Trust & Safety" },
];

export function StoreShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    return (
      <div className="relative min-h-dvh text-ink">
        <div className="h2h-holo-backdrop opacity-75" aria-hidden="true" />
        <LazyStarfieldNight />
        <BilingualRuntime />
        <DynamicCursorController />
        <div id="main-content" tabIndex={-1} className="relative z-10">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col text-ink">
      <div className="h2h-holo-backdrop" aria-hidden="true" />
      <LazyStarfieldNight />
      <BilingualRuntime />
      <DynamicCursorController />
      <div className="relative z-10 flex min-h-dvh flex-col">
        <SiteHeader />
        <main id="main-content" tabIndex={-1} className="flex-1 pb-20 md:pb-0">
          {children}
        </main>
        <SiteFooter />
        <MobileBottomNav />
        <DeferredHypeFox />
        <CartDrawer />
      </div>
    </div>
  );
}

function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { token, user, openAuth, logout } = useAuth();
  const { totalCount, openDrawer } = useCart();
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme, preloadTransition } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [passes, setPasses] = useState(0);
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const isStaff = Boolean(
    user?.roles.some((role) => ["ADMIN", "SHOP_OPERATOR", "MODERATOR"].includes(role))
  );

  useEffect(() => {
    if (!token) {
      setWalletBalance(null);
      setPasses(0);
      return;
    }
    let active = true;
    getWallet(token)
      .then((w) => {
        if (active) {
          setWalletBalance(w.balance_minor);
          setPasses(w.session_passes);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [token, pathname]);

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      if (detailsRef.current?.open && !detailsRef.current.contains(event.target as Node)) {
        detailsRef.current.removeAttribute("open");
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, []);

  const submitSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const q = searchText.trim();
    setSearchOpen(false);
    setMenuOpen(false);
    router.push(q ? `/marketplace?q=${encodeURIComponent(q)}` : "/marketplace");
  };

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-surface/72 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-1.5 px-2 min-[375px]:px-3 sm:h-16 sm:gap-3 sm:px-6 lg:gap-4 lg:px-8">
        <Link
          href="/"
          aria-label="Hype2Hand"
          className="inline-flex min-h-10 shrink-0 items-center rounded-md sm:min-h-11"
        >
          <span className="inline-flex items-center gap-1 min-[360px]:gap-1.5 sm:hidden">
            <span className="shrink-0 [&_svg]:size-6 min-[360px]:[&_svg]:size-7">
              <BrandMark size="sm" />
            </span>
            <span className="font-display text-[13px] min-[360px]:text-[14.5px] min-[390px]:text-base font-semibold tracking-tight whitespace-nowrap text-ink">
              Hype<span className="text-rust">2</span>Hand
            </span>
          </span>
          <span className="hidden sm:inline-flex">
            <BrandLockup />
          </span>
        </Link>

        <nav aria-label={t("Điều hướng chính", "Primary navigation")} className="hidden items-center gap-0.5 lg:flex xl:gap-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                data-cursor={item.cursor}
                aria-current={active ? "page" : undefined}
                className={`h2h-nav-link inline-flex min-h-11 items-center rounded-md px-2 text-sm font-medium whitespace-nowrap transition-colors xl:px-3 xl:text-[15px] ${
                  active ? "text-rust" : "text-ink hover:text-rust"
                }`}
              >
                {t(item.vi, item.en)}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-[3px] min-[360px]:gap-1 sm:gap-1.5">
          {/* VI / EN Bilingual Segmented Switcher (always visible & compact on 320px-430px) */}
          <div
            role="group"
            data-no-translate="true"
            aria-label={t("Chọn ngôn ngữ Tiếng Việt hoặc Tiếng Anh", "Switch language between Vietnamese and English")}
            className="inline-flex h-7 min-[360px]:h-8 items-center rounded-full border border-ink/15 bg-surface/85 p-0.5 text-xs font-semibold shadow-xs backdrop-blur-md sm:h-10"
          >
            <button
              type="button"
              onClick={() => setLocale("vi")}
              aria-pressed={locale === "vi"}
              className={`h2h-btn inline-flex h-6 min-[360px]:h-7 items-center rounded-full px-1 min-[360px]:px-1.5 font-mono text-[10px] font-bold tracking-wide sm:h-8 sm:px-2.5 sm:text-[11px] ${
                locale === "vi"
                  ? "bg-ink text-paper shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              VI
            </button>
            <button
              type="button"
              onClick={() => setLocale("en")}
              aria-pressed={locale === "en"}
              className={`h2h-btn inline-flex h-6 min-[360px]:h-7 items-center rounded-full px-1 min-[360px]:px-1.5 font-mono text-[10px] font-bold tracking-wide sm:h-8 sm:px-2.5 sm:text-[11px] ${
                locale === "en"
                  ? "bg-ink text-paper shadow-xs"
                  : "text-muted hover:text-ink"
              }`}
            >
              EN
            </button>
          </div>

          {/* Light / Starry Night Dark Mode Toggle */}
          <button
            type="button"
            data-no-translate="true"
            onClick={toggleTheme}
            onMouseEnter={preloadTransition}
            onFocus={preloadTransition}
            aria-pressed={theme === "dark"}
            aria-label={
              theme === "dark"
                ? t("Chuyển sang giao diện Sáng", "Switch to Light Mode")
                : t("Chuyển sang giao diện Đêm sao Tối", "Switch to Starry Night Dark Mode")
            }
            title={
              theme === "dark"
                ? t("Chế độ Sáng (Hoàng hôn Hologram)", "Light Mode (Sunset Hologram)")
                : t("Chế độ Tối (Đêm sao Tím Xanh)", "Dark Mode (Starry Violet-Blue)")
            }
            className={`h2h-btn relative grid size-7 min-[360px]:size-[30px] min-[390px]:size-8 shrink-0 place-items-center rounded-full border shadow-xs backdrop-blur-md sm:size-10 ${
              theme === "dark"
                ? "border-indigo-300/35 bg-indigo-500/20 text-sky-200 hover:border-sky-300/60 hover:bg-indigo-500/30"
                : "border-ink/15 bg-surface/85 text-ink hover:border-rust/45 hover:bg-sand"
            }`}
          >
            {theme === "dark" ? (
              <Sun aria-hidden="true" className="size-3.5 min-[360px]:size-4 text-amber-300 sm:size-[17px]" />
            ) : (
              <MoonStar aria-hidden="true" className="size-3.5 min-[360px]:size-4 text-indigo-600 sm:size-[17px]" />
            )}
          </button>

          <button
            type="button"
            aria-label={searchOpen ? t("Đóng tìm kiếm", "Close search") : t("Tìm sản phẩm", "Search items")}
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((prev) => !prev)}
            className="h2h-btn grid size-7 min-[360px]:size-[30px] min-[390px]:size-8 shrink-0 place-items-center rounded-lg border border-transparent text-ink hover:border-ink/15 hover:bg-sand sm:size-10"
          >
            <Search aria-hidden="true" className="size-3.5 min-[360px]:size-4 sm:size-[18px]" />
          </button>

          {token && walletBalance !== null && (
            <Link
              href="/account"
              className="hidden min-h-11 items-center gap-2 rounded-lg border border-ink/12 bg-sand px-3 text-sm font-medium text-ink transition-colors hover:border-rust/40 xl:inline-flex"
            >
              <Wallet size={16} aria-hidden="true" className="text-rust" />
              <span className="font-mono tabular-nums">{formatMoney(walletBalance)}</span>
              {passes > 0 && (
                <span className="rounded-full bg-verified-soft px-2 py-0.5 text-[13px] font-medium text-verified-ink">
                  {passes} vé
                </span>
              )}
            </Link>
          )}

          <button
            type="button"
            aria-label={t(
              `Mở giỏ hàng, hiện có ${totalCount} sản phẩm`,
              `Open cart, currently ${totalCount} items`
            )}
            onClick={openDrawer}
            className="h2h-btn relative inline-flex size-7 min-[360px]:size-[30px] min-[390px]:size-8 shrink-0 items-center justify-center rounded-lg border border-ink/15 bg-surface text-sm font-medium text-ink hover:border-rust/50 sm:h-11 sm:w-auto sm:min-w-11 sm:gap-1.5 sm:px-3"
          >
            <ShoppingBag aria-hidden="true" className="size-3.5 min-[360px]:size-4 sm:size-[18px]" />
            <span className="pointer-events-none absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rust px-1 font-mono text-[9px] font-bold leading-none text-paper shadow-xs tabular-nums sm:static sm:h-auto sm:min-w-0 sm:bg-transparent sm:p-0 sm:text-sm sm:font-medium sm:text-ink sm:shadow-none">
              {totalCount}
            </span>
          </button>

          {token ? (
            <details ref={detailsRef} className="relative shrink-0">
              <summary
                aria-label={t("Menu tài khoản", "Account menu")}
                className="grid size-7 min-[360px]:size-[30px] min-[390px]:size-8 list-none place-items-center rounded-lg border border-ink/15 bg-surface text-ink hover:border-rust/50 sm:size-11 [&::-webkit-details-marker]:hidden"
              >
                <UserRound aria-hidden="true" className="size-3.5 min-[360px]:size-4 sm:size-[18px]" />
              </summary>
              <div className="absolute right-0 z-40 mt-2 w-64 max-w-[calc(100vw-1rem)] rounded-xl border border-ink/15 bg-surface p-2 text-sm shadow-xl">
                <div className="border-b border-ink/10 px-3 py-2.5">
                  <p className="truncate font-medium text-ink">{user?.display_name ?? "Tài khoản H²H"}</p>
                  <p className="mt-0.5 break-all text-[13px] text-muted">
                    {user?.email || user?.roles.join(", ")}
                  </p>
                  {walletBalance !== null && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-sand px-2 py-0.5 font-mono text-xs font-semibold text-ink tabular-nums">
                      <Wallet size={12} aria-hidden="true" className="text-rust" />
                      {formatMoney(walletBalance)}
                      {passes > 0 ? ` · ${passes} vé` : ""}
                    </p>
                  )}
                </div>
                <div className="mt-1 space-y-0.5">
                  <Link
                    href="/account"
                    onClick={() => detailsRef.current?.removeAttribute("open")}
                    className="flex min-h-11 items-center gap-2 rounded-lg px-3 font-medium text-ink hover:bg-sand"
                  >
                    <Wallet size={16} aria-hidden="true" /> Ví & Đơn hàng
                  </Link>
                  {isStaff && (
                    <Link
                      href="/admin"
                      onClick={() => detailsRef.current?.removeAttribute("open")}
                      className="flex min-h-11 items-center gap-2 rounded-lg px-3 font-medium text-rust hover:bg-sand"
                    >
                      <ShieldCheck size={16} aria-hidden="true" /> Bảng quản trị
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      detailsRef.current?.removeAttribute("open");
                      void logout();
                    }}
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left font-medium text-danger hover:bg-danger-soft"
                  >
                    <LogOut size={16} aria-hidden="true" /> Đăng xuất
                  </button>
                </div>
              </div>
            </details>
          ) : (
            <button
              type="button"
              onClick={() => openAuth("login")}
              aria-label={t("Đăng nhập", "Sign in")}
              title={t("Đăng nhập", "Sign in")}
              className="h2h-btn inline-flex size-7 min-[360px]:size-[30px] min-[390px]:size-8 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-rust text-sm font-medium text-paper hover:bg-rust-hover sm:h-11 sm:w-auto sm:px-4"
            >
              <UserRound aria-hidden="true" className="size-3.5 min-[360px]:size-4 sm:hidden" />
              <span className="hidden sm:inline">{t("Đăng nhập", "Sign in")}</span>
            </button>
          )}

          <button
            type="button"
            aria-label={menuOpen ? t("Đóng menu", "Close menu") : t("Mở menu điều hướng", "Open navigation menu")}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="h2h-btn grid size-7 min-[360px]:size-[30px] min-[390px]:size-8 shrink-0 place-items-center rounded-lg border border-ink/15 text-ink sm:size-11 lg:hidden"
          >
            {menuOpen ? (
              <X aria-hidden="true" className="size-4 sm:size-[19px]" />
            ) : (
              <Menu aria-hidden="true" className="size-4 sm:size-[19px]" />
            )}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="border-t border-ink/10 bg-sand/70 px-3 py-2.5 sm:px-6 sm:py-3 lg:px-8">
          <form
            onSubmit={submitSearch}
            className="mx-auto flex max-w-2xl items-center gap-2"
            role="search"
          >
            <label htmlFor="header-search-input" className="sr-only">
              Tìm sản phẩm đồ cũ hoặc chủ đề
            </label>
            <input
              id="header-search-input"
              type="search"
              autoFocus
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm áo khoác vintage, máy ảnh film, đồ sưu tầm…"
              className="min-h-10 min-w-0 flex-1 rounded-lg border border-ink/20 bg-surface px-3 text-sm text-ink sm:min-h-11 sm:px-4 sm:text-base"
            />
            <button
              type="submit"
              className="h2h-btn inline-flex min-h-10 shrink-0 items-center justify-center rounded-lg bg-rust px-3.5 text-sm font-medium text-paper hover:bg-rust-hover sm:min-h-11 sm:px-5"
            >
              Tìm kiếm
            </button>
          </form>
        </div>
      )}

      {menuOpen && (
        <nav
          aria-label={t("Menu di động", "Mobile menu")}
          className="border-t border-ink/12 bg-paper px-4 py-4 lg:hidden"
        >
          {/* Mobile Language & Theme Controls */}
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-ink/12 bg-surface/80 px-3 py-2.5">
            <div className="inline-flex items-center gap-2 text-sm font-medium text-ink">
              <Globe size={16} aria-hidden="true" className="text-rust" />
              <span>{t("Ngôn ngữ", "Language")}</span>
            </div>
            <div
              role="group"
              data-no-translate="true"
              aria-label={t("Chọn ngôn ngữ", "Select language")}
              className="inline-flex items-center rounded-full border border-ink/15 bg-paper p-0.5"
            >
              <button
                type="button"
                onClick={() => setLocale("vi")}
                aria-pressed={locale === "vi"}
                className={`rounded-full px-3 py-1 font-mono text-xs font-bold ${
                  locale === "vi" ? "bg-ink text-paper" : "text-muted"
                }`}
              >
                VI
              </button>
              <button
                type="button"
                onClick={() => setLocale("en")}
                aria-pressed={locale === "en"}
                className={`rounded-full px-3 py-1 font-mono text-xs font-bold ${
                  locale === "en" ? "bg-ink text-paper" : "text-muted"
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  data-cursor={item.cursor}
                  onClick={() => setMenuOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 items-center rounded-lg px-3 text-base font-medium ${
                    active ? "bg-sand text-rust" : "text-ink hover:bg-sand"
                  }`}
                >
                  {t(item.vi, item.en)}
                </Link>
              );
            })}
            {!token && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  openAuth("login");
                }}
                className="mt-2 inline-flex min-h-12 w-full items-center justify-center rounded-lg bg-rust px-4 text-base font-medium text-paper"
              >
                {t("Đăng nhập tài khoản", "Sign in to account")}
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

function CartDrawer() {
  const {
    items,
    drawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
    subtotal,
    shippingMinor,
    grandTotal,
  } = useCart();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDrawer();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  if (!drawerOpen) return null;

  const remainingForFreeShip = Math.max(0, FREE_SHIPPING_THRESHOLD + 1 - subtotal);

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex justify-end bg-ink/50 backdrop-blur-[2px]"
      onClick={(event) => {
        if (event.target === event.currentTarget) closeDrawer();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
        className="flex h-full w-full max-w-[100vw] flex-col bg-paper text-ink shadow-2xl sm:max-w-md"
      >
        <div className="flex items-center justify-between border-b border-ink/12 px-4 py-3.5 sm:px-5 sm:py-4">
          <h2 id="cart-drawer-title" className="text-lg font-semibold sm:text-xl">
            Giỏ hàng của bạn
          </h2>
          <button
            type="button"
            aria-label="Đóng giỏ hàng"
            onClick={closeDrawer}
            className="h2h-btn grid size-10 place-items-center rounded-lg border border-ink/15 hover:bg-sand sm:size-11"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5">
          {items.length === 0 ? (
            <div className="py-12 text-center">
              <ShoppingBag className="mx-auto size-10 text-muted" aria-hidden="true" />
              <p className="mt-4 text-base font-medium text-ink">Giỏ hàng đang trống</p>
              <p className="mt-1 text-sm text-muted">
                Chọn hộp Blindbox kiểm định hoặc một món đồ cũ độc bản để bắt đầu.
              </p>
              <div className="mt-6 flex flex-col gap-2">
                <Link
                  href="/blindbox"
                  data-cursor="mascot"
                  onClick={closeDrawer}
                  className="h2h-btn inline-flex min-h-11 items-center justify-center rounded-lg bg-rust px-4 text-sm font-medium text-paper hover:bg-rust-hover"
                >
                  Khám phá Blindbox
                </Link>
                <Link
                  href="/marketplace"
                  onClick={closeDrawer}
                  className="h2h-btn inline-flex min-h-11 items-center justify-center rounded-lg border border-ink/20 px-4 text-sm font-medium text-ink hover:bg-sand"
                >
                  Xem sàn đồ cũ
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-sand px-3.5 py-2.5 text-sm text-ink">
                {shippingMinor === 0 ? (
                  <span className="font-medium text-verified-ink">
                    Đơn hàng đã đủ điều kiện miễn phí vận chuyển (trên 500.000₫).
                  </span>
                ) : (
                  <span>
                    Mua thêm{" "}
                    <strong className="font-mono tabular-nums">
                      {formatMoney(remainingForFreeShip)}
                    </strong>{" "}
                    để được miễn phí vận chuyển (phí chuẩn 30.000₫).
                  </span>
                )}
              </div>

              <ul className="divide-y divide-ink/10">
                {items.map((item) => (
                  <li key={item.key} className="flex gap-3.5 py-4">
                    <div className="w-20 shrink-0 overflow-hidden rounded-lg border border-ink/10">
                      <SmartPhoto src={item.image} alt={item.title} ratio="aspect-square" sizes="80px" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-muted">
                        {item.kind === "blindbox" ? "Blindbox B2C" : "Sàn đồ cũ"}
                      </p>
                      <p className="truncate text-base font-medium text-ink">{item.title}</p>
                      {item.variantLabel && (
                        <p className="text-sm text-muted">Phân loại: {item.variantLabel}</p>
                      )}
                      <p className="mt-1 font-mono text-sm font-semibold text-rust tabular-nums">
                        {formatMoney(item.priceMinor)}
                      </p>
                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <div className="inline-flex items-center rounded-lg border border-ink/20 bg-surface">
                          <button
                            type="button"
                            aria-label={`Giảm số lượng ${item.title}`}
                            onClick={() => updateQuantity(item.key, item.quantity - 1)}
                            className="grid size-9 place-items-center text-ink hover:bg-sand"
                          >
                            <Minus size={14} aria-hidden="true" />
                          </button>
                          <span className="min-w-8 text-center font-mono text-sm font-medium tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Tăng số lượng ${item.title}`}
                            disabled={item.quantity >= item.maxStock}
                            onClick={() => updateQuantity(item.key, item.quantity + 1)}
                            className="grid size-9 place-items-center text-ink hover:bg-sand disabled:opacity-40"
                          >
                            <Plus size={14} aria-hidden="true" />
                          </button>
                        </div>
                        <button
                          type="button"
                          aria-label={`Xóa ${item.title} khỏi giỏ hàng`}
                          onClick={() => removeItem(item.key)}
                          className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                        >
                          <Trash2 size={16} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-ink/12 bg-sand/60 px-5 py-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Tạm tính</dt>
                <dd className="font-mono font-medium tabular-nums">{formatMoney(subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted">Vận chuyển</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {shippingMinor === 0 ? "Miễn phí" : formatMoney(shippingMinor)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-ink/12 pt-2 text-base font-semibold">
                <dt>Tổng thanh toán</dt>
                <dd className="font-mono text-rust tabular-nums">{formatMoney(grandTotal)}</dd>
              </div>
            </dl>
            <Link
              href="/checkout"
              onClick={closeDrawer}
              className="h2h-btn mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-rust px-5 text-base font-medium text-paper hover:bg-rust-hover"
            >
              Tiến hành thanh toán <ArrowRight size={17} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function SiteFooter() {
  return (
    <footer className="h2h-obsidian mt-12 border-t border-ink/12 bg-ink text-paper sm:mt-16">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <div className="grid gap-8 md:grid-cols-[1.4fr_1fr_1fr] md:gap-10">
          <div className="min-w-0">
            <BrandLockup inverted />
            <p className="mt-3.5 max-w-md text-sm leading-relaxed text-paper/80 sm:mt-4 sm:text-base">
              Nền tảng đồ cũ kiểm định kết hợp Blindbox B2C tuyển chọn và sàn đấu giá C2C minh bạch với bảo vệ thanh toán Escrow 48 giờ.
            </p>
          </div>

          <div>
            <h3 className="text-base font-semibold text-paper">Khám phá</h3>
            <ul className="mt-3 space-y-2 text-sm text-paper/80">
              <li>
                <Link href="/blindbox" data-cursor="mascot" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Blindbox đồ cũ tuyển chọn
                </Link>
              </li>
              <li>
                <Link href="/auctions" data-cursor="gavel" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Phòng đấu giá C2C
                </Link>
              </li>
              <li>
                <Link href="/marketplace" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Sàn đồ cũ trực tiếp
                </Link>
              </li>
              <li>
                <Link href="/journal" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Tạp chí H²H
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-base font-semibold text-paper">Hỗ trợ & Chính sách</h3>
            <ul className="mt-3 space-y-2 text-sm text-paper/80">
              <li>
                <Link href="/policies" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Thanh toán, Bảo mật & Escrow 48h
                </Link>
              </li>
              <li>
                <Link href="/account" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Ví H²H & Đăng bán lại C2C
                </Link>
              </li>
              <li>
                <Link href="/admin" className="inline-flex min-h-10 items-center hover:text-paper hover:underline underline-offset-4">
                  Cổng quản trị vận hành
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-paper/15 pt-5 text-xs text-paper/70 sm:mt-10 sm:gap-4 sm:pt-6 sm:text-sm">
          <p className="break-words">© 2026 Hype2Hand · Đống Đa, Hà Nội · Liên hệ hỗ trợ: support@hype2hand.example</p>
          <p>Tuân thủ Nghị định 117/2025/NĐ-CP và Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15.</p>
        </div>
      </div>
    </footer>
  );
}

function MobileBottomNav() {
  const pathname = usePathname();
  const links = [
    { href: "/", label: "Trang chủ", Icon: Home, cursor: undefined },
    { href: "/blindbox", label: "Blindbox", Icon: Box, cursor: "mascot" as const },
    { href: "/auctions", label: "Đấu giá", Icon: Gavel, cursor: "gavel" as const },
    { href: "/marketplace", label: "Đồ cũ", Icon: ShoppingBag, cursor: undefined },
    { href: "/journal", label: "Tạp chí", Icon: BookOpen, cursor: undefined },
  ];

  return (
    <nav
      aria-label="Điều hướng nhanh di động"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink/12 bg-surface/75 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      {links.map(({ href, label, Icon, cursor }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            data-cursor={cursor}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[11px] min-[360px]:text-xs font-medium leading-tight whitespace-nowrap ${
              active ? "text-rust" : "text-ink"
            }`}
          >
            <Icon size={18} aria-hidden="true" />
            <span className="max-w-full truncate">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
