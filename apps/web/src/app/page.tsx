import { HomeView } from "@/components/HomeView";
import { JournalSection } from "./journal";

export const dynamic = "force-dynamic";

export default function HomePage() {
  return <HomeView journal={<JournalSection />} />;
}
