import type {
  AuctionListResponse,
  AuctionRoom,
  BlindboxListResponse,
  ShoppingCategory,
  ShoppingProductListResponse,
} from "@/lib/types";

export type ServerJournalPost = {
  id: string;
  title: string;
  body: string;
  image: string;
  published_at?: string | null;
  comment_count?: number;
  like_count?: number;
  view_count?: number;
};

const API_ORIGIN = (
  process.env.API_PROXY_TARGET ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000"
).replace(/\/$/, "");

async function serverGetJson<T>(
  path: string,
  revalidateSeconds: number,
  timeoutMs = 5500
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${API_ORIGIN}${path}`, {
      next: { revalidate: revalidateSeconds },
      signal: controller.signal,
    });
    if (!response.ok) return null;
    return (await response.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchServerBlindboxes(
  limit = 20,
  revalidateSeconds = 60
): Promise<BlindboxListResponse | null> {
  return serverGetJson<BlindboxListResponse>(
    `/api/v1/blindboxes?limit=${limit}&offset=0`,
    revalidateSeconds
  );
}

export async function fetchServerAuctionRooms(
  revalidateSeconds = 30
): Promise<{ items: AuctionRoom[]; limit: number; offset: number } | null> {
  return serverGetJson<{ items: AuctionRoom[]; limit: number; offset: number }>(
    "/api/v1/auctions/rooms",
    revalidateSeconds
  );
}

export async function fetchServerAuctions(
  limit = 8,
  revalidateSeconds = 30
): Promise<AuctionListResponse | null> {
  return serverGetJson<AuctionListResponse>(
    `/api/v1/auctions?limit=${limit}&offset=0`,
    revalidateSeconds
  );
}

export async function fetchServerShoppingCategories(
  revalidateSeconds = 60
): Promise<{ items: ShoppingCategory[] } | null> {
  return serverGetJson<{ items: ShoppingCategory[] }>(
    "/api/v1/shopping/categories",
    revalidateSeconds
  );
}

export async function fetchServerShoppingProducts(
  limit = 20,
  revalidateSeconds = 60
): Promise<ShoppingProductListResponse | null> {
  return serverGetJson<ShoppingProductListResponse>(
    `/api/v1/shopping/products?limit=${limit}&offset=0&sort=newest`,
    revalidateSeconds
  );
}

export async function fetchServerJournal(
  limit = 20,
  revalidateSeconds = 60
): Promise<{ posts: ServerJournalPost[]; subscriberCount: number }> {
  const payload = await serverGetJson<{
    items?: Array<{
      id: string;
      title: string;
      body: string;
      image_url?: string | null;
      published_at?: string | null;
      comment_count?: number;
      like_count?: number;
      view_count?: number;
    }>;
    subscriber_count?: number;
  }>(`/api/v1/journal?limit=${limit}`, revalidateSeconds);

  if (!payload) return { posts: [], subscriberCount: 0 };

  return {
    posts: (payload.items ?? []).map((post) => ({
      id: post.id,
      title: post.title,
      body: post.body,
      image: post.image_url ?? "",
      published_at: post.published_at ?? null,
      comment_count: post.comment_count ?? 0,
      like_count: post.like_count ?? 0,
      view_count: post.view_count ?? 0,
    })),
    subscriberCount: payload.subscriber_count ?? 0,
  };
}
