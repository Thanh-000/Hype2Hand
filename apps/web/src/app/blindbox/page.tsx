import type { Metadata } from "next";
import { BlindboxClient } from "@/components/BlindboxClient";
import { fetchServerBlindboxes } from "@/lib/serverCatalog";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blindbox đồ cũ tuyển chọn",
  description:
    "Blindbox đồ cũ kiểm định 12 bước công khai 100% tỷ lệ vật phẩm, lọc đúng cỡ và tặng kèm 01 Free Session Pass vào phòng đấu giá C2C.",
};

export default async function BlindboxPage() {
  const initialBlindboxes = await fetchServerBlindboxes(50, 60);
  return <BlindboxClient initialBlindboxes={initialBlindboxes} />;
}
