"use client";

import dynamic from "next/dynamic";

const TrustShield3DStageDynamic = dynamic(
  () => import("./TrustShield3DStage").then((m) => m.TrustShield3DStage),
  {
    ssr: false,
    loading: () => (
      <div className="h2h-holo-stage flex h-[390px] w-full animate-pulse items-center justify-center rounded-3xl border border-paper/80 text-sm text-muted">
        Đang khởi tạo mô hình Khiên Escrow 3D…
      </div>
    ),
  }
);

export function TrustShield3DViewer() {
  return <TrustShield3DStageDynamic />;
}
