import type { Metadata } from "next";
import { AuctionsClient } from "@/components/AuctionsClient";
import { fetchServerAuctionRooms } from "@/lib/serverCatalog";

export const revalidate = 30;

export const metadata: Metadata = {
  title: "Phòng đấu giá C2C",
  description:
    "Sảnh phòng đấu giá C2C tuần tự theo lô với cọc hoàn 100% khi không thắng, miễn phí vào phòng bằng Free Session Pass và bảo vệ Escrow 48 giờ.",
};

export default async function AuctionsPage() {
  const initialRoomsResponse = await fetchServerAuctionRooms(30);
  return <AuctionsClient initialRoomsResponse={initialRoomsResponse} />;
}
