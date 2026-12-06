import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/BrandMark";
import { PoliciesCenter } from "@/components/PoliciesCenter";

export const metadata: Metadata = {
  title: "An toàn & Chính sách",
  description:
    "Trung tâm tin cậy Hype2Hand: quy trình Escrow 48 giờ, công cụ tính thuế NĐ 117/2025, kiểm định 12 bước, thang điểm Cond và bảo vệ dữ liệu cá nhân Luật 91/2025/QH15.",
};

export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "An toàn & Chính sách" }]} />
      <PoliciesCenter />
    </div>
  );
}
