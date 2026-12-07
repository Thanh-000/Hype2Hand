import type { Metadata } from "next";
import { MarketplaceClient } from "@/components/MarketplaceClient";
import {
  fetchServerShoppingCategories,
  fetchServerShoppingProducts,
} from "@/lib/serverCatalog";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Sàn đồ cũ đã kiểm định",
  description:
    "Mua bán đồ cũ tuyển chọn đã kiểm định 12 bước, công khai ảnh lỗi thực tế, đánh giá từ người mua xác thực và bảo vệ thanh toán Escrow 48 giờ.",
};

export default async function MarketplacePage() {
  const [initialCategories, initialProducts] = await Promise.all([
    fetchServerShoppingCategories(60),
    fetchServerShoppingProducts(20, 60),
  ]);

  return (
    <MarketplaceClient
      initialCategories={initialCategories}
      initialProducts={initialProducts}
    />
  );
}
