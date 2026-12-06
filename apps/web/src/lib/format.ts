import type { BlindboxProduct, RecommerceProduct } from "@/lib/types";

export const FALLBACK_IMAGE = "/h2h-hero.png";
export const FREE_SHIPPING_THRESHOLD = 500_000;
export const STANDARD_SHIPPING_FEE = 30_000;

export function formatMoney(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(Math.round(amount))}₫`;
}

/**
 * Exact parity with backend `apps/api/app/core/shipping.py`:
 * Free shipping strictly above 500,000 VND; otherwise 30,000 VND.
 */
export function calculateShipping(subtotal: number): number {
  if (subtotal <= 0) return 0;
  return subtotal > FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
}

export function conditionLabel(code: string): string {
  const map: Record<string, string> = {
    used_like_new: "Cond 9.5/10",
    like_new: "Cond 9.5/10",
    used_good: "Cond 9/10",
    used_fair: "Cond 8/10",
    used_poor: "Cond 7/10",
    upcycled: "Tái chế · 9/10",
    new: "Mới · 10/10",
  };
  return map[code] ?? code.replaceAll("_", " ");
}

export function safeImage(url: string | null | undefined): string {
  if (!url || !url.trim()) return FALLBACK_IMAGE;
  return url;
}

export interface BlindboxViewModel {
  id: string;
  skuId: string;
  skus: { id: string; skuCode: string; label: string; price: number; stock: number }[];
  name: string;
  price: number;
  stock: number;
  range: [number, number];
  options: string[];
  image: string;
  gallery: string[];
  items: [number, string][];
  description: string;
  series: string;
}

export interface MarketProductViewModel {
  id: string;
  title: string;
  group: string;
  categorySlug: string;
  price: number;
  stock: number;
  image: string;
  images: string[];
  condition: string;
  description: string;
  defects: string;
  includedItems: string | null;
  seller: string;
  ratingAverage: number;
  reviewCount: number;
}

export function parseOdds(
  disclosure: Record<string, unknown> | null | undefined,
  title: string
): [number, string][] {
  const contents = disclosure?.contents;
  if (Array.isArray(contents) && contents.length > 0) {
    const parsed = contents
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const record = item as Record<string, unknown>;
        const percent = Number(record.percent);
        const label = typeof record.label === "string" ? record.label : "";
        if (!Number.isFinite(percent) || !label) return null;
        return [percent, label] as [number, string];
      })
      .filter((item): item is [number, string] => item !== null);
    if (parsed.length > 0) return parsed;
  }
  return [
    [40, `${title} · Nhóm phổ biến`],
    [30, `${title} · Nhóm tuyển chọn`],
    [20, `${title} · Nhóm hiếm`],
    [10, `${title} · Nhóm sưu tầm`],
  ];
}

export function mapBlindbox(product: BlindboxProduct): BlindboxViewModel {
  const activeSkus = (product.skus ?? []).filter((sku) => sku.status === "active");
  const sku = activeSkus[0];
  const price = sku?.price_minor ?? 0;
  const disclosure = product.randomness_disclosure ?? null;
  const rawGallery = disclosure?.gallery;
  const gallery = Array.isArray(rawGallery)
    ? rawGallery.map((url) => safeImage(String(url)))
    : [];
  const image = safeImage(
    (disclosure?.image_url as string | undefined) ??
      (disclosure?.image as string | undefined) ??
      gallery[0]
  );
  const rawRange = disclosure?.value_range_minor;
  const range: [number, number] =
    Array.isArray(rawRange) && rawRange.length === 2
      ? [Number(rawRange[0]), Number(rawRange[1])]
      : [price, Math.max(price, Math.round(price * 1.8))];

  const skus = activeSkus.map((item) => ({
    id: item.id,
    skuCode: item.sku_code,
    label: item.variant_label ?? "Tiêu chuẩn",
    price: item.price_minor,
    stock: item.available_quantity ?? 0,
  }));

  return {
    id: product.id,
    skuId: sku?.id ?? "",
    skus,
    name: product.title,
    price,
    stock: skus.reduce((sum, item) => sum + item.stock, 0),
    range,
    options: skus.map((item) => item.label),
    image,
    gallery: gallery.length ? gallery : [image],
    items: parseOdds(disclosure, product.title),
    description: product.description,
    series: product.series_name ?? product.category_name ?? "H2H Curated",
  };
}

export function mapMarketProduct(product: RecommerceProduct): MarketProductViewModel {
  const images = (product.images ?? [])
    .map((img) => safeImage(img.url))
    .filter(Boolean);
  return {
    id: product.id,
    title: product.title,
    group: product.category_name ?? "Đồ cũ tuyển chọn",
    categorySlug: product.category_slug ?? "other",
    price: product.price_minor,
    stock: product.available_quantity,
    image: images[0] ?? FALLBACK_IMAGE,
    images: images.length ? images : [FALLBACK_IMAGE],
    condition: conditionLabel(product.condition_code),
    description: product.description,
    defects: product.defects_disclosure ?? "Đã vệ sinh và kiểm định trước khi đăng bán.",
    includedItems: product.included_items,
    seller: product.seller_name,
    ratingAverage: product.rating_average,
    reviewCount: product.review_count,
  };
}
