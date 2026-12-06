"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  BookOpen,
  Clock,
  Eye,
  Heart,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from "lucide-react";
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

type EditorialTopic = "all" | "inspection" | "sustainability" | "auction" | "collector";

const TOPIC_LABELS: Record<EditorialTopic, string> = {
  all: "Tất cả ấn phẩm",
  inspection: "Kiểm định Cond",
  sustainability: "Bền vững",
  auction: "Đấu giá C2C",
  collector: "Sưu tầm & Blindbox",
};

function classifyPost(post: JournalCardPost): { topic: Exclude<EditorialTopic, "all">; minutes: number } {
  const titleLower = post.title.toLowerCase();
  const fullText = `${post.title} ${post.body}`.toLowerCase();
  const wordCount = post.body.trim().split(/\s+/).length;
  const minutes = Math.max(2, Math.min(8, Math.ceil(wordCount / 55) + 1));
  if (titleLower.includes("đóng gói") || titleLower.includes("rác") || titleLower.includes("tái chế")) {
    return { topic: "sustainability", minutes };
  }
  if (titleLower.includes("đấu giá") || titleLower.includes("gõ búa") || titleLower.includes("escrow")) {
    return { topic: "auction", minutes };
  }
  if (titleLower.includes("blindbox") || titleLower.includes("thẻ") || titleLower.includes("sưu tầm")) {
    return { topic: "collector", minutes };
  }
  if (fullText.includes("cond") || fullText.includes("kiểm định") || fullText.includes("vệ sinh")) {
    return { topic: "inspection", minutes };
  }
  return { topic: "collector", minutes };
}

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
  const [activeTopic, setActiveTopic] = useState<EditorialTopic>("all");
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
  const [readerPostId, setReaderPostId] = useState<string | null>(null);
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

  useEffect(() => {
    if (!readerPostId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setReaderPostId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [readerPostId]);

  const enrichedPosts = useMemo(
    () =>
      posts.map((post, idx) => ({
        ...post,
        issueNumber: String(idx + 1).padStart(2, "0"),
        ...classifyPost(post),
      })),
    [posts]
  );

  const filteredPosts = useMemo(
    () =>
      activeTopic === "all"
        ? enrichedPosts
        : enrichedPosts.filter((p) => p.topic === activeTopic),
    [enrichedPosts, activeTopic]
  );

  const coverStory = filteredPosts[0] ?? null;
  const secondaryStories = filteredPosts.slice(1);
  const readingPost = enrichedPosts.find((p) => p.id === readerPostId) ?? null;

  const openReader = async (postId: string) => {
    setError("");
    setReaderPostId(postId);

    // Record view once per browser session when article is opened
    let seen: string[] = [];
    try {
      seen = JSON.parse(window.sessionStorage.getItem(VIEWED_STORAGE_KEY) ?? "[]") as string[];
    } catch {
      seen = [];
    }
    if (!seen.includes(postId)) {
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
    }

    // Load comments lazily
    if (!comments[postId]) {
      try {
        const response = await listJournalComments(postId);
        setComments((prev) => ({ ...prev, [postId]: response.items }));
        setCounts((prev) => ({ ...prev, [postId]: response.items.length }));
      } catch {
        setError("Không tải được bình luận.");
      }
    }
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
    <section className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      {/* Editorial Magazine Masthead */}
      <header className="border-y border-ink/15 py-5 sm:py-6">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium tracking-wider text-muted uppercase sm:gap-3 sm:text-[12px]">
          <span className="inline-flex items-center gap-1.5 font-mono text-rust sm:gap-2">
            <BookOpen size={14} aria-hidden="true" className="shrink-0" />
            HYPE2HAND EDITORIAL JOURNAL · ISSUE 01
          </span>
          <span className="font-mono">HÀ NỘI · 2026 · {posts.length} ẤN PHẨM CHUYÊN SÂU</span>
        </div>

        <div className="mt-3.5 flex flex-wrap items-end justify-between gap-4 sm:mt-4 sm:gap-6">
          <div className="min-w-0 max-w-2xl">
            {headingLevel === "h1" ? (
              <h1 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl lg:text-5xl">
                Chuyện đồ cũ & chuẩn kiểm định.
              </h1>
            ) : (
              <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl">
                Chuyện đồ cũ & chuẩn kiểm định.
              </h2>
            )}
            <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-2.5 sm:text-base">
              Hồ sơ biên tập về thang chấm điểm Cond 12 bước, quy trình đóng gói không rác nhựa và nghệ thuật định giá đấu giá tuần tự.
            </p>
          </div>

          <button
            type="button"
            aria-pressed={subscribed}
            disabled={subBusy}
            onClick={() => {
              void toggleSubscription();
            }}
            className={`h2h-btn inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold shadow-xs disabled:opacity-55 sm:min-h-11 sm:w-auto sm:px-5 sm:text-sm ${
              subscribed
                ? "bg-verified text-paper"
                : "border border-ink/18 bg-surface/85 text-ink backdrop-blur-md hover:border-rust hover:bg-rust hover:text-paper"
            }`}
          >
            <Bell size={15} aria-hidden="true" />
            <span>{subscribed ? "Đã theo dõi số mới" : "Đăng ký nhận số mới"}</span>
            <span className="rounded-full bg-current/12 px-2 py-0.5 font-mono text-xs tabular-nums">
              {subscriberCount}
            </span>
          </button>
        </div>

        {/* Clean Topic Filter Tabs */}
        <div
          className="h2h-no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pt-1"
          role="tablist"
          aria-label="Lọc chuyên mục tạp chí"
        >
          {(Object.keys(TOPIC_LABELS) as EditorialTopic[]).map((topic) => {
            const active = activeTopic === topic;
            const count =
              topic === "all"
                ? enrichedPosts.length
                : enrichedPosts.filter((p) => p.topic === topic).length;
            if (topic !== "all" && count === 0) return null;
            return (
              <button
                key={topic}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTopic(topic)}
                className={`h2h-btn inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full px-4 text-[13px] font-medium whitespace-nowrap ${
                  active
                    ? "bg-ink text-paper shadow-xs"
                    : "border border-ink/12 bg-surface/75 text-ink backdrop-blur-sm hover:bg-surface"
                }`}
              >
                <span>{TOPIC_LABELS[topic]}</span>
                <span className="font-mono text-[11px] opacity-75">{count}</span>
              </button>
            );
          })}
        </div>
      </header>

      {error && (
        <p role="alert" className="mt-6 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      {filteredPosts.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-paper/75 bg-surface/80 p-8 text-center text-base text-muted backdrop-blur-md">
          Hiện chưa có bài viết nào trong chuyên mục này.
        </p>
      ) : (
        <div className="mt-8 space-y-8">
          {/* COVER STORY HERO FEATURE SPREAD */}
          {coverStory && (
            <article className="group overflow-hidden rounded-3xl border border-paper/80 bg-surface/84 shadow-[0_22px_50px_-24px_rgba(45,49,66,0.32)] backdrop-blur-md">
              <div className="grid lg:grid-cols-[1.22fr_1fr]">
                <button
                  type="button"
                  onClick={() => {
                    void openReader(coverStory.id);
                  }}
                  className="relative block overflow-hidden text-left"
                >
                  <SmartPhoto
                    src={coverStory.image}
                    alt={coverStory.title}
                    ratio="aspect-[16/10] lg:h-full lg:aspect-auto"
                    sizes="(max-width: 1024px) 100vw, 55vw"
                    priority={headingLevel === "h1"}
                    zoomOnHover
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex items-center gap-2 sm:top-4 sm:left-4">
                    <span className="inline-flex items-center gap-1 rounded-full bg-ink/85 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wide text-amber-200 backdrop-blur-md sm:px-3 sm:py-1 sm:text-[11px]">
                      <Sparkles size={11} aria-hidden="true" /> {coverStory.issueNumber} · BÀI TIÊU ĐIỂM
                    </span>
                  </div>
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-paper/90 px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink backdrop-blur-sm sm:bottom-4 sm:left-4 sm:px-3 sm:py-1 sm:text-[12px]">
                    <Clock size={12} aria-hidden="true" className="text-rust" /> {coverStory.minutes} phút đọc
                  </span>
                </button>

                <div className="flex min-w-0 flex-col justify-between p-4 sm:p-8 lg:p-10">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                      <span className="rounded-full bg-rust/12 px-3 py-1 text-rust">
                        {TOPIC_LABELS[coverStory.topic]}
                      </span>
                      <span className="font-mono text-muted">Ban Biên Tập H²H</span>
                    </div>

                    <h3 className="mt-3 font-display text-xl font-bold leading-snug text-ink sm:mt-4 sm:text-3xl">
                      <button
                        type="button"
                        onClick={() => {
                          void openReader(coverStory.id);
                        }}
                        className="text-left transition-colors hover:text-rust"
                      >
                        {coverStory.title}
                      </button>
                    </h3>

                    <p className="mt-3 border-l-2 border-rust/45 pl-3.5 text-sm leading-relaxed text-muted line-clamp-4 sm:mt-4 sm:pl-4 sm:text-base">
                      {coverStory.body}
                    </p>
                  </div>

                  <div className="mt-5 space-y-4 sm:mt-7 sm:space-y-5">
                    <button
                      type="button"
                      onClick={() => {
                        void openReader(coverStory.id);
                      }}
                      className="h2h-btn inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-paper shadow-md hover:bg-rust sm:px-6"
                    >
                      Đọc bài tiêu điểm <ArrowUpRight size={16} aria-hidden="true" />
                    </button>

                    <div className="flex flex-wrap items-center gap-3 border-t border-ink/10 pt-3.5 text-xs text-muted sm:gap-4 sm:pt-4 sm:text-sm">
                      <button
                        type="button"
                        aria-pressed={liked.includes(coverStory.id)}
                        disabled={pendingLike === coverStory.id}
                        onClick={() => {
                          void toggleLike(coverStory.id);
                        }}
                        className={`inline-flex min-h-10 items-center gap-1.5 font-medium ${
                          liked.includes(coverStory.id) ? "text-rust" : "text-ink hover:text-rust"
                        }`}
                      >
                        <Heart
                          size={16}
                          aria-hidden="true"
                          className={liked.includes(coverStory.id) ? "fill-rust text-rust" : ""}
                        />
                        <span className="font-mono tabular-nums">{likeCounts[coverStory.id] ?? 0}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          void openReader(coverStory.id);
                        }}
                        className="inline-flex min-h-10 items-center gap-1.5 font-medium text-ink hover:text-rust"
                      >
                        <MessageCircle size={16} aria-hidden="true" />
                        <span>Thảo luận</span>
                        <span className="font-mono tabular-nums">({counts[coverStory.id] ?? 0})</span>
                      </button>

                      <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-xs tabular-nums">
                        <Eye size={14} aria-hidden="true" /> {viewCounts[coverStory.id] ?? 0} lượt đọc
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* SECONDARY 2-COLUMN EDITORIAL SPREAD */}
          {secondaryStories.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {secondaryStories.map((post) => {
                const isLiked = liked.includes(post.id);
                return (
                  <article
                    key={post.id}
                    className="group h2h-card flex flex-col overflow-hidden rounded-2xl border border-paper/80 bg-surface/84 shadow-xs backdrop-blur-md"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        void openReader(post.id);
                      }}
                      className="relative block overflow-hidden text-left"
                    >
                      <SmartPhoto
                        src={post.image}
                        alt={post.title}
                        ratio="aspect-[16/10]"
                        sizes="(max-width: 768px) 100vw, 50vw"
                        zoomOnHover
                      />
                      <span className="absolute top-3.5 left-3.5 rounded-full bg-ink/82 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-paper backdrop-blur-sm">
                        NO. {post.issueNumber}
                      </span>
                      <span className="absolute right-3.5 bottom-3.5 inline-flex items-center gap-1 rounded-full bg-paper/90 px-2.5 py-0.5 font-mono text-[11px] font-medium text-ink backdrop-blur-sm">
                        <Clock size={11} aria-hidden="true" className="text-rust" /> {post.minutes} phút
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col p-4 sm:p-6">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold uppercase">
                        <span className="text-rust">{TOPIC_LABELS[post.topic]}</span>
                        <span className="font-mono font-normal text-muted">
                          {post.published_at
                            ? new Date(post.published_at).toLocaleDateString("vi-VN")
                            : "Ấn phẩm 2026"}
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-bold leading-snug text-ink sm:mt-2.5 sm:text-xl">
                        <button
                          type="button"
                          onClick={() => {
                            void openReader(post.id);
                          }}
                          className="text-left transition-colors group-hover:text-rust"
                        >
                          {post.title}
                        </button>
                      </h3>

                      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted sm:mt-2.5 sm:text-[15px]">
                        {post.body}
                      </p>

                      <div className="mt-auto pt-5">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-4 text-sm">
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              aria-pressed={isLiked}
                              disabled={pendingLike === post.id}
                              onClick={() => {
                                void toggleLike(post.id);
                              }}
                              className={`inline-flex min-h-9 items-center gap-1.5 font-medium ${
                                isLiked ? "text-rust" : "text-ink hover:text-rust"
                              }`}
                            >
                              <Heart
                                size={15}
                                aria-hidden="true"
                                className={isLiked ? "fill-rust text-rust" : ""}
                              />
                              <span className="font-mono tabular-nums">{likeCounts[post.id] ?? 0}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                void openReader(post.id);
                              }}
                              className="inline-flex min-h-9 items-center gap-1.5 font-medium text-muted hover:text-rust"
                            >
                              <MessageCircle size={15} aria-hidden="true" />
                              <span className="font-mono tabular-nums">{counts[post.id] ?? 0}</span>
                            </button>

                            <span className="inline-flex items-center gap-1 font-mono text-xs text-muted tabular-nums">
                              <Eye size={14} aria-hidden="true" /> {viewCounts[post.id] ?? 0}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              void openReader(post.id);
                            }}
                            className="inline-flex items-center gap-1 text-sm font-semibold text-rust hover:underline underline-offset-4"
                          >
                            Đọc trọn bài <ArrowUpRight size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Editorial Long-Form Reader & Discussion Modal */}
      {readingPost && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReaderPostId(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-2 backdrop-blur-sm sm:p-6"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="editorial-reader-title"
            className="flex max-h-[90dvh] w-full max-w-[calc(100vw-1rem)] flex-col overflow-hidden rounded-2xl border border-paper/40 bg-paper text-ink shadow-2xl sm:max-w-3xl sm:rounded-3xl"
          >
            {/* Top Reader Bar */}
            <div className="flex items-center justify-between gap-2 border-b border-ink/10 bg-surface/90 px-3.5 py-3 backdrop-blur-md sm:gap-3 sm:px-5 sm:py-3.5">
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] font-semibold text-rust sm:text-xs">
                <span>NO. {readingPost.issueNumber}</span>
                <span className="text-ink/30">·</span>
                <span>{TOPIC_LABELS[readingPost.topic].toUpperCase()}</span>
                <span className="text-ink/30">·</span>
                <span className="text-muted">{readingPost.minutes} PHÚT ĐỌC</span>
              </div>
              <button
                type="button"
                onClick={() => setReaderPostId(null)}
                aria-label="Đóng trình đọc bài viết"
                className="h2h-btn grid size-9 shrink-0 place-items-center rounded-full border border-ink/15 bg-paper text-ink hover:bg-sand"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Editorial Article + Discussion */}
            <div className="flex-1 overflow-y-auto">
              <SmartPhoto
                src={readingPost.image}
                alt={readingPost.title}
                ratio="aspect-[16/9]"
                sizes="(max-width: 768px) 100vw, 768px"
              />

              <div className="mx-auto max-w-2xl px-4 py-5 sm:px-8 sm:py-7">
                <h2
                  id="editorial-reader-title"
                  className="font-display text-xl font-bold leading-tight text-ink sm:text-3xl"
                >
                  {readingPost.title}
                </h2>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-muted">
                  <span>Ban Biên Tập Hype2Hand</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs">
                    <Eye size={13} aria-hidden="true" /> {viewCounts[readingPost.id] ?? 0} lượt đọc
                  </span>
                </div>

                <div className="mt-6 space-y-4 text-base leading-[1.85] text-ink/90">
                  {readingPost.body
                    .split(/\n+/)
                    .filter(Boolean)
                    .map((para, idx) => (
                      <p key={idx}>{para}</p>
                    ))}
                </div>

                {/* Action bar */}
                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-y border-ink/12 py-4">
                  <button
                    type="button"
                    aria-pressed={liked.includes(readingPost.id)}
                    disabled={pendingLike === readingPost.id}
                    onClick={() => {
                      void toggleLike(readingPost.id);
                    }}
                    className={`h2h-btn inline-flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold ${
                      liked.includes(readingPost.id)
                        ? "bg-rust text-paper"
                        : "border border-ink/18 bg-surface text-ink hover:border-rust"
                    }`}
                  >
                    <Heart
                      size={15}
                      aria-hidden="true"
                      className={liked.includes(readingPost.id) ? "fill-paper" : ""}
                    />
                    <span>Thích bài viết</span>
                    <span className="font-mono tabular-nums">({likeCounts[readingPost.id] ?? 0})</span>
                  </button>

                  <span className="font-mono text-xs text-muted">
                    Hype2Hand Verified Editorial · 2026
                  </span>
                </div>

                {/* Discussion Section */}
                <div className="mt-6">
                  <h3 className="flex items-center gap-2 font-display text-lg font-bold text-ink">
                    <MessageCircle size={18} aria-hidden="true" className="text-rust" />
                    Bình luận bạn đọc ({counts[readingPost.id] ?? 0})
                  </h3>

                  {comments[readingPost.id]?.length ? (
                    <ul className="mt-4 space-y-3">
                      {comments[readingPost.id].map((comment) => (
                        <li
                          key={comment.id}
                          className="rounded-xl border border-ink/10 bg-surface p-3.5 text-sm"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-ink">{comment.author_name}</span>
                            <time
                              className="font-mono text-xs text-muted"
                              dateTime={comment.created_at}
                            >
                              {new Date(comment.created_at).toLocaleDateString("vi-VN")}
                            </time>
                          </div>
                          <p className="mt-1.5 leading-relaxed text-ink/85">{comment.body}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-muted">
                      Chưa có bình luận nào. Hãy chia sẻ góc nhìn của bạn về chủ đề này.
                    </p>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void submitComment(readingPost.id);
                    }}
                    className="mt-4 flex gap-2"
                  >
                    <label htmlFor={`reader-comment-${readingPost.id}`} className="sr-only">
                      Viết bình luận
                    </label>
                    <input
                      id={`reader-comment-${readingPost.id}`}
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Chia sẻ nhận xét hoặc câu hỏi của bạn…"
                      className="min-h-11 min-w-0 flex-1 rounded-xl border border-ink/18 bg-surface px-3.5 text-sm text-ink sm:px-4"
                    />
                    <button
                      type="submit"
                      disabled={busy}
                      className="h2h-btn inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-rust px-4 text-sm font-semibold text-paper hover:bg-rust-hover disabled:opacity-50"
                    >
                      <Send size={14} aria-hidden="true" /> Gửi
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
