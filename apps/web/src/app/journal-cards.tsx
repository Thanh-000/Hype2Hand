"use client";

import { useEffect, useState } from "react";
import { Bell, Eye, Heart, MessageCircle } from "lucide-react";
import {
  createJournalComment,
  getJournalLikes,
  getJournalSubscription,
  listJournalComments,
  recordJournalView,
  subscribeJournal,
  toggleJournalLike,
  unsubscribeJournal,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { JournalComment } from "@/lib/types";
import { SmartPhoto } from "@/components/BrandMark";

export type JournalCardPost = {
  id: string;
  title: string;
  body: string;
  image: string;
  published_at?: string | null;
  comment_count?: number;
  like_count?: number;
  view_count?: number;
};

const VIEWED_STORAGE_KEY = "h2h_journal_read_posts_v2";

export function JournalCards({
  posts,
  subscriberCount: initialSubscriberCount,
  headingLevel = "h2",
}: {
  posts: JournalCardPost[];
  subscriberCount: number;
  headingLevel?: "h1" | "h2";
}) {
  const { token, openAuth } = useAuth();
  const [liked, setLiked] = useState<string[]>([]);
  const [likeCounts, setLikeCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(posts.map((post) => [post.id, post.like_count ?? 0]))
  );
  const [viewCounts, setViewCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(posts.map((post) => [post.id, post.view_count ?? 0]))
  );
  const [subscribed, setSubscribed] = useState(false);
  const [subscriberCount, setSubscriberCount] = useState(initialSubscriberCount);
  const [pendingLike, setPendingLike] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const [comments, setComments] = useState<Record<string, JournalComment[]>>({});
  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(posts.map((post) => [post.id, post.comment_count ?? 0]))
  );
  const [openPost, setOpenPost] = useState<string | null>(null);
  const [expandedBodies, setExpandedBodies] = useState<Record<string, boolean>>({});
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!token) {
      setLiked([]);
      setSubscribed(false);
      return;
    }
    let cancelled = false;
    void Promise.all([getJournalLikes(token), getJournalSubscription(token)])
      .then(([likes, subscription]) => {
        if (cancelled) return;
        setLiked(likes.post_ids);
        setSubscribed(subscription.subscribed);
        setSubscriberCount(subscription.subscriber_count);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token]);

  /** Record a view ONLY when a reader actually opens/expands an article. */
  const handleReadArticle = (postId: string, isNowOpen: boolean) => {
    setExpandedBodies((prev) => ({ ...prev, [postId]: isNowOpen }));
    if (!isNowOpen) return;
    let seen: string[] = [];
    try {
      seen = JSON.parse(window.sessionStorage.getItem(VIEWED_STORAGE_KEY) ?? "[]") as string[];
    } catch {
      seen = [];
    }
    if (seen.includes(postId)) return;
    void recordJournalView(postId)
      .then((res) => {
        setViewCounts((prev) => ({ ...prev, [postId]: res.view_count }));
        try {
          window.sessionStorage.setItem(VIEWED_STORAGE_KEY, JSON.stringify([...seen, postId]));
        } catch {
          // Optional session deduplication
        }
      })
      .catch(() => undefined);
  };

  const toggleLike = async (postId: string) => {
    if (!token) {
      openAuth("login");
      setError("Đăng nhập để thích bài viết.");
      return;
    }
    setPendingLike(postId);
    setError("");
    try {
      const result = await toggleJournalLike(token, postId);
      setLiked((prev) =>
        result.liked ? [...new Set([...prev, postId])] : prev.filter((id) => id !== postId)
      );
      setLikeCounts((prev) => ({ ...prev, [postId]: result.like_count }));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể cập nhật lượt thích.");
    } finally {
      setPendingLike("");
    }
  };

  const toggleSubscription = async () => {
    if (!token) {
      openAuth("login");
      setError("Đăng nhập để đăng ký nhận bài mới.");
      return;
    }
    setSubBusy(true);
    setError("");
    try {
      const result = subscribed ? await unsubscribeJournal(token) : await subscribeJournal(token);
      setSubscribed(result.subscribed);
      setSubscriberCount(result.subscriber_count);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể cập nhật đăng ký.");
    } finally {
      setSubBusy(false);
    }
  };

  const toggleComments = async (postId: string) => {
    setError("");
    if (openPost === postId) {
      setOpenPost(null);
      return;
    }
    setOpenPost(postId);
    if (comments[postId]) return;
    try {
      const response = await listJournalComments(postId);
      setComments((prev) => ({ ...prev, [postId]: response.items }));
      setCounts((prev) => ({ ...prev, [postId]: response.items.length }));
    } catch {
      setError("Không tải được bình luận.");
    }
  };

  const submitComment = async (postId: string) => {
    if (!token) {
      openAuth("login");
      setError("Đăng nhập để gửi bình luận.");
      return;
    }
    if (draft.trim().length < 2) {
      setError("Bình luận cần ít nhất 2 ký tự hiển thị.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const created = await createJournalComment(token, postId, draft.trim());
      setComments((prev) => ({ ...prev, [postId]: [...(prev[postId] ?? []), created] }));
      setCounts((prev) => ({ ...prev, [postId]: (prev[postId] ?? 0) + 1 }));
      setDraft("");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể gửi bình luận.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <p className="text-sm font-medium text-rust">Tạp chí Hype2Hand</p>
          {headingLevel === "h1" ? (
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Chuyện đồ cũ và quy trình kiểm định
            </h1>
          ) : (
            <h2 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Chuyện đồ cũ và quy trình kiểm định
            </h2>
          )}
          <p className="mt-2 text-base text-muted">
            Năm bài viết giải thích chuẩn chấm điểm Cond, cách đóng gói không rác nhựa và cơ chế đấu giá tuần tự.
          </p>
        </div>

        <button
          type="button"
          aria-pressed={subscribed}
          disabled={subBusy}
          onClick={() => {
            void toggleSubscription();
          }}
          className={`h2h-btn inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-medium disabled:opacity-55 ${
            subscribed
              ? "bg-verified text-paper"
              : "border border-rust bg-surface text-rust hover:bg-rust hover:text-paper"
          }`}
        >
          <Bell size={16} aria-hidden="true" />
          <span>{subscribed ? "Đã đăng ký nhận bài" : "Đăng ký nhận bài mới"}</span>
          <span className="font-mono tabular-nums">· {subscriberCount}</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {posts.length === 0 ? (
        <p className="rounded-xl border border-ink/12 bg-surface p-6 text-base text-muted">
          Hiện chưa có bài viết nào được xuất bản.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => {
            const isLiked = liked.includes(post.id);
            const isExpanded = Boolean(expandedBodies[post.id]);
            return (
              <article
                key={post.id}
                className="group h2h-card flex flex-col overflow-hidden rounded-xl border border-ink/12 bg-surface"
              >
                <SmartPhoto
                  src={post.image}
                  alt={post.title}
                  ratio="aspect-[4/3]"
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  zoomOnHover
                />

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold leading-snug text-ink">{post.title}</h3>
                  <p className={`mt-2.5 text-base leading-relaxed text-muted ${isExpanded ? "" : "line-clamp-3"}`}>
                    {post.body}
                  </p>

                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() => handleReadArticle(post.id, !isExpanded)}
                    className="mt-2 self-start py-1.5 text-sm font-medium text-rust underline-offset-4 hover:underline"
                  >
                    {isExpanded ? "Thu gọn bài viết" : "Đọc trọn bài viết"}
                  </button>

                  <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-ink/10 pt-4 text-sm">
                    <button
                      type="button"
                      aria-pressed={isLiked}
                      disabled={pendingLike === post.id}
                      onClick={() => {
                        void toggleLike(post.id);
                      }}
                      className={`inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium disabled:opacity-50 ${
                        isLiked ? "text-rust" : "text-ink hover:text-rust"
                      }`}
                    >
                      <Heart
                        size={16}
                        aria-hidden="true"
                        className={isLiked ? "fill-rust text-rust" : ""}
                      />
                      <span className="font-mono tabular-nums">{likeCounts[post.id] ?? 0}</span>
                    </button>

                    <button
                      type="button"
                      aria-expanded={openPost === post.id}
                      onClick={() => {
                        void toggleComments(post.id);
                      }}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 font-medium text-ink hover:text-rust"
                    >
                      <MessageCircle size={16} aria-hidden="true" />
                      <span>Bình luận</span>
                      <span className="font-mono tabular-nums">({counts[post.id] ?? 0})</span>
                    </button>

                    <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-sm text-muted tabular-nums">
                      <Eye size={15} aria-hidden="true" />
                      {viewCounts[post.id] ?? 0}
                    </span>
                  </div>

                  {openPost === post.id && (
                    <div className="mt-4 space-y-3 border-t border-ink/10 pt-4">
                      {comments[post.id]?.length ? (
                        <ul className="space-y-2.5">
                          {comments[post.id].map((comment) => (
                            <li key={comment.id} className="rounded-lg bg-sand p-3 text-sm">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-ink">{comment.author_name}</span>
                                <time
                                  className="font-mono text-[13px] text-muted"
                                  dateTime={comment.created_at}
                                >
                                  {new Date(comment.created_at).toLocaleDateString("vi-VN")}
                                </time>
                              </div>
                              <p className="mt-1 leading-relaxed text-ink">{comment.body}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-sm text-muted">Chưa có bình luận nào cho bài viết này.</p>
                      )}

                      <div>
                        <label
                          htmlFor={`comment-input-${post.id}`}
                          className="block text-sm font-medium text-ink"
                        >
                          Viết bình luận
                        </label>
                        <textarea
                          id={`comment-input-${post.id}`}
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          maxLength={1200}
                          rows={2}
                          placeholder="Chia sẻ nhận xét của bạn…"
                          className="mt-1.5 block w-full rounded-lg border border-ink/20 bg-paper px-3 py-2 text-base text-ink"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            void submitComment(post.id);
                          }}
                          className="h2h-btn mt-2 inline-flex min-h-11 items-center justify-center rounded-lg bg-rust px-4 text-sm font-medium text-paper hover:bg-rust-hover disabled:opacity-55"
                        >
                          {busy ? "Đang gửi…" : "Gửi bình luận"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
