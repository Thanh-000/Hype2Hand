"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Gamepad2,
  Gem,
  Heart,
  Lamp,
  LayoutGrid,
  Puzzle,
  Search,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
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
  formatMoney,
  mapMarketProduct,
  type MarketProductViewModel,
} from "@/lib/format";
import type { ShoppingCategory, ShoppingReviewListResponse } from "@/lib/types";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";
import { TiltSurface } from "@/components/ui/TiltSurface";

type SortMode = "newest" | "price_asc" | "price_desc" | "rating";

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

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, openAuth } = useAuth();
  const { addItem, openDrawer } = useCart();
  const catRailRef = useRef<HTMLDivElement>(null);

  const [categories, setCategories] = useState<ShoppingCategory[]>([]);
  const [products, setProducts] = useState<MarketProductViewModel[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [activeCategory, setActiveCategory] = useState(searchParams.get("category") ?? "");
  const [searchInput, setSearchInput] = useState(searchParams.get("q") ?? "");
  const [appliedSearch, setAppliedSearch] = useState(searchParams.get("q") ?? "");
  const [sort, setSort] = useState<SortMode>("newest");
  const [offset, setOffset] = useState(0);
  const pageSize = 20;

  const [selected, setSelected] = useState<MarketProductViewModel | null>(null);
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

  useEffect(() => {
    if (!selected) {
      setReviews(null);
      return;
    }
    let active = true;
    setReviewError("");
    setReviewNotice("");
    listShoppingProductReviews(selected.id)
      .then((res) => {
        if (active) setReviews(res);
      })
      .catch(() => {
        if (active) setReviews(null);
      });
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      active = false;
      window.removeEventListener("keydown", onKey);
    };
  }, [selected]);

  const handleAdd = (item: MarketProductViewModel, buyNow: boolean) => {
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Sàn đồ cũ" }]} />

      <header className="max-w-3xl">
        <p className="text-sm font-medium text-rust">Mua trực tiếp từ cộng đồng</p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Sàn đồ cũ đã kiểm định
        </h1>
        <p className="mt-2 text-base text-muted">
          Chọn đúng món bạn cần với số lượng tồn thực tế, ảnh cận cảnh khuyết điểm và đánh giá khóa riêng cho người đã mua.
        </p>
      </header>

      {/* Unified Frosted-Glass Search + Single-Row Editorial Category Dock */}
      <section
        aria-label="Tìm kiếm và lọc danh mục sản phẩm"
        className="mt-8 overflow-hidden rounded-2xl border border-paper/80 bg-surface/82 shadow-[0_14px_38px_-18px_rgba(45,49,66,0.22)] backdrop-blur-md"
      >
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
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
                size={17}
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
              />
              <input
                id="market-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm áo khoác vintage, máy ảnh film, gốm sứ, đồng hồ cổ…"
                className="min-h-11 w-full rounded-xl border border-ink/15 bg-paper/90 py-2 pr-3 pl-10 text-[15px] text-ink placeholder:text-muted/80"
              />
            </div>
            <button
              type="submit"
              className="h2h-btn min-h-11 rounded-xl bg-rust px-5 text-sm font-semibold text-paper shadow-xs hover:bg-rust-hover"
            >
              Tìm kiếm
            </button>
          </form>

          <label className="inline-flex shrink-0 items-center gap-2 text-sm font-medium text-ink">
            <span className="text-muted">Sắp xếp:</span>
            <select
              value={sort}
              onChange={(e) => {
                setOffset(0);
                setSort(e.target.value as SortMode);
              }}
              className="min-h-11 rounded-xl border border-ink/15 bg-paper/90 px-3.5 text-sm font-medium text-ink"
            >
              <option value="newest">Mới nhất</option>
              <option value="price_asc">Giá thấp đến cao</option>
              <option value="price_desc">Giá cao đến thấp</option>
              <option value="rating">Đánh giá cao nhất</option>
            </select>
          </label>
        </div>

        {/* Compact Single-Row Horizontal Icon Category Strip (zero messy multi-row pill pile) */}
        <div className="relative flex items-center border-t border-ink/10 bg-paper/45 px-2 py-2.5 sm:px-3">
          <button
            type="button"
            aria-label="Cuộn danh mục sang trái"
            onClick={() => catRailRef.current?.scrollBy({ left: -260, behavior: "smooth" })}
            className="h2h-btn mr-1.5 hidden size-8 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface/40 text-ink/55 opacity-70 backdrop-blur-md transition-all hover:bg-surface/85 hover:text-ink hover:opacity-100 sm:grid"
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          <div
            ref={catRailRef}
            className="h2h-no-scrollbar flex flex-1 items-center gap-2 overflow-x-auto scroll-smooth py-0.5"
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
              className={`h2h-btn inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-semibold whitespace-nowrap ${
                activeCategory === ""
                  ? "bg-ink text-paper shadow-sm"
                  : "border border-ink/12 bg-surface/85 text-ink hover:border-rust/40 hover:bg-surface"
              }`}
            >
              <LayoutGrid
                size={15}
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
                  className={`h2h-btn inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 text-[13px] font-medium whitespace-nowrap ${
                    selectedCat
                      ? "bg-ink text-paper shadow-sm"
                      : "border border-ink/12 bg-surface/85 text-ink hover:border-rust/40 hover:bg-surface"
                  }`}
                >
                  <Icon
                    size={15}
                    aria-hidden="true"
                    className={selectedCat ? "text-live" : "text-rust/85"}
                  />
                  <span>{short}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${
                      selectedCat
                        ? "bg-paper/15 text-amber-200"
                        : "bg-ink/6 text-muted"
                    }`}
                  >
                    {cat.product_count}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            aria-label="Cuộn danh mục sang phải"
            onClick={() => catRailRef.current?.scrollBy({ left: 260, behavior: "smooth" })}
            className="h2h-btn ml-1.5 hidden size-8 shrink-0 place-items-center rounded-full border border-ink/10 bg-surface/40 text-ink/55 opacity-70 backdrop-blur-md transition-all hover:bg-surface/85 hover:text-ink hover:opacity-100 sm:grid"
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
        <p>
          Hiển thị <strong className="font-mono text-ink">{products.length}</strong> /{" "}
          <strong className="font-mono text-ink">{total}</strong> sản phẩm
          {activeCategory
            ? ` trong nhóm “${categories.find((c) => c.slug === activeCategory)?.name ?? activeCategory}”`
            : ""}
          {appliedSearch ? ` cho từ khóa “${appliedSearch}”` : ""}.
        </p>
        {(activeCategory || appliedSearch) && (
          <button
            type="button"
            onClick={() => {
              setActiveCategory("");
              setSearchInput("");
              setAppliedSearch("");
              setOffset(0);
            }}
            className="inline-flex items-center gap-1 rounded-full border border-ink/15 bg-surface/85 px-3 py-1 text-xs font-medium text-rust hover:bg-surface"
          >
            <X size={13} aria-hidden="true" /> Xóa bộ lọc
          </button>
        )}
      </div>

      {loading ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-72 animate-pulse rounded-xl bg-sand" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-6 rounded-xl border border-ink/12 bg-surface p-8 text-center">
          <p className="text-base font-medium text-ink">Không tìm thấy sản phẩm phù hợp.</p>
          <button
            type="button"
            onClick={() => {
              setActiveCategory("");
              setSearchInput("");
              setAppliedSearch("");
              setOffset(0);
            }}
            className="h2h-btn mt-4 min-h-11 rounded-lg border border-ink/20 px-5 text-sm font-medium text-ink hover:bg-sand"
          >
            Đặt lại bộ lọc
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSelected(item)}
              className="group h2h-card flex flex-col overflow-hidden rounded-xl border border-paper/75 bg-surface/84 text-left shadow-xs backdrop-blur-md"
            >
              <SmartPhoto
                src={item.image}
                alt={item.title}
                ratio="aspect-[4/3]"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                zoomOnHover
              />
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="rounded-full bg-sand px-2.5 py-0.5 font-medium text-ink">
                    {item.condition}
                  </span>
                  <span className={item.stock > 0 ? "text-verified-ink" : "text-danger"}>
                    {item.stock > 0 ? `Còn ${item.stock}` : "Hết hàng"}
                  </span>
                </div>
                <h2 className="mt-2.5 line-clamp-2 text-base font-semibold leading-snug text-ink">
                  {item.title}
                </h2>
                <p className="mt-1 text-sm text-muted">{item.group}</p>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <span className="font-mono text-base font-semibold text-rust tabular-nums">
                    {formatMoney(item.price)}
                  </span>
                  {item.reviewCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-mono text-sm text-muted">
                      <Star size={14} aria-hidden="true" className="fill-rust text-rust" />
                      {item.ratingAverage.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {total > pageSize && (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button
            type="button"
            disabled={offset === 0}
            onClick={() => setOffset((prev) => Math.max(0, prev - pageSize))}
            className="h2h-btn min-h-11 rounded-lg border border-ink/20 bg-surface px-4 text-sm font-medium text-ink disabled:opacity-40"
          >
            Trang trước
          </button>
          <span className="font-mono text-sm text-muted tabular-nums">
            Trang {Math.floor(offset / pageSize) + 1} / {Math.ceil(total / pageSize)}
          </span>
          <button
            type="button"
            disabled={offset + pageSize >= total}
            onClick={() => setOffset((prev) => prev + pageSize)}
            className="h2h-btn min-h-11 rounded-lg border border-ink/20 bg-surface px-4 text-sm font-medium text-ink disabled:opacity-40"
          >
            Trang sau
          </button>
        </div>
      )}

      {selected && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="product-modal-title"
            className="my-8 w-full max-w-4xl overflow-hidden rounded-2xl border border-ink/15 bg-paper shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-ink/10 px-6 py-4">
              <p className="text-sm font-medium text-rust">{selected.group}</p>
              <button
                type="button"
                aria-label="Đóng chi tiết sản phẩm"
                onClick={() => setSelected(null)}
                className="h2h-btn grid size-11 place-items-center rounded-lg border border-ink/15 hover:bg-sand"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="grid gap-6 p-6 lg:grid-cols-2">
              <TiltSurface maxTilt={4.5} className="self-start rounded-xl">
                <div className="overflow-hidden rounded-xl border border-ink/10 shadow-sm">
                  <SmartPhoto src={selected.image} alt={selected.title} ratio="aspect-[4/3]" sizes="50vw" />
                </div>
              </TiltSurface>

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-verified-soft px-3 py-1 text-[13px] font-medium text-verified-ink">
                    <ShieldCheck size={14} aria-hidden="true" /> Đã kiểm định
                  </span>
                  <span className="rounded-full bg-sand px-3 py-1 text-[13px] font-medium text-ink">
                    {selected.condition}
                  </span>
                </div>

                <h2 id="product-modal-title" className="mt-3 text-2xl font-semibold text-ink">
                  {selected.title}
                </h2>
                <p className="mt-2 font-mono text-3xl font-semibold text-rust tabular-nums">
                  {formatMoney(selected.price)}
                </p>
                <p className="mt-1 text-sm text-muted">
                  Người bán: <strong className="text-ink">{selected.seller}</strong> ·{" "}
                  {selected.stock > 0 ? `Còn ${selected.stock} sản phẩm` : "Hiện đã hết hàng"}
                </p>

                <div className="mt-4 space-y-2 rounded-xl bg-sand p-4 text-sm">
                  <p className="text-ink">{selected.description}</p>
                  <p className="text-muted">
                    <strong className="text-ink">Ghi nhận khuyết điểm:</strong> {selected.defects}
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={selected.stock <= 0}
                    onClick={() => handleAdd(selected, true)}
                    className="h2h-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-rust px-5 text-base font-medium text-paper hover:bg-rust-hover disabled:opacity-50"
                  >
                    Mua ngay <ArrowRight size={17} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={selected.stock <= 0}
                    onClick={() => handleAdd(selected, false)}
                    className="h2h-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-ink/25 bg-surface px-5 text-base font-medium text-ink hover:bg-sand disabled:opacity-50"
                  >
                    <ShoppingBag size={17} aria-hidden="true" /> Thêm vào giỏ
                  </button>
                </div>
              </div>
            </div>

            <div className="border-t border-ink/10 bg-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-lg font-semibold text-ink">Đánh giá người mua đã xác thực</h3>
                <span className="font-mono text-sm text-muted">
                  {reviews && reviews.count > 0
                    ? `${reviews.average.toFixed(1)} ★ · ${reviews.count} đánh giá`
                    : "Chưa có đánh giá"}
                </span>
              </div>

              {reviews && reviews.items.length > 0 && (
                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {reviews.items.slice(0, 4).map((rv) => (
                    <li key={rv.id} className="rounded-xl bg-sand p-3.5 text-sm">
                      <div className="flex items-center justify-between">
                        <strong className="text-ink">{rv.buyer_name}</strong>
                        <span className="font-mono text-rust">{"★".repeat(rv.stars)}</span>
                      </div>
                      <p className="mt-1.5 text-ink">{rv.comment}</p>
                      <time className="mt-1 block font-mono text-[13px] text-muted" dateTime={rv.created_at}>
                        {new Date(rv.created_at).toLocaleDateString("vi-VN")}
                      </time>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-5 border-t border-ink/10 pt-4">
                <p className="text-sm font-medium text-ink">Gửi đánh giá (chỉ dành cho người đã mua)</p>
                <div className="mt-2 flex gap-1" role="radiogroup" aria-label="Chọn số sao">
                  {([1, 2, 3, 4, 5] as const).map((star) => (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={reviewStars === star}
                      aria-label={`${star} sao`}
                      onClick={() => setReviewStars(star)}
                      className={`grid size-10 place-items-center text-xl ${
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
                  className="mt-2 block w-full rounded-lg border border-ink/20 bg-paper px-3.5 py-2.5 text-base text-ink"
                />
                {reviewError && <p role="alert" className="mt-2 text-sm text-danger">{reviewError}</p>}
                {reviewNotice && <p role="status" className="mt-2 text-sm text-verified-ink">{reviewNotice}</p>}
                <button
                  type="button"
                  disabled={reviewBusy}
                  onClick={() => {
                    void submitReview();
                  }}
                  className="h2h-btn mt-3 min-h-11 rounded-lg bg-ink px-5 text-sm font-medium text-paper hover:bg-ink/90 disabled:opacity-55"
                >
                  {reviewBusy ? "Đang gửi…" : "Gửi đánh giá"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MarketplacePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-base text-muted">Đang tải sàn đồ cũ…</div>}>
      <MarketplaceContent />
    </Suspense>
  );
}
