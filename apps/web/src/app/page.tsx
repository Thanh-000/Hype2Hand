import { HomeView } from "@/components/HomeView";
import { JournalSection } from "./journal";

export default function HomePage() {
  return <HomeView journal={<JournalSection />} />;
}
