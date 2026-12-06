import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/BrandMark";
import { JournalSection } from "../journal";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tạp chí H²H — Chuyện đồ cũ",
  description:
    "Tìm hiểu tiêu chuẩn kiểm định Cond, đóng gói bền vững và cơ chế đấu giá minh bạch trên Hype2Hand.",
};

export default function JournalPage() {
  return (
    <div className="pt-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Tạp chí H²H" }]} />
      </div>
      <JournalSection headingLevel="h1" />
    </div>
  );
}
