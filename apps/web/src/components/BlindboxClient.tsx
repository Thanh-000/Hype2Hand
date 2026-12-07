"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Box, Check, Gift, Image as ImageIcon, ShieldCheck, ShoppingBag } from "lucide-react";
import { listBlindboxes, primePublicApiCache } from "@/lib/api";
import { useCart } from "@/lib/cart";
import {
  formatMoney,
  mapBlindbox,
  type BlindboxViewModel,
} from "@/lib/format";
import type { BlindboxListResponse, BlindboxProduct } from "@/lib/types";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";
import { Blindbox3DViewer } from "@/components/three/Blindbox3DStageLoader";
import { BlindboxSpotlightCarousel } from "@/components/ui/BlindboxSpotlightCarousel";
import { CollectorCard3D } from "@/components/ui/CollectorCard3D";

function sortAndMapBlindboxes(items: BlindboxProduct[]): BlindboxViewModel[] {
  return [...items]
    .sort(
      (a, b) =>
        Number((a.randomness_disclosure?.display_order as number | undefined) ?? 999) -
        Number((b.randomness_disclosure?.display_order as number | undefined) ?? 999)
    )
    .map(mapBlindbox);
}

function BlindboxQuerySync({
  onBoxParam,
}: {
  onBoxParam: (boxId: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const boxParam = searchParams.get("box");
  useEffect(() => {
    onBoxParam(boxParam);
  }, [boxParam, onBoxParam]);
  return null;
}

const BOX_ACCENTS = ["#BF4520", "#1B7F5C", "#2D3142", "#9E3616", "#145D45"];
const BOX_MASCOTS = [
  "/images/mascot/card-secret.jpg",
  "/images/mascot/card-rare.jpg",
  "/images/mascot/card-legendary.jpg",
  "/images/mascot/card-ultra.jpg",
  "/images/mascot/card-normal.jpg",
];

export function BlindboxClient({
  initialBlindboxes,
}: {
  initialBlindboxes?: BlindboxListResponse | null;
}) {
  const router = useRouter();
  const { addItem, openDrawer } = useCart();

  const initialMapped = useMemo(
    () =>
      initialBlindboxes?.items?.length
        ? sortAndMapBlindboxes(initialBlindboxes.items)
        : [],
    [initialBlindboxes]
  );

  const [boxes, setBoxes] = useState<BlindboxViewModel[]>(initialMapped);
  const [loading, setLoading] = useState(initialMapped.length === 0);
  const [selectedId, setSelectedId] = useState(() => initialMapped[0]?.id ?? "");
  const [selectedSkuId, setSelectedSkuId] = useState(
    () => initialMapped[0]?.skus[0]?.id ?? ""
  );
  const [viewMode, setViewMode] = useState<"3d" | "photo">("3d");
  const [photoIdx, setPhotoIdx] = useState(0);
  const [addedBanner, setAddedBanner] = useState("");
  const [queryBoxId, setQueryBoxId] = useState<string | null>(null);

  const handleBoxParam = useCallback((boxParam: string | null) => {
    setQueryBoxId(boxParam);
  }, []);

  useEffect(() => {
    if (initialBlindboxes?.items?.length) {
      primePublicApiCache("/api/v1/blindboxes", initialBlindboxes, {
        limit: 50,
        offset: 0,
      });
      return;
    }

    let active = true;
    listBlindboxes({ limit: 50, offset: 0 })
      .then((res) => {
        if (!active) return;
        const mapped = sortAndMapBlindboxes(res.items);
        setBoxes(mapped);
        const initial = mapped[0];
        if (initial) {
          setSelectedId((prev) => prev || initial.id);
          setSelectedSkuId((prev) => prev || initial.skus[0]?.id || "");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialBlindboxes]);

  useEffect(() => {
    if (!queryBoxId || boxes.length === 0) return;
    const matched = boxes.find((b) => b.id === queryBoxId);
    if (matched && matched.id !== selectedId) {
      setSelectedId(matched.id);
      setSelectedSkuId(matched.skus[0]?.id ?? "");
      setPhotoIdx(0);
    }
  }, [queryBoxId, boxes, selectedId]);

  const currentBox = useMemo(
    () => boxes.find((b) => b.id === selectedId) ?? boxes[0] ?? null,
    [boxes, selectedId]
  );

  const currentSku = useMemo(() => {
    if (!currentBox) return null;
    return currentBox.skus.find((s) => s.id === selectedSkuId) ?? currentBox.skus[0] ?? null;
  }, [currentBox, selectedSkuId]);

  const currentBoxIndex = useMemo(
    () => Math.max(0, boxes.findIndex((b) => b.id === currentBox?.id)),
    [boxes, currentBox]
  );

  const selectBox = (box: BlindboxViewModel) => {
    setSelectedId(box.id);
    setSelectedSkuId(box.skus[0]?.id ?? "");
    setPhotoIdx(0);
    setAddedBanner("");
    router.replace(`/blindbox?box=${encodeURIComponent(box.id)}`, { scroll: false });
  };

  const handleAdd = (goCheckout: boolean) => {
    if (!currentBox || !currentSku || currentSku.stock <= 0) return;
    addItem({
      kind: "blindbox",
      id: currentSku.id,
      productId: currentBox.id,
      title: currentBox.name,
      variantLabel: currentSku.label,
      priceMinor: currentSku.price,
      maxStock: currentSku.stock,
      image: currentBox.image,
    });
    if (goCheckout) {
      router.push("/checkout");
    } else {
      setAddedBanner(`Đã thêm ${currentBox.name} (${currentSku.label}) vào giỏ hàng.`);
      openDrawer();
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Suspense fallback={null}>
        <BlindboxQuerySync onBoxParam={handleBoxParam} />
      </Suspense>
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Blindbox 2Hand" }]} />

      <header className="max-w-3xl">
        <p className="text-xs font-medium text-rust sm:text-sm">Cửa hàng B2C tuyển chọn</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
          Blindbox đồ cũ công khai tỷ lệ
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-2.5 sm:text-base">
          Mỗi hộp chứa sản phẩm đã vệ sinh, chấm điểm Cond và cam kết giá trị tham khảo tối thiểu 110% giá bán kèm 01 vé vào phòng đấu giá miễn phí.
        </p>
      </header>

      {loading ? (
        <div className="mt-5 sm:mt-6" aria-busy="true">
          <div className="h2h-skeleton mx-auto h-[328px] w-full rounded-3xl sm:h-[388px]" />
          <div className="mt-7 grid gap-6 rounded-2xl border border-paper/70 bg-surface/75 p-4 sm:mt-10 sm:gap-8 sm:p-8 lg:grid-cols-2">
            <div className="h2h-skeleton aspect-[4/3] w-full rounded-2xl" />
            <div className="space-y-3">
              <div className="h2h-skeleton h-7 w-2/3 rounded" />
              <div className="h2h-skeleton h-4 w-full rounded" />
              <div className="h2h-skeleton h-9 w-40 rounded" />
              <div className="h2h-skeleton h-40 w-full rounded-xl" />
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="mt-5 sm:mt-6">
            <BlindboxSpotlightCarousel
              boxes={boxes}
              activeId={currentBox?.id}
              mode="select"
              onSelect={(box) => selectBox(box)}
              onInspectStudio={() => {
                document
                  .getElementById("blindbox-studio-panel")
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
            />
          </div>

          {currentBox && currentSku && (
            <section
              id="blindbox-studio-panel"
              aria-labelledby="selected-box-title"
              className="mt-7 grid gap-6 rounded-2xl border border-paper/70 bg-surface/80 p-4 shadow-sm backdrop-blur-md sm:mt-10 sm:gap-8 sm:p-8 lg:grid-cols-2"
            >
              <div className="min-w-0">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex max-w-full rounded-lg border border-ink/12 bg-paper p-1" role="tablist" aria-label="Chế độ xem hộp Blindbox">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "3d"}
                      onClick={() => setViewMode("3d")}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                        viewMode === "3d" ? "bg-ink text-paper" : "text-ink hover:bg-sand"
                      }`}
                    >
                      <Box size={14} aria-hidden="true" /> Hộp 3D tương tác
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "photo"}
                      onClick={() => setViewMode("photo")}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors sm:px-3 sm:text-sm ${
                        viewMode === "photo" ? "bg-ink text-paper" : "text-ink hover:bg-sand"
                      }`}
                    >
                      <ImageIcon size={14} aria-hidden="true" /> Ảnh chụp thực tế
                    </button>
                  </div>
                  <span className="font-mono text-xs text-muted sm:text-[13px]">
                    {viewMode === "3d" ? "Xoay 360° · Mở nắp xem thẻ" : `${currentBox.gallery.length} ảnh mẫu`}
                  </span>
                </div>

                {viewMode === "3d" ? (
                  <div className="overflow-hidden rounded-2xl">
                    <Blindbox3DViewer
                      title={currentBox.name}
                      priceLabel={formatMoney(currentSku.price)}
                      accentHex={BOX_ACCENTS[currentBoxIndex % BOX_ACCENTS.length]}
                      rarityLabel={`Giá trị ${formatMoney(currentBox.range[0])}+`}
                      mascotCardImage={BOX_MASCOTS[currentBoxIndex % BOX_MASCOTS.length]}
                      fallbackImage={currentBox.image}
                      fallbackAlt={currentBox.name}
                      compact
                    />
                  </div>
                ) : (
                  <>
                    <div className="overflow-hidden rounded-xl border border-ink/10">
                      <SmartPhoto
                        src={currentBox.gallery[Math.min(photoIdx, currentBox.gallery.length - 1)] ?? currentBox.image}
                        alt={currentBox.name}
                        ratio="aspect-[4/3]"
                        sizes="(max-width: 1024px) 100vw, 50vw"
                      />
                    </div>
                    {currentBox.gallery.length > 1 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {currentBox.gallery.slice(0, 3).map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setPhotoIdx(idx)}
                            aria-pressed={photoIdx === idx}
                            className={`h2h-btn min-h-10 rounded-lg px-3 text-xs font-medium sm:min-h-11 sm:px-4 sm:text-sm ${
                              photoIdx === idx
                                ? "bg-ink text-paper"
                                : "border border-ink/20 bg-paper text-ink hover:bg-sand"
                            }`}
                          >
                            {idx === 0 ? "Hộp niêm phong" : `Ảnh mẫu #${idx}`}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}

                <div className="mt-4 rounded-xl bg-sand p-3.5 text-xs leading-relaxed text-ink sm:mt-5 sm:p-4 sm:text-sm">
                  <p className="flex items-center gap-2 font-semibold">
                    <ShieldCheck size={16} aria-hidden="true" className="shrink-0 text-verified" />
                    Chứng nhận HypeVerified & vệ sinh
                  </p>
                  <p className="mt-1.5 text-muted">
                    Sản phẩm bên trong là đồ 2hand đã qua sử dụng, được kiểm tra bề mặt, đo số đo thực tế, vệ sinh và dán mã QR kiểm định trước khi đóng hộp.
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-verified-soft px-2.5 py-1 text-xs font-medium text-verified-ink sm:px-3 sm:text-[13px]">
                    <Check size={13} aria-hidden="true" /> Hype2Hand Curated
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-ink sm:px-3 sm:text-[13px]">
                    <Gift size={13} aria-hidden="true" className="text-rust" /> +01 Free Session Pass
                  </span>
                </div>

                <h2 id="selected-box-title" className="mt-3 text-2xl font-semibold text-ink sm:text-3xl">
                  {currentBox.name}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{currentBox.description}</p>

                <div className="mt-4 flex flex-wrap items-baseline gap-2.5 sm:mt-5 sm:gap-3">
                  <p className="font-mono text-2xl font-semibold text-rust tabular-nums sm:text-3xl">
                    {formatMoney(currentSku.price)}
                  </p>
                  <p className="text-xs text-muted sm:text-sm">
                    Giá trị tham khảo{" "}
                    <span className="font-mono font-medium text-ink tabular-nums">
                      {formatMoney(currentBox.range[0])} – {formatMoney(currentBox.range[1])}
                    </span>{" "}
                    · Còn{" "}
                    <span className="font-mono font-medium text-ink tabular-nums">
                      {currentSku.stock}
                    </span>{" "}
                    hộp
                  </p>
                </div>

                {currentBox.skus.length > 1 && (
                  <div className="mt-4 sm:mt-5">
                    <p className="text-xs font-medium text-ink sm:text-sm">Chọn phân loại / cỡ:</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {currentBox.skus.map((sku) => (
                        <button
                          key={sku.id}
                          type="button"
                          onClick={() => setSelectedSkuId(sku.id)}
                          aria-pressed={currentSku.id === sku.id}
                          className={`h2h-btn min-h-10 rounded-lg px-3 text-xs font-medium sm:min-h-11 sm:px-4 sm:text-sm ${
                            currentSku.id === sku.id
                              ? "bg-ink text-paper"
                              : "border border-ink/20 bg-paper text-ink hover:bg-sand"
                          }`}
                        >
                          {sku.label} ({sku.stock})
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 rounded-xl border border-ink/12 bg-paper p-3.5 sm:mt-6 sm:p-4">
                  <h3 className="text-sm font-semibold text-ink sm:text-base">
                    Bảng tỷ lệ nhóm vật phẩm (Tổng 100%)
                  </h3>
                  <ul className="mt-2 divide-y divide-ink/10 text-xs sm:text-sm">
                    {currentBox.items.map(([percent, label]) => (
                      <li key={label} className="flex items-center justify-between gap-3 py-2">
                        <span className="min-w-0 break-words text-ink">{label}</span>
                        <span className="shrink-0 font-mono font-semibold text-rust tabular-nums">
                          {percent}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {addedBanner && (
                  <p
                    role="status"
                    className="mt-4 rounded-lg bg-verified-soft px-3.5 py-2.5 text-xs font-medium text-verified-ink sm:px-4 sm:text-sm"
                  >
                    {addedBanner}
                  </p>
                )}

                <div className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:gap-3">
                  <button
                    type="button"
                    disabled={currentSku.stock <= 0}
                    onClick={() => handleAdd(true)}
                    className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-rust px-5 text-sm font-medium text-paper hover:bg-rust-hover disabled:opacity-50 sm:min-h-12 sm:w-auto sm:flex-1 sm:px-6 sm:text-base"
                  >
                    {currentSku.stock > 0 ? (
                      <>
                        Mua ngay · {formatMoney(currentSku.price)} <ArrowRight size={16} aria-hidden="true" />
                      </>
                    ) : (
                      "Tạm hết hàng"
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={currentSku.stock <= 0}
                    onClick={() => handleAdd(false)}
                    className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-ink/25 bg-surface px-5 text-sm font-medium text-ink hover:bg-sand disabled:opacity-50 sm:min-h-12 sm:w-auto sm:text-base"
                  >
                    <ShoppingBag size={16} aria-hidden="true" /> Thêm vào giỏ
                  </button>
                </div>

                <p className="mt-3 text-xs text-muted sm:text-sm">
                  Hoàn tiền 100% trong 7 ngày nếu phát hiện lỗi rách hoặc ố không đúng mô tả.
                </p>
              </div>
            </section>
          )}

          {/* Interactive 3D Collector Card Showcase */}
          <section className="mt-8 grid items-center gap-6 rounded-2xl border border-ink/12 bg-sand/70 p-4 sm:mt-12 sm:gap-8 sm:p-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div className="min-w-0">
              <p className="text-xs font-medium text-rust sm:text-sm">Tặng kèm trong mỗi đơn Blindbox đã thanh toán</p>
              <h2 className="mt-1.5 text-xl font-semibold tracking-tight text-ink sm:text-3xl">
                Thẻ sưu tầm Lucky 64 Foil · Tỷ lệ xác định SHA-256
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-2.5 sm:text-base">
                Di chuột để quan sát ánh kim loại trên bề mặt thẻ hoặc chạm để lật xem mặt sau hồ sơ kiểm định 12 bước. Hệ thống phân bổ ngẫu nhiên minh bạch theo trọng số: 50% Normal, 25% Rare, 12.5% Legendary, 9.3% Ultra Legendary và 3.2% Secret.
              </p>
              <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-ink/12 pt-4 sm:mt-5 sm:gap-3 sm:pt-5">
                <div className="min-w-0">
                  <dt className="text-xs text-muted sm:text-[13px]">Tổng bộ thẻ</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-ink sm:text-base">64 thiết kế</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted sm:text-[13px]">Vé đấu giá</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-verified-ink sm:text-base">+01 Free Pass</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-xs text-muted sm:text-[13px]">Phân bổ thẻ</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-ink sm:text-base">SHA-256</dd>
                </div>
              </dl>
            </div>
            <div className="flex max-w-full justify-center overflow-hidden">
              <CollectorCard3D />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
