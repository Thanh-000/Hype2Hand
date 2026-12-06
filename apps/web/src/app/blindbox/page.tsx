"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Box, Check, Gift, Image as ImageIcon, ShieldCheck, ShoppingBag } from "lucide-react";
import { listBlindboxes } from "@/lib/api";
import { useCart } from "@/lib/cart";
import {
  formatMoney,
  mapBlindbox,
  type BlindboxViewModel,
} from "@/lib/format";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";
import { Blindbox3DViewer } from "@/components/three/Blindbox3DStageLoader";
import { CollectorCard3D } from "@/components/ui/CollectorCard3D";
import { TiltSurface } from "@/components/ui/TiltSurface";

const BOX_ACCENTS = ["#BF4520", "#1B7F5C", "#2D3142", "#9E3616", "#145D45"];
const BOX_MASCOTS = [
  "/images/mascot/card-secret.jpg",
  "/images/mascot/card-rare.jpg",
  "/images/mascot/card-legendary.jpg",
  "/images/mascot/card-ultra.jpg",
  "/images/mascot/card-normal.jpg",
];

function BlindboxContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { addItem, openDrawer } = useCart();

  const [boxes, setBoxes] = useState<BlindboxViewModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState("");
  const [selectedSkuId, setSelectedSkuId] = useState("");
  const [viewMode, setViewMode] = useState<"3d" | "photo">("3d");
  const [photoIdx, setPhotoIdx] = useState(0);
  const [addedBanner, setAddedBanner] = useState("");

  useEffect(() => {
    let active = true;
    listBlindboxes({ limit: 50, offset: 0 })
      .then((res) => {
        if (!active) return;
        const sorted = [...res.items].sort(
          (a, b) =>
            Number((a.randomness_disclosure?.display_order as number | undefined) ?? 999) -
            Number((b.randomness_disclosure?.display_order as number | undefined) ?? 999)
        );
        const mapped = sorted.map(mapBlindbox);
        setBoxes(mapped);
        const fromQuery = searchParams.get("box");
        const initial = mapped.find((b) => b.id === fromQuery) ?? mapped[0];
        if (initial) {
          setSelectedId(initial.id);
          setSelectedSkuId(initial.skus[0]?.id ?? "");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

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
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Blindbox 2Hand" }]} />

      <header className="max-w-3xl">
        <p className="text-sm font-medium text-rust">Cửa hàng B2C tuyển chọn</p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Blindbox đồ cũ công khai tỷ lệ
        </h1>
        <p className="mt-2.5 text-base leading-relaxed text-muted">
          Mỗi hộp chứa sản phẩm đã vệ sinh, chấm điểm Cond và cam kết giá trị tham khảo tối thiểu 110% giá bán kèm 01 vé vào phòng đấu giá miễn phí.
        </p>
      </header>

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-5" aria-busy="true">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-xl bg-sand" />
          ))}
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5" role="list">
            {boxes.map((item) => {
              const active = currentBox?.id === item.id;
              return (
                <TiltSurface key={item.id} maxTilt={4.5} className="rounded-xl">
                  <button
                    type="button"
                    onClick={() => selectBox(item)}
                    aria-pressed={active}
                    className={`group h2h-card flex h-full w-full flex-col overflow-hidden rounded-xl border text-left backdrop-blur-md ${
                      active
                        ? "border-rust bg-surface/92 ring-2 ring-rust/20"
                        : "border-paper/70 bg-surface/80"
                    }`}
                  >
                    <SmartPhoto
                      src={item.image}
                      alt={item.name}
                      ratio="aspect-[4/3]"
                      sizes="(max-width: 640px) 100vw, 20vw"
                      zoomOnHover
                    />
                    <div className="flex flex-1 flex-col p-4">
                      <h2 className="text-base font-semibold text-ink">{item.name}</h2>
                      <p className="mt-1 font-mono text-base font-semibold text-rust tabular-nums">
                        {formatMoney(item.price)}
                      </p>
                      <p className="mt-auto pt-2 text-sm text-muted">
                        Còn <span className="font-mono text-ink">{item.stock}</span> hộp
                      </p>
                    </div>
                  </button>
                </TiltSurface>
              );
            })}
          </div>

          {currentBox && currentSku && (
            <section
              aria-labelledby="selected-box-title"
              className="mt-10 grid gap-8 rounded-2xl border border-paper/70 bg-surface/80 p-6 shadow-sm backdrop-blur-md sm:p-8 lg:grid-cols-2"
            >
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex rounded-lg border border-ink/12 bg-paper p-1" role="tablist" aria-label="Chế độ xem hộp Blindbox">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "3d"}
                      onClick={() => setViewMode("3d")}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
                        viewMode === "3d" ? "bg-ink text-paper" : "text-ink hover:bg-sand"
                      }`}
                    >
                      <Box size={15} aria-hidden="true" /> Hộp 3D tương tác
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={viewMode === "photo"}
                      onClick={() => setViewMode("photo")}
                      className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${
                        viewMode === "photo" ? "bg-ink text-paper" : "text-ink hover:bg-sand"
                      }`}
                    >
                      <ImageIcon size={15} aria-hidden="true" /> Ảnh chụp thực tế
                    </button>
                  </div>
                  <span className="font-mono text-[13px] text-muted">
                    {viewMode === "3d" ? "Xoay 360° · Mở nắp xem thẻ" : `${currentBox.gallery.length} ảnh mẫu`}
                  </span>
                </div>

                {viewMode === "3d" ? (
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
                            className={`h2h-btn min-h-11 rounded-lg px-4 text-sm font-medium ${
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

                <div className="mt-5 rounded-xl bg-sand p-4 text-sm leading-relaxed text-ink">
                  <p className="flex items-center gap-2 font-semibold">
                    <ShieldCheck size={17} aria-hidden="true" className="text-verified" />
                    Chứng nhận HypeVerified & vệ sinh
                  </p>
                  <p className="mt-1.5 text-muted">
                    Sản phẩm bên trong là đồ 2hand đã qua sử dụng, được kiểm tra bề mặt, đo số đo thực tế, vệ sinh và dán mã QR kiểm định trước khi đóng hộp.
                  </p>
                </div>
              </div>

              <div className="flex flex-col">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-verified-soft px-3 py-1 text-[13px] font-medium text-verified-ink">
                    <Check size={14} aria-hidden="true" /> Hype2Hand Curated
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-sand px-3 py-1 text-[13px] font-medium text-ink">
                    <Gift size={14} aria-hidden="true" className="text-rust" /> +01 Free Session Pass
                  </span>
                </div>

                <h2 id="selected-box-title" className="mt-3 text-3xl font-semibold text-ink">
                  {currentBox.name}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-muted">{currentBox.description}</p>

                <div className="mt-5 flex flex-wrap items-baseline gap-3">
                  <p className="font-mono text-3xl font-semibold text-rust tabular-nums">
                    {formatMoney(currentSku.price)}
                  </p>
                  <p className="text-sm text-muted">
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
                  <div className="mt-5">
                    <p className="text-sm font-medium text-ink">Chọn phân loại / cỡ:</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {currentBox.skus.map((sku) => (
                        <button
                          key={sku.id}
                          type="button"
                          onClick={() => setSelectedSkuId(sku.id)}
                          aria-pressed={currentSku.id === sku.id}
                          className={`h2h-btn min-h-11 rounded-lg px-4 text-sm font-medium ${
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

                <div className="mt-6 rounded-xl border border-ink/12 bg-paper p-4">
                  <h3 className="text-base font-semibold text-ink">
                    Bảng tỷ lệ nhóm vật phẩm (Tổng 100%)
                  </h3>
                  <ul className="mt-2 divide-y divide-ink/10 text-sm">
                    {currentBox.items.map(([percent, label]) => (
                      <li key={label} className="flex items-center justify-between gap-4 py-2">
                        <span className="text-ink">{label}</span>
                        <span className="font-mono font-semibold text-rust tabular-nums">
                          {percent}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {addedBanner && (
                  <p
                    role="status"
                    className="mt-4 rounded-lg bg-verified-soft px-4 py-2.5 text-sm font-medium text-verified-ink"
                  >
                    {addedBanner}
                  </p>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={currentSku.stock <= 0}
                    onClick={() => handleAdd(true)}
                    className="h2h-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg bg-rust px-6 text-base font-medium text-paper hover:bg-rust-hover disabled:opacity-50"
                  >
                    {currentSku.stock > 0 ? (
                      <>
                        Mua ngay · {formatMoney(currentSku.price)} <ArrowRight size={17} aria-hidden="true" />
                      </>
                    ) : (
                      "Tạm hết hàng"
                    )}
                  </button>
                  <button
                    type="button"
                    disabled={currentSku.stock <= 0}
                    onClick={() => handleAdd(false)}
                    className="h2h-btn inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-ink/25 bg-surface px-5 text-base font-medium text-ink hover:bg-sand disabled:opacity-50"
                  >
                    <ShoppingBag size={17} aria-hidden="true" /> Thêm vào giỏ
                  </button>
                </div>

                <p className="mt-3 text-sm text-muted">
                  Hoàn tiền 100% trong 7 ngày nếu phát hiện lỗi rách hoặc ố không đúng mô tả.
                </p>
              </div>
            </section>
          )}

          {/* Interactive 3D Collector Card Showcase */}
          <section className="mt-12 grid items-center gap-8 rounded-2xl border border-ink/12 bg-sand/70 p-6 sm:p-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <p className="text-sm font-medium text-rust">Tặng kèm trong mỗi đơn Blindbox đã thanh toán</p>
              <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Thẻ sưu tầm Lucky 64 Foil · Tỷ lệ xác định SHA-256
              </h2>
              <p className="mt-2.5 text-base leading-relaxed text-muted">
                Di chuột để quan sát ánh kim loại trên bề mặt thẻ hoặc chạm để lật xem mặt sau hồ sơ kiểm định 12 bước. Hệ thống phân bổ ngẫu nhiên minh bạch theo trọng số: 50% Normal, 25% Rare, 12.5% Legendary, 9.3% Ultra Legendary và 3.2% Secret.
              </p>
              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-ink/12 pt-5">
                <div>
                  <dt className="text-[13px] text-muted">Tổng bộ thẻ</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-ink">64 thiết kế</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">Vé đấu giá</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-verified-ink">+01 Free Pass</dd>
                </div>
                <div>
                  <dt className="text-[13px] text-muted">Phân bổ thẻ</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-ink">SHA-256</dd>
                </div>
              </dl>
            </div>
            <div className="flex justify-center">
              <CollectorCard3D />
            </div>
          </section>
        </>
      )}
    </div>
  );
}

export default function BlindboxPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-base text-muted">Đang tải danh mục Blindbox…</div>}>
      <BlindboxContent />
    </Suspense>
  );
}
