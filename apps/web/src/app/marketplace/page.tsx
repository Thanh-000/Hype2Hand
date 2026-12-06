"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Search, ShieldCheck, ShoppingBag, Star, X } from "lucide-react";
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

function MarketplaceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, openAuth } = useAuth();
  const { addItem, openDrawer } = useCart();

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

      <div className="mt-8 flex flex-col gap-4 rounded-xl border border-ink/12 bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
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
              placeholder="Tìm theo tên món đồ…"
              className="min-h-11 w-full rounded-lg border border-ink/20 bg-paper py-2 pr-3 pl-10 text-base text-ink"
            />
          </div>
          <button
            type="submit"
            className="h2h-btn min-h-11 rounded-lg bg-rust px-4 text-sm font-medium text-paper hover:bg-rust-hover"
          >
            Tìm
          </button>
        </form>

        <label className="inline-flex items-center gap-2 text-sm font-medium text-ink">
          Sắp xếp:
          <select
            value={sort}
            onChange={(e) => {
              setOffset(0);
              setSort(e.target.value as SortMode);
            }}
            className="min-h-11 rounded-lg border border-ink/20 bg-paper px-3 text-sm font-normal text-ink"
          >
            <option value="newest">Mới nhất</option>
            <option value="price_asc">Giá thấp đến cao</option>
            <option value="price_desc">Giá cao đến thấp</option>
            <option value="rating">Đánh giá cao nhất</option>
          </select>
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" aria-label="Lọc theo danh mục">
        <button
          type="button"
          onClick={() => {
            setOffset(0);
            setActiveCategory("");
          }}
          aria-pressed={activeCategory === ""}
          className={`min-h-10 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors ${
            activeCategory === ""
              ? "bg-ink text-paper"
              : "border border-ink/15 bg-surface text-ink hover:bg-sand"
          }`}
        >
          Tất cả
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setOffset(0);
              setActiveCategory(cat.slug);
            }}
            aria-pressed={activeCategory === cat.slug}
            className={`min-h-10 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors ${
              activeCategory === cat.slug
                ? "bg-ink text-paper"
                : "border border-ink/15 bg-surface text-ink hover:bg-sand"
            }`}
          >
            {cat.name} ({cat.product_count})
          </button>
        ))}
      </div>

      <p className="mt-5 text-sm text-muted">
        Hiển thị <strong className="font-mono text-ink">{products.length}</strong> /{" "}
        <strong className="font-mono text-ink">{total}</strong> sản phẩm
        {appliedSearch ? ` cho từ khóa “${appliedSearch}”` : ""}.
      </p>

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
              className="group h2h-card flex flex-col overflow-hidden rounded-xl border border-ink/12 bg-surface text-left"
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
