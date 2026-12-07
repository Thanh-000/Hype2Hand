import { HomeView } from "@/components/HomeView";
import {
  fetchServerAuctionRooms,
  fetchServerAuctions,
  fetchServerBlindboxes,
  fetchServerJournal,
  fetchServerShoppingCategories,
} from "@/lib/serverCatalog";
import { JournalSection } from "./journal";

export const revalidate = 60;

export default async function HomePage() {
  const [blindboxes, rooms, auctions, categories, journal] = await Promise.all([
    fetchServerBlindboxes(20, 60),
    fetchServerAuctionRooms(30),
    fetchServerAuctions(8, 30),
    fetchServerShoppingCategories(60),
    fetchServerJournal(20, 60),
  ]);

  return (
    <HomeView
      initialBlindboxes={blindboxes}
      initialRooms={rooms}
      initialAuctions={auctions}
      initialCategories={categories}
      journal={<JournalSection initialData={journal} />}
    />
  );
}
