import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/BrandMark";
import { JournalSection } from "../journal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tạp chí H²H — Chuyện đồ cũ & Chuẩn kiểm định",
  description:
    "Ấn phẩm biên tập chuyên sâu về chuẩn chấm điểm Cond, đóng gói bền vững không rác nhựa và văn hóa đấu giá đồ sưu tầm minh bạch.",
};

export default function JournalPage() {
  return (
    <div className="pt-5 pb-4 sm:pt-8 sm:pb-6">
      <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Tạp chí H²H" }]} />
      </div>
      <JournalSection headingLevel="h1" />
    </div>
  );
}
