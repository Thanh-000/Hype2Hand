"use client";

import dynamic from "next/dynamic";
import { SmartPhoto } from "@/components/BrandMark";
import type { Blindbox3DProps } from "./Blindbox3DStage";

const DynamicBlindbox3DStage = dynamic(
  () => import("./Blindbox3DStage").then((m) => m.Blindbox3DStage),
  {
    ssr: false,
    loading: () => (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-ink/12 bg-sand lg:aspect-[5/4]">
        <SmartPhoto
          src="/h2h-hero.png"
          alt="Đang khởi tạo mô hình hộp Blindbox 3D"
          ratio="aspect-[4/3] lg:aspect-[5/4]"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
        />
        <span className="absolute right-3.5 bottom-3.5 rounded-lg bg-ink/85 px-3 py-1.5 font-mono text-[12px] text-paper">
          Đang tải 3D Studio…
        </span>
      </div>
    ),
  }
);

export function Blindbox3DViewer(props: Blindbox3DProps) {
  return <DynamicBlindbox3DStage {...props} />;
}
