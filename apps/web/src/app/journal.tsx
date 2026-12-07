import { JournalCards } from "./journal-cards";
import { fetchServerJournal, type ServerJournalPost } from "@/lib/serverCatalog";

export type JournalPost = ServerJournalPost;

export async function JournalSection({
  headingLevel = "h2",
  initialData,
}: {
  headingLevel?: "h1" | "h2";
  initialData?: { posts: JournalPost[]; subscriberCount: number };
}) {
  const { posts, subscriberCount } = initialData ?? (await fetchServerJournal(20, 60));
  return (
    <JournalCards
      posts={posts}
      subscriberCount={subscriberCount}
      headingLevel={headingLevel}
    />
  );
}
