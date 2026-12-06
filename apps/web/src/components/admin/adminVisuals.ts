export const OPS_VISUALS = {
  loginStudio: "/images/ops/ops-login-studio-3d.jpg",
  adminCommand: "/images/ops/ops-admin-command-3d.jpg",
  warehouseDispatch: "/images/ops/ops-warehouse-dispatch-3d.jpg",
  moderationAtelier: "/images/ops/ops-moderation-atelier-3d.jpg",
  governanceVault: "/images/ops/ops-governance-vault-3d.jpg",
  packaging3d: "/images/packaging-3d.jpg",
  packagingDieline: "/images/packaging-dieline.jpg",
  blindboxGlow: "/images/blindbox-unbox-glow.png",
  blindboxMidnight: "/images/blindbox-midnight.png",
  blindboxSpring: "/images/blindbox-spring.png",
  collectionBlindbox: "/images/collection-blindbox.png",
} as const;

export const CATEGORY_IMAGE_MAP: Record<string, string> = {
  "cong-nghe-retro": "/images/cat-tech.jpg",
  "do-choi-retro": "/images/cat-toys.jpg",
  "dong-ho-kinh-mat": "/images/cat-watches.jpg",
  "gom-su-decor": "/images/cat-ceramics.jpg",
  "ky-vat-qua-tai-sinh": "/images/cat-keepsake.jpg",
  "phu-kien-thu-cung-xanh": "/images/cat-pets.jpg",
  "sach-bang-dia-cu": "/images/cat-books.jpg",
  "thoi-trang-vintage": "/images/cat-fashion.jpg",
  "trang-suc-tai-che": "/images/cat-jewelry.jpg",
  "tui-denim-da-tai-che": "/images/cat-leather-denim.jpg",
};

export const AUCTION_ROOM_FALLBACK_COVERS = [
  "/images/auction-hero-lot.png",
  "/images/auction-camera.png",
  "/images/auction-handheld.png",
  "/images/blindbox-midnight.png",
  "/images/collection-sneakers.png",
] as const;

const BLINDBOX_FALLBACKS = [
  OPS_VISUALS.blindboxGlow,
  OPS_VISUALS.blindboxMidnight,
  OPS_VISUALS.blindboxSpring,
  OPS_VISUALS.collectionBlindbox,
  OPS_VISUALS.packaging3d,
] as const;

export function resolveCategoryImage(slug?: string | null): string {
  if (!slug) return OPS_VISUALS.packaging3d;
  return CATEGORY_IMAGE_MAP[slug] ?? OPS_VISUALS.packaging3d;
}

export function resolveSkuThumb(
  skuCode?: string | null,
  imageUrl?: string | null
): string {
  if (imageUrl && imageUrl.trim()) return imageUrl;
  if (!skuCode) return OPS_VISUALS.blindboxGlow;
  let hash = 0;
  for (let i = 0; i < skuCode.length; i += 1) {
    hash = (hash * 31 + skuCode.charCodeAt(i)) >>> 0;
  }
  return BLINDBOX_FALLBACKS[hash % BLINDBOX_FALLBACKS.length];
}
