"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowDownWideNarrow,
  ArrowRight,
  ArrowUpNarrowWide,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Disc3,
  Gamepad2,
  Gem,
  Heart,
  Images,
  Lamp,
  LayoutGrid,
  Maximize2,
  Package,
  Plus,
  Puzzle,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  UserCheck,
  Watch,
  X,
} from "lucide-react";
import {
  createShoppingReview,
  listShoppingCategories,
  listShoppingProductReviews,
  listShoppingProducts,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  formatMoney,
  mapMarketProduct,
  type MarketProductViewModel,
} from "@/lib/format";
import type { ShoppingCategory, ShoppingReviewListResponse } from "@/lib/types";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";
import { GlassSelect, type GlassSelectOption } from "@/components/ui/GlassSelect";

type SortMode = "newest" | "price_asc" | "price_desc" | "rating";

const SORT_OPTIONS: GlassSelectOption<SortMode>[] = [
  { value: "newest", label: "Mới nhất", icon: <Clock size={14} aria-hidden="true" /> },
  {
    value: "price_asc",
    label: "Giá thấp đến cao",
    icon: <ArrowUpNarrowWide size={14} aria-hidden="true" />,
  },
  {
    value: "price_desc",
    label: "Giá cao đến thấp",
    icon: <ArrowDownWideNarrow size={14} aria-hidden="true" />,
  },
  { value: "rating", label: "Đánh giá cao nhất", icon: <Star size={14} aria-hidden="true" /> },
];
type ConditionFilter = "all" | "high_cond" | "upcycled";
type PriceFilter = "all" | "under_300" | "mid_300_600" | "over_600";
type ModalTab = "details" | "reviews";

function getCategoryMeta(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("công nghệ") || lower.includes("máy game")) {
    return { short: "Tech & Retro", Icon: Gamepad2 };
  }
  if (lower.includes("gốm") || lower.includes("decor")) {
    return { short: "Gốm & Decor", Icon: Lamp };
  }
  if (lower.includes("kỷ vật") || lower.includes("phong thủy")) {
    return { short: "Kỷ vật & Quà", Icon: Sparkles };
  }
  if (lower.includes("thú cưng")) {
    return { short: "Thú cưng", Icon: Heart };
  }
  if (lower.includes("sách") || lower.includes("cassette")) {
    return { short: "Sách & Cassette", Icon: Disc3 };
  }
  if (lower.includes("thời trang") || lower.includes("streetwear")) {
    return { short: "Vintage 2Hand", Icon: Shirt };
  }
  if (lower.includes("trang sức")) {
    return { short: "Trang sức", Icon: Gem };
  }
  if (lower.includes("túi") || lower.includes("denim")) {
    return { short: "Túi Denim / Da", Icon: ShoppingBag };
  }
  if (lower.includes("đồ chơi") || lower.includes("mô hình")) {
    return { short: "Đồ chơi Retro", Icon: Puzzle };
  }
  if (lower.includes("đồng hồ") || lower.includes("kính mắt")) {
    return { short: "Đồng hồ & Kính", Icon: Watch };
  }
  return { short: name.length > 18 ? `${name.slice(0, 17)}…` : name, Icon: Sparkles };
}

function isHighCond(cond: string) {
  return cond.includes("9.5") || cond.includes("9/10") || cond.includes("9.0");
}

function isUpcycledCond(cond: string) {
  return cond.toLowerCase().includes("tái chế");
}

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, openAuth } = useAuth();
  const { addItem, openDrawer } = useCart();

  const catRailRef = useRef<HTMLDivElement>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement>(null);
  const lastOpenerRef = useRef<HTMLElement | null>(null);

  const [categories, setCategories] = useState<ShoppingCategory[]>([]);
  const [products, setProducts] = useState<MarketProductViewModel[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [activeCategory, setActiveCategory] = useState(searchParams.get("category") ?? "");
  const [catsExpanded, setCatsExpanded] = useState(false);
  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");
  const [appliedSearch, setAppliedSearch] = useState(searchParams.get("q") ?? "");
  const [sort, setSort] = useState<SortMode>("newest");
  const [condFilter, setCondFilter] = useState<ConditionFilter>("all");
  const [priceFilter, setPriceFilter] = useState<PriceFilter>("all");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [offset, setOffset] = useState(0);
  const pageSize = 20;

  const [quickAddedToast, setQuickAddedToast] = useState("");

  // Quick-view modal state
  const [selected, setSelected] = useState<MarketProductViewModel | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [modalTab, setModalTab] = useState<ModalTab>("details");
  const [zoomedSrc, setZoomedSrc] = useState<string | null>(null);
  const [reviews, setReviews] = useState<ShoppingReviewListResponse | null>(null);
  const [reviewStars, setReviewStars] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewBusy, setReviewBusy] = useState(false);
  const [reviewError, setReviewError] = useState("");
  const [reviewNotice, setReviewNotice] = useState("");

  useEffect(() => {
    listShoppingCategories()
      .then((res) => setCategories(res.items))
      .catch(() => undefined);
  }, []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listShoppingProducts({
        category: activeCategory || undefined,
        search: appliedSearch || undefined,
        sort,
        limit: pageSize,
        offset,
      });
      setProducts(res.items.map(mapMarketProduct));
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, [activeCategory, appliedSearch, sort, offset]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  // Client-side instant facets on top of fetched page
  const visibleProducts = useMemo(() => {
    return products.filter((item) => {
      if (inStockOnly && item.stock <= 0) return false;
      if (condFilter === "high_cond" && !isHighCond(item.condition)) return false;
      if (condFilter === "upcycled" && !isUpcycledCond(item.condition)) return false;
      if (priceFilter === "under_300" && item.price >= 300_000) return false;
      if (priceFilter === "mid_300_600" && (item.price < 300_000 || item.price > 600_000)) {
        return false;
      }
      if (priceFilter === "over_600" && item.price <= 600_000) return false;
      return true;
    });
  }, [products, inStockOnly, condFilter, priceFilter]);

  const activeFacetCount =
    (condFilter !== "all" ? 1 : 0) + (priceFilter !== "all" ? 1 : 0) + (inStockOnly ? 1 : 0);

  const hasAnyFilter = Boolean(activeCategory || appliedSearch || activeFacetCount > 0);

  const resetAllFilters = () => {
    setActiveCategory("");
    setSearchInput("");
    setAppliedSearch("");
    setCondFilter("all");
    setPriceFilter("all");
    setInStockOnly(false);
    setOffset(0);
  };

  const openProductModal = (item: MarketProductViewModel, triggerEl?: HTMLElement | null) => {
    lastOpenerRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
    setSelected(item);
    setActiveImageIdx(0);
    setModalTab("details");
    setZoomedSrc(null);
  };

  const closeProductModal = useCallback(() => {
    setSelected(null);
    setZoomedSrc(null);
    window.requestAnimationFrame(() => {
      lastOpenerRef.current?.focus();
    });
  }, []);

  // Accessible modal focus management + review fetching
  useEffect(() => {
    if (!selected) {
      setReviews(null);
      return;
    }
    let active = true;
    setReviewError("");
    setReviewNotice("");
    window.requestAnimationFrame(() => {
      modalCloseBtnRef.current?.focus();
    });

    listShoppingProductReviews(selected.id)
      .then((res) => {
        if (active) setReviews(res);
      })
      .catch(() => {
        if (active) setReviews(null);
      });

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (zoomedSrc) {
          setZoomedSrc(null);
        } else {
          closeProductModal();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [selected, zoomedSrc, closeProductModal]);

  const handleAdd = (item: MarketProductViewModel, buyNow: boolean, silentToast = false) => {
    if (item.stock <= 0) return;
    addItem({
      kind: "used",
      id: item.id,
      productId: item.id,
      title: item.title,
      priceMinor: item.price,
      maxStock: item.stock,
      image: item.image,
    });
    if (silentToast) {
      setQuickAddedToast(`Đã thêm “${item.title}” vào giỏ hàng.`);
      window.setTimeout(() => setQuickAddedToast(""), 3200);
      return;
    }
    setSelected(null);
    if (buyNow) {
      router.push("/checkout");
    } else {
      openDrawer();
    }
  };

  const submitReview = async () => {
    if (!selected) return;
    if (!token) {
      openAuth("login");
      setReviewError("Đăng nhập bằng tài khoản đã mua sản phẩm để gửi đánh giá.");
      return;
    }
    if (reviewComment.trim().length < 2) {
      setReviewError("Đánh giá cần ít nhất 2 ký tự hiển thị.");
      return;
    }
    setReviewBusy(true);
    setReviewError("");
    setReviewNotice("");
    try {
      await createShoppingReview(token, selected.id, {
        stars: reviewStars,
        comment: reviewComment.trim(),
      });
      const updated = await listShoppingProductReviews(selected.id);
      setReviews(updated);
      setReviewComment("");
      setReviewNotice("Đã ghi nhận đánh giá xác thực người mua.");
    } catch (reason) {
      setReviewError(reason instanceof Error ? reason.message : "Không thể gửi đánh giá.");
    } finally {
      setReviewBusy(false);
    }
  };

  const modalImages = selected?.images?.length ? selected.images : selected ? [selected.image] : [];
  const activeModalPhoto = modalImages[activeImageIdx] ?? modalImages[0] ?? "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Sàn đồ cũ" }]} />

      {/* Editorial Marketplace Header + Compact Trust Proof Pills */}
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wider text-rust uppercase">
            <Sparkles size={13} aria-hidden="true" /> Hype2Hand Verified Re-Commerce
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Sàn đồ cũ đã kiểm định
          </h1>
          <p className="mt-2 text-base text-muted">
            Chọn đúng món độc bản với tồn kho thực tế, ảnh soi khuyết điểm cận cảnh và đánh giá khóa riêng cho người đã mua.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/80 bg-surface/80 px-3 py-1.5 backdrop-blur-md">
            <ShieldCheck size={14} aria-hidden="true" className="text-verified" /> 12 bước QR
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/80 bg-surface/80 px-3 py-1.5 backdrop-blur-md">
            <CheckCircle2 size={14} aria-hidden="true" className="text-rust" /> Escrow 48h
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/80 bg-surface/80 px-3 py-1.5 backdrop-blur-md">
            <Truck size={14} aria-hidden="true" className="text-ink" /> Freeship &gt; 500k
          </span>
        </div>
      </header>

      {/* Unified Frosted-Glass Command, Category & Filter Dock (overflow-visible for crisp GlassSelect popover!) */}
      <section
        aria-label="Tìm kiếm và lọc sản phẩm sàn đồ cũ"
        className="relative z-20 mt-6 rounded-2xl border border-paper/85 bg-surface/84 shadow-[0_18px_44px_-22px_rgba(45,49,66,0.24)] backdrop-blur-md"
      >
        {/* Row 1: Integrated Search + Custom GlassSelect Sort + Clean Filter Drawer Toggle */}
        <div className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setOffset(0);
              setAppliedSearch(searchInput.trim());
            }}
            className="flex flex-1 items-center gap-2"
            role="search"
          >
            <label htmlFor="market-search" className="sr-only">
              Tìm sản phẩm trên sàn đồ cũ
            </label>
            <div className="relative flex-1">
              <Search
                size={16}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
              />
              <input
                id="market-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm áo khoác vintage, máy ảnh film, gốm sứ, đồng hồ cổ…"
                className="min-h-10 w-full rounded-xl border border-ink/12 bg-paper/90 py-2 pr-3 pl-10 text-sm text-ink placeholder:text-muted/75 focus:border-rust/50 focus:bg-surface"
              />
            </div>
            <button
              type="submit"
              className="h2h-btn min-h-10 rounded-xl bg-rust px-4 text-sm font-semibold text-paper shadow-xs hover:bg-rust-hover"
            >
              Tìm kiếm
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <GlassSelect
              value={sort}
              options={SORT_OPTIONS}
              prefixLabel="Sắp xếp:"
              ariaLabel="Sắp xếp sản phẩm"
              onChange={(nextSort) => {
                setOffset(0);
                setSort(nextSort);
              }}
            />

            <button
              type="button"
              aria-expanded={filtersOpen}
              onClick={() => setFiltersOpen((prev) => !prev)}
              className={`h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-xl border px-3.5 text-sm font-medium ${
                filtersOpen || activeFacetCount > 0
                  ? "border-ink bg-ink text-paper shadow-xs"
                  : "border-ink/12 bg-paper/85 text-ink hover:border-ink/25 hover:bg-surface"
              }`}
            >
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Bộ lọc</span>
              {activeFacetCount > 0 && (
                <span className="rounded-full bg-live px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                  {activeFacetCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Row 2: Compact Single-Row Category Strip with Soft Edge Fade Mask (never chops text harshly!) */}
        <div className="rounded-b-2xl border-t border-ink/8 bg-paper/45 px-3 py-2.5">
          <div className="flex items-center gap-1.5">
            {!catsExpanded && (
              <button
                type="button"
                aria-label="Cuộn danh mục sang trái"
                onClick={() => catRailRef.current?.scrollBy({ left: -260, behavior: "smooth" })}
                className="h2h-btn hidden size-8 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface/40 text-ink/55 opacity-70 backdrop-blur-md transition-all hover:bg-surface/85 hover:text-ink hover:opacity-100 sm:grid"
              >
                <ChevronLeft size={16} aria-hidden="true" />
              </button>
            )}

            <div
              ref={catRailRef}
              className={
                catsExpanded
                  ? "flex flex-1 flex-wrap items-center gap-2 py-0.5"
                  : "h2h-no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto scroll-smooth py-0.5 pr-6 [mask-image:linear-gradient(to_right,black_0%,black_calc(100%-36px),transparent_100%)]"
              }
              role="tablist"
              aria-label="Lọc theo danh mục"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeCategory === ""}
                onClick={() => {
                  setOffset(0);
                  setActiveCategory("");
                }}
                className={`h2h-btn inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold whitespace-nowrap ${
                  activeCategory === ""
                    ? "bg-ink text-paper shadow-sm"
                    : "border border-ink/10 bg-surface/85 text-ink hover:border-rust/40 hover:bg-surface"
                }`}
              >
                <LayoutGrid
                  size={14}
                  aria-hidden="true"
                  className={activeCategory === "" ? "text-live" : "text-rust"}
                />
                <span>Tất cả</span>
              </button>

              {categories.map((cat) => {
                const selectedCat = activeCategory === cat.slug;
                const { short, Icon } = getCategoryMeta(cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    title={cat.name}
                    aria-label={`${cat.name} (${cat.product_count} sản phẩm)`}
                    aria-selected={selectedCat}
                    onClick={() => {
                      setOffset(0);
                      setActiveCategory(cat.slug);
                    }}
                    className={`h2h-btn inline-flex min-h-9 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap ${
                      selectedCat
                        ? "bg-ink text-paper shadow-sm"
                        : "border border-ink/10 bg-surface/85 text-ink hover:border-rust/40 hover:bg-surface"
                    }`}
                  >
                    <Icon
                      size={14}
                      aria-hidden="true"
                      className={selectedCat ? "text-live" : "text-rust/85"}
                    />
                    <span>{short}</span>
                    <span
                      className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                        selectedCat ? "bg-paper/15 text-amber-200" : "bg-ink/6 text-muted"
                      }`}
                    >
                      {cat.product_count}
                    </span>
                  </button>
                );
              })}
            </div>

            {!catsExpanded && (
              <button
                type="button"
                aria-label="Cuộn danh mục sang phải"
                onClick={() => catRailRef.current?.scrollBy({ left: 260, behavior: "smooth" })}
                className="h2h-btn hidden size-8 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface/40 text-ink/55 opacity-70 backdrop-blur-md transition-all hover:bg-surface/85 hover:text-ink hover:opacity-100 sm:grid"
              >
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            )}

            {categories.length > 5 && (
              <button
                type="button"
                aria-expanded={catsExpanded}
                onClick={() => setCatsExpanded((prev) => !prev)}
                className="h2h-btn ml-1 inline-flex min-h-9 shrink-0 items-center gap-1 rounded-xl border border-ink/10 bg-surface/85 px-2.5 text-xs font-semibold text-ink hover:border-rust/40"
              >
                <span>{catsExpanded ? "Thu gọn" : `+${categories.length}`}</span>
                <ChevronDown
                  size={13}
                  aria-hidden="true"
                  className={`transition-transform ${catsExpanded ? "rotate-180" : ""}`}
                />
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Progressive Filter Panel (calm unified monochrome ink pills — zero rainbow clutter!) */}
        {filtersOpen && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-b-2xl border-t border-ink/8 bg-surface/78 px-4 py-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-xl border border-ink/10 bg-paper/85 p-1">
                {(
                  [
                    ["all", "Mọi tình trạng"],
                    ["high_cond", "Cond ≥ 9/10"],
                    ["upcycled", "Đồ Tái chế"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={condFilter === key}
                    onClick={() => setCondFilter(key)}
                    className={`min-h-8 rounded-lg px-3 font-medium transition-colors ${
                      condFilter === key
                        ? "bg-ink text-paper shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl border border-ink/10 bg-paper/85 p-1">
                {(
                  [
                    ["all", "Mọi giá"],
                    ["under_300", "< 300k"],
                    ["mid_300_600", "300k – 600k"],
                    ["over_600", "> 600k"],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={priceFilter === key}
                    onClick={() => setPriceFilter(key)}
                    className={`min-h-8 rounded-lg px-3 font-mono font-medium transition-colors ${
                      priceFilter === key
                        ? "bg-ink text-paper shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-ink/10 bg-paper/85 px-3 py-2 font-medium text-ink">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => setInStockOnly(e.target.checked)}
                className="size-4 rounded accent-[#2D3142]"
              />
              <span>Chỉ hiện hàng còn sẵn</span>
            </label>
          </div>
        )}
      </section>

      {/* Live Result Counter + Quick-Added Cart Toast */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <p role="status" aria-atomic="true">
          Hiển thị <strong className="font-mono text-ink">{visibleProducts.length}</strong> /{" "}
          <strong className="font-mono text-ink">{total}</strong> sản phẩm
          {activeCategory
            ? ` trong nhóm “${categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory}”`
            : ""}
          {appliedSearch ? ` cho từ khóa “${appliedSearch}”` : ""}.
        </p>

        <div className="flex flex-wrap items-center gap-2">
          {quickAddedToast && (
            <button
              type="button"
              onClick={openDrawer}
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full bg-verified px-3.5 py-1 text-xs font-semibold text-paper shadow-sm hover:bg-verified-ink"
            >
              <CheckCircle2 size={13} aria-hidden="true" /> {quickAddedToast} · Xem giỏ →
            </button>
          )}
          {hasAnyFilter && (
            <button
              type="button"
              onClick={resetAllFilters}
              className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-surface/85 px-3 py-1 text-xs font-medium text-rust hover:bg-surface"
            >
              <X size={13} aria-hidden="true" /> Xóa bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-80 animate-pulse rounded-2xl bg-surface/65" />
          ))}
        </div>
      ) : visibleProducts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-paper/80 bg-surface/85 p-10 text-center backdrop-blur-md">
          <p className="font-display text-lg font-bold text-ink">
            Không tìm thấy sản phẩm khớp bộ lọc hiện tại.
          </p>
          <p className="mt-1 text-sm text-muted">
            Thử mở rộng khoảng giá, chuyển sang “Mọi tình trạng” hoặc xóa từ khóa tìm kiếm.
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="h2h-btn mt-4 min-h-11 rounded-xl bg-ink px-5 text-sm font-semibold text-paper hover:bg-rust"
          >
            Đặt lại toàn bộ bộ lọc
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {visibleProducts.map((item) => {
            const upcycled = isUpcycledCond(item.condition);
            const { short } = getCategoryMeta(item.group);
            return (
              <article
                key={item.id}
                className="group h2h-card relative flex flex-col overflow-hidden rounded-2xl border border-paper/80 bg-surface/86 shadow-xs backdrop-blur-md"
              >
                {/* Visual Photo Stage */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={(e) => openProductModal(item, e.currentTarget)}
                    aria-label={`Xem chi tiết ${item.title}`}
                    className="block w-full overflow-hidden text-left"
                  >
                    <SmartPhoto
                      src={item.image}
                      alt={item.title}
                      ratio="aspect-[4/3]"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      zoomOnHover
                    />
                  </button>

                  {/* Top-Left Condition Pill */}
                  <span
                    className={`pointer-events-none absolute top-2.5 left-2.5 inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold shadow-xs backdrop-blur-md ${
                      upcycled
                        ? "bg-verified/92 text-paper"
                        : "bg-ink/82 text-paper"
                    }`}
                  >
                    {item.condition}
                  </span>

                  {/* Top-Right Rating or Verified Badge */}
                  {item.reviewCount > 0 ? (
                    <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-paper/92 px-2 py-0.5 font-mono text-[11px] font-bold text-ink shadow-xs backdrop-blur-sm">
                      <Star size={11} aria-hidden="true" className="fill-rust text-rust" />
                      {item.ratingAverage.toFixed(1)}
                    </span>
                  ) : (
                    <span className="pointer-events-none absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-verified-soft/92 px-2 py-0.5 text-[11px] font-semibold text-verified-ink backdrop-blur-sm">
                      <ShieldCheck size={11} aria-hidden="true" /> QR
                    </span>
                  )}

                  {/* Multi-image indicator bottom-left */}
                  {item.images.length > 1 && (
                    <span className="pointer-events-none absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/58 px-2 py-0.5 font-mono text-[10px] font-medium text-paper backdrop-blur-xs">
                      <Images size={10} aria-hidden="true" /> {item.images.length}
                    </span>
                  )}

                  {/* Quick-Add to Cart 1-Click Action */}
                  {item.stock > 0 && (
                    <button
                      type="button"
                      onClick={() => handleAdd(item, false, true)}
                      aria-label={`Thêm nhanh ${item.title} vào giỏ hàng`}
                      className="h2h-btn absolute right-2.5 bottom-2.5 inline-flex min-h-8 items-center gap-1 rounded-full border border-paper/60 bg-ink/86 px-2.5 text-[11px] font-semibold text-paper shadow-md backdrop-blur-md hover:bg-rust"
                    >
                      <Plus size={12} aria-hidden="true" /> Giỏ
                    </button>
                  )}
                </div>

                {/* Card Body */}
                <button
                  type="button"
                  onClick={(e) => openProductModal(item, e.currentTarget)}
                  className="flex flex-1 flex-col p-4 text-left"
                >
                  <span className="font-mono text-[11px] font-medium text-muted uppercase">
                    {short}
                  </span>
                  <h2 className="mt-1 line-clamp-2 font-display text-[15px] font-bold leading-snug text-ink transition-colors group-hover:text-rust">
                    {item.title}
                  </h2>

                  <div className="mt-auto flex items-baseline justify-between gap-2 pt-3">
                    <span className="font-mono text-base font-bold text-rust tabular-nums">
                      {formatMoney(item.price)}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium ${
                        item.stock > 0 ? "text-verified-ink" : "text-danger"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          item.stock > 0 ? "bg-verified" : "bg-danger"
                        }`}
                        aria-hidden="true"
                      />
                      {item.stock > 0 ? `Còn ${item.stock}` : "Hết hàng"}
                    </span>
                  </div>
                </button>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > pageSize && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((prev) => Math.max(0, prev - pageSize))}
            className="h2h-btn min-h-11 rounded-xl border border-ink/18 bg-surface/85 px-4 text-sm font-semibold text-ink backdrop-blur-md hover:bg-surface disabled:opacity-40"
          >
            Trang trước
          </button>
          <span className="font-mono text-sm font-medium text-ink tabular-nums">
            Trang {Math.floor(offset / pageSize) + 1} / {Math.ceil(total / pageSize)}
          </span>
          <button
            type="button"
            disabled={offset + pageSize >= total}
            onClick={() => setOffset((prev) => prev + pageSize)}
            className="h2h-btn min-h-11 rounded-xl border border-ink/18 bg-surface/85 px-4 text-sm font-semibold text-ink backdrop-blur-md hover:bg-surface disabled:opacity-40"
          >
            Trang sau
          </button>
        </div>
      )}

      {/* LUXURY SPLIT PRODUCT INSPECTION MODAL (Multi-Photo Gallery + Tabbed Details/Reviews + Focus Trap) */}
      {selected && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/60 p-3 backdrop-blur-sm sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeProductModal();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-paper/45 bg-paper text-ink shadow-2xl"
          >
            {/* Top Header */}
            <div className="flex items-center justify-between gap-3 border-b border-ink/10 bg-surface/90 px-5 py-3.5 backdrop-blur-md">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-rust/12 px-3 py-1 text-rust">{selected.group}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-verified-soft px-2.5 py-1 text-verified-ink">
                  <ShieldCheck size={13} aria-hidden="true" /> HypeVerified 12 bước
                </span>
              </div>
              <button
                ref={modalCloseBtnRef}
                type="button"
                aria-label="Đóng chi tiết sản phẩm"
                onClick={closeProductModal}
                className="h2h-btn grid size-10 place-items-center rounded-full border border-ink/15 bg-paper text-ink hover:bg-sand"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {/* Split Body */}
            <div className="grid flex-1 overflow-y-auto lg:grid-cols-[1.02fr_0.98fr]">
              {/* Left Column: Interactive Multi-Photo Gallery + Trust Strip */}
              <div className="border-b border-ink/10 bg-surface/65 p-5 sm:p-6 lg:border-r lg:border-b-0">
                <div className="relative overflow-hidden rounded-2xl border border-ink/10 bg-sand shadow-sm">
                  <SmartPhoto
                    src={activeModalPhoto}
                    alt={`${selected.title} — ảnh ${activeImageIdx + 1}`}
                    ratio="aspect-[4/3]"
                    sizes="(max-width: 1024px) 100vw, 48vw"
                  />
                  <button
                    type="button"
                    onClick={() => setZoomedSrc(activeModalPhoto)}
                    aria-label="Phóng to ảnh sản phẩm"
                    className="h2h-btn absolute right-3 bottom-3 inline-flex min-h-9 items-center gap-1.5 rounded-full border border-paper/35 bg-ink/75 px-3 text-xs font-medium text-paper backdrop-blur-md hover:bg-ink"
                  >
                    <Maximize2 size={13} aria-hidden="true" /> Soi chi tiết
                  </button>
                </div>

                {/* Multi-Photo Thumbnail Strip */}
                {modalImages.length > 1 && (
                  <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
                    {modalImages.map((src, idx) => (
                      <button
                        key={`${src}-${idx}`}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        aria-label={`Xem ảnh ${idx + 1}`}
                        aria-pressed={activeImageIdx === idx}
                        className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                          activeImageIdx === idx
                            ? "border-rust shadow-sm"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt="" className="h-full w-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}

                {/* 3-Tile Trust Strip */}
                <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                  <div className="rounded-xl border border-ink/10 bg-paper p-3">
                    <dt className="text-muted">Tình trạng</dt>
                    <dd className="mt-0.5 font-mono font-bold text-ink">{selected.condition}</dd>
                  </div>
                  <div className="rounded-xl border border-verified/20 bg-verified-soft/75 p-3">
                    <dt className="text-verified-ink/80">Bảo vệ tiền</dt>
                    <dd className="mt-0.5 font-mono font-bold text-verified-ink">Escrow 48h</dd>
                  </div>
                  <div className="rounded-xl border border-ink/10 bg-paper p-3">
                    <dt className="text-muted">Vận chuyển</dt>
                    <dd className="mt-0.5 font-mono font-bold text-ink">
                      {selected.price > FREE_SHIPPING_THRESHOLD
                        ? "Miễn phí"
                        : formatMoney(STANDARD_SHIPPING_FEE)}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Right Column: Price + Tabbed Details/Reviews + Buy Controls */}
              <div className="flex flex-col p-5 sm:p-6">
                <div>
                  <h2
                    id="product-modal-title"
                    className="font-display text-2xl font-bold leading-snug text-ink"
                  >
                    {selected.title}
                  </h2>

                  <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                    <p className="font-mono text-3xl font-bold text-rust tabular-nums">
                      {formatMoney(selected.price)}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                        selected.stock > 0
                          ? "bg-verified-soft text-verified-ink"
                          : "bg-danger-soft text-danger"
                      }`}
                    >
                      {selected.stock > 0 ? `Còn ${selected.stock} món sẵn kho` : "Hiện đã hết hàng"}
                    </span>
                  </div>

                  <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted">
                    <UserCheck size={14} aria-hidden="true" className="text-verified" />
                    Người ký gửi: <strong className="text-ink">{selected.seller}</strong>
                  </p>
                </div>

                {/* Clean 2-Tab Switcher (Details & Defects | Verified Reviews) */}
                <div
                  className="mt-5 flex gap-1.5 rounded-xl border border-ink/10 bg-sand/75 p-1"
                  role="tablist"
                  aria-label="Thông tin chi tiết và đánh giá sản phẩm"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalTab === "details"}
                    onClick={() => setModalTab("details")}
                    className={`min-h-9 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors ${
                      modalTab === "details"
                        ? "bg-surface text-ink shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Mô tả & Khuyết điểm
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalTab === "reviews"}
                    onClick={() => setModalTab("reviews")}
                    className={`min-h-9 flex-1 rounded-lg px-3 text-sm font-semibold transition-colors ${
                      modalTab === "reviews"
                        ? "bg-surface text-ink shadow-xs"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    Đánh giá ({reviews?.count ?? selected.reviewCount})
                  </button>
                </div>

                {/* Tab Panel Content */}
                <div className="mt-4 flex-1">
                  {modalTab === "details" ? (
                    <div className="space-y-3.5 text-sm">
                      <p className="leading-relaxed text-ink/90">{selected.description}</p>

                      {/* Highlighted Honest Defect Disclosure Card */}
                      <div className="rounded-xl border border-amber-600/25 bg-amber-500/10 p-3.5">
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900 uppercase">
                          <AlertTriangle size={14} aria-hidden="true" /> Công khai khuyết điểm thực tế
                        </p>
                        <p className="mt-1 leading-relaxed text-ink">{selected.defects}</p>
                      </div>

                      {selected.includedItems && (
                        <div className="flex items-start gap-2 rounded-xl border border-ink/10 bg-surface p-3">
                          <Package size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-rust" />
                          <div>
                            <p className="text-xs font-bold text-ink uppercase">Phụ kiện đi kèm</p>
                            <p className="mt-0.5 text-muted">{selected.includedItems}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm">
                        <span className="font-semibold text-ink">Đánh giá người mua đã xác thực</span>
                        <span className="font-mono font-bold text-rust">
                          {reviews && reviews.count > 0
                            ? `${reviews.average.toFixed(1)} ★ (${reviews.count})`
                            : "Chưa có"}
                        </span>
                      </div>

                      {reviews && reviews.items.length > 0 && (
                        <ul className="max-h-40 space-y-2.5 overflow-y-auto pr-1">
                          {reviews.items.slice(0, 6).map((rv) => (
                            <li key={rv.id} className="rounded-xl border border-ink/10 bg-surface p-3 text-sm">
                              <div className="flex items-center justify-between">
                                <strong className="text-ink">{rv.buyer_name}</strong>
                                <span className="font-mono text-rust">{"★".repeat(rv.stars)}</span>
                              </div>
                              <p className="mt-1 text-ink/90">{rv.comment}</p>
                              <time
                                className="mt-1 block font-mono text-[11px] text-muted"
                                dateTime={rv.created_at}
                              >
                                {new Date(rv.created_at).toLocaleDateString("vi-VN")}
                              </time>
                            </li>
                          ))}
                        </ul>
                      )}

                      <div className="border-t border-ink/10 pt-3">
                        <p className="text-xs font-semibold text-ink">
                          Gửi đánh giá (chỉ mở cho tài khoản đã mua sản phẩm này)
                        </p>
                        <div className="mt-1.5 flex gap-1" role="radiogroup" aria-label="Chọn số sao">
                          {([1, 2, 3, 4, 5] as const).map((star) => (
                            <button
                              key={star}
                              type="button"
                              role="radio"
                              aria-checked={reviewStars === star}
                              aria-label={`${star} sao`}
                              onClick={() => setReviewStars(star)}
                              className={`grid size-9 place-items-center text-lg ${
                                star <= reviewStars ? "text-rust" : "text-ink/25"
                              }`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                        <textarea
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          rows={2}
                          maxLength={4000}
                          placeholder="Nhận xét về tình trạng thực tế và đóng gói…"
                          className="mt-1.5 block w-full rounded-xl border border-ink/18 bg-surface px-3 py-2 text-sm text-ink"
                        />
                        {reviewError && (
                          <p role="alert" className="mt-1.5 text-xs font-medium text-danger">
                            {reviewError}
                          </p>
                        )}
                        {reviewNotice && (
                          <p role="status" className="mt-1.5 text-xs font-medium text-verified-ink">
                            {reviewNotice}
                          </p>
                        )}
                        <button
                          type="button"
                          disabled={reviewBusy}
                          onClick={() => {
                            void submitReview();
                          }}
                          className="h2h-btn mt-2.5 min-h-10 rounded-xl bg-ink px-4 text-xs font-semibold text-paper hover:bg-rust disabled:opacity-55"
                        >
                          {reviewBusy ? "Đang gửi…" : "Gửi đánh giá xác thực"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom Action Buttons */}
                <div className="mt-5 flex flex-wrap gap-2.5 border-t border-ink/10 pt-4">
                  <button
                    type="button"
                    disabled={selected.stock <= 0}
                    onClick={() => handleAdd(selected, true)}
                    className="h2h-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-rust px-5 text-sm font-semibold text-paper shadow-md hover:bg-rust-hover disabled:opacity-50"
                  >
                    Mua ngay <ArrowRight size={16} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={selected.stock <= 0}
                    onClick={() => handleAdd(selected, false)}
                    className="h2h-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-ink/22 bg-surface px-5 text-sm font-semibold text-ink hover:bg-sand disabled:opacity-50"
                  >
                    <ShoppingBag size={16} aria-hidden="true" /> Thêm vào giỏ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Zoom Inspection Lightbox */}
      {zoomedSrc && selected && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomedSrc(null);
          }}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ảnh phóng to ${selected.title}`}
            className="relative max-h-[90dvh] max-w-4xl overflow-hidden rounded-2xl border border-paper/25 bg-ink shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setZoomedSrc(null)}
              aria-label="Đóng ảnh phóng to"
              className="h2h-btn absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-full bg-ink/80 text-paper hover:bg-rust"
            >
              <X size={18} aria-hidden="true" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedSrc}
              alt={selected.title}
              className="max-h-[82dvh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12 text-base text-muted">
          Đang tải sàn đồ cũ…
        </div>
      }
    >
      <MarketplaceContent />
    </Suspense>
  );
}
