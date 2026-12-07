"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Gavel,
  Lock,
  Maximize2,
  ShieldCheck,
  Sparkles,
  Ticket,
  UserCheck,
  Wallet,
  X,
} from "lucide-react";
import {
  confirmAuctionRoomEntryDeposit,
  getAuctionRoom,
  getMyAuctionRoomParticipation,
  getWallet,
  joinAuctionRoom,
  listAuctionRooms,
  placeAuctionBid,
  primePublicApiCache,
  refundAuctionRoomEntry,
  topUpWallet,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { conditionLabel, formatMoney, safeImage } from "@/lib/format";
import type { AuctionRoom, AuctionRoomLot } from "@/lib/types";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";
import { AuctionRingCarousel3D } from "@/components/three/AuctionRingCarousel3D";
import { GlassSelect } from "@/components/ui/GlassSelect";

function AuctionQuerySync({
  onRoomParam,
}: {
  onRoomParam: (roomId: string | null) => void;
}) {
  const searchParams = useSearchParams();
  const roomParam = searchParams.get("room");
  useEffect(() => {
    onRoomParam(roomParam);
  }, [roomParam, onRoomParam]);
  return null;
}

export function AuctionsClient({
  initialRoomsResponse,
}: {
  initialRoomsResponse?: { items: AuctionRoom[]; limit: number; offset: number } | null;
}) {
  const router = useRouter();
  const { token, openAuth } = useAuth();

  const initialRooms = useMemo(
    () => initialRoomsResponse?.items ?? [],
    [initialRoomsResponse]
  );
  const initialDefaultRoomId = useMemo(
    () =>
      (initialRooms.find((r) => r.status === "live") ?? initialRooms[0])?.room_id ??
      "",
    [initialRooms]
  );

  const [rooms, setRooms] = useState<AuctionRoom[]>(initialRooms);
  const [selectedRoomId, setSelectedRoomId] = useState(initialDefaultRoomId);
  const [enteredRoom, setEnteredRoom] = useState(false);
  const [room, setRoom] = useState<AuctionRoom | null>(null);
  const [inspectedLotId, setInspectedLotId] = useState<string | null>(null);
  const [zoomedPhoto, setZoomedPhoto] = useState<{ src: string; title: string } | null>(null);
  const [loading, setLoading] = useState(initialRooms.length === 0);

  const [participation, setParticipation] = useState<{
    status: string;
    entry_deposit_minor: number;
  }>({ status: "not_joined", entry_deposit_minor: 0 });
  const [balance, setBalance] = useState(0);
  const [passes, setPasses] = useState(0);

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const handleRoomParam = useCallback(
    (queryRoom: string | null) => {
      if (queryRoom) {
        setSelectedRoomId(queryRoom);
        setEnteredRoom(true);
      } else {
        setEnteredRoom(false);
      }
    },
    []
  );

  useEffect(() => {
    if (initialRoomsResponse?.items?.length) {
      primePublicApiCache("/api/v1/auctions/rooms", initialRoomsResponse);
      return;
    }

    let active = true;
    listAuctionRooms()
      .then((res) => {
        if (!active) return;
        setRooms(res.items);
        const initial =
          res.items.find((r) => r.status === "live") ?? res.items[0];
        if (initial) {
          setSelectedRoomId((prev) => prev || initial.room_id);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialRoomsResponse]);

  const refreshWallet = useCallback(async () => {
    if (!token) {
      setBalance(0);
      setPasses(0);
      return;
    }
    try {
      const w = await getWallet(token);
      setBalance(w.balance_minor);
      setPasses(w.session_passes);
    } catch {
      // ignore transient wallet error
    }
  }, [token]);

  const refreshRoom = useCallback(async () => {
    if (!selectedRoomId) return;
    try {
      const detail = await getAuctionRoom(selectedRoomId);
      setRoom(detail);
      if (token) {
        const me = await getMyAuctionRoomParticipation(token, selectedRoomId);
        setParticipation({
          status: me.status,
          entry_deposit_minor: me.entry_deposit_minor,
        });
      } else {
        setParticipation({ status: "not_joined", entry_deposit_minor: 0 });
      }
    } catch {
      // ignore transient polling error
    }
  }, [selectedRoomId, token]);

  useEffect(() => {
    void refreshWallet();
  }, [refreshWallet]);

  // Only fetch & poll room detail when the user has actually entered a room (zero wasted lobby polling!)
  useEffect(() => {
    if (!enteredRoom || !selectedRoomId) return;
    setInspectedLotId(null);
    void refreshRoom();
    const id = window.setInterval(() => {
      if (!document.hidden) {
        void refreshRoom();
      }
    }, 4000);
    const onVisibility = () => {
      if (!document.hidden) {
        void refreshRoom();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enteredRoom, selectedRoomId, refreshRoom]);

  // The lot currently bidding (or next up in room sequence)
  const liveLot: AuctionRoomLot | null = useMemo(() => {
    if (!room?.lots?.length) return null;
    return (
      room.lots.find((lot) => lot.status === "bidding") ??
      room.lots.find((lot) => lot.position === room.current_position) ??
      room.lots[0]
    );
  }, [room]);

  // The lot currently displayed in the gallery podium (defaults to liveLot, user can click any lot #1..#4 to inspect!)
  const displayedLot: AuctionRoomLot | null = useMemo(() => {
    if (!room?.lots?.length) return null;
    if (inspectedLotId) {
      const found = room.lots.find((lot) => lot.room_lot_id === inspectedLotId);
      if (found) return found;
    }
    return liveLot;
  }, [room, inspectedLotId, liveLot]);

  const isPreviewingOtherLot = Boolean(
    displayedLot && liveLot && displayedLot.room_lot_id !== liveLot.room_lot_id
  );

  // Sync live server countdown for the bidding lot
  useEffect(() => {
    const target = liveLot;
    if (!target || target.status !== "bidding" || !target.ends_at) {
      setSecondsLeft(room?.countdown_seconds ?? 15);
      return;
    }
    const rawEnds = target.ends_at;
    const normalizedEnds =
      rawEnds.endsWith("Z") || /[+-]\d{2}:\d{2}$/.test(rawEnds) ? rawEnds : `${rawEnds}Z`;
    const compute = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(normalizedEnds).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };
    compute();
    const tick = setInterval(compute, 1000);
    return () => clearInterval(tick);
  }, [liveLot, room]);

  useEffect(() => {
    if (!zoomedPhoto) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomedPhoto(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomedPhoto]);

  const isJoinedActive = participation.status === "active";
  const currentBid = displayedLot?.current_bid_minor ?? null;
  const minBid = displayedLot?.minimum_bid_minor ?? 0;
  const increment = Math.max(10_000, displayedLot?.minimum_increment_minor || 20_000);
  const bidSteps = useMemo(() => {
    if (!displayedLot) return [];
    return [
      { label: "Đặt tối thiểu", amount: minBid },
      { label: `+1 bước`, amount: minBid + increment },
      { label: `+2 bước`, amount: minBid + increment * 2 },
    ];
  }, [displayedLot, minBid, increment]);

  const handleJoinRoom = async () => {
    if (!token) {
      openAuth("login");
      return;
    }
    if (!room) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const joined = await joinAuctionRoom(token, room.room_id);
      if (joined.confirmation_required) {
        await confirmAuctionRoomEntryDeposit(token, room.room_id);
      }
      await Promise.all([refreshWallet(), refreshRoom()]);
      setNotice(
        joined.session_pass_used
          ? "Đã dùng 01 Free Session Pass — quyền trả giá trong phòng đã được mở khóa."
          : `Đã giữ cọc ${formatMoney(joined.entry_deposit_minor)} — hoàn 100% nếu bạn không thắng lô nào.`
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể mở cổng vé vào phòng.");
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceBid = async (amountMinor: number) => {
    if (!token) {
      openAuth("login");
      return;
    }
    if (!displayedLot) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await placeAuctionBid(token, displayedLot.auction_session_id, {
        amount_minor: amountMinor,
        idempotency_key: `bid-${displayedLot.auction_session_id}-${displayedLot.current_bid_id ?? "open"}-${amountMinor}`,
      });
      await refreshRoom();
      setNotice(`Đã ghi nhận mức trả giá ${formatMoney(amountMinor)} cho Lô #${displayedLot.position}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Đặt giá không thành công.");
    } finally {
      setBusy(false);
    }
  };

  const handleQuickTopUp = async () => {
    if (!token) {
      openAuth("login");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await topUpWallet(token, 200_000);
      await refreshWallet();
      setNotice("Đã nạp thêm 200.000₫ demo vào Ví H²H.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể nạp ví.");
    } finally {
      setBusy(false);
    }
  };

  const handleRefundEntry = async () => {
    if (!token || !room) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await refundAuctionRoomEntry(token, room.room_id);
      await Promise.all([refreshWallet(), refreshRoom()]);
      setNotice(
        res.idempotent
          ? "Tiền cọc vào phòng đã được hoàn trước đó."
          : `Đã hoàn ${formatMoney(res.refunded_minor)} về Ví H²H.`
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể hoàn cọc phiên.");
    } finally {
      setBusy(false);
    }
  };

  const handleEnterRoomFromRing = (roomId: string) => {
    setSelectedRoomId(roomId);
    setEnteredRoom(true);
    setInspectedLotId(null);
    setError("");
    setNotice("");
    // UI/UX Pro Max Navigation Rule: preserve predictable browser Back history with push
    router.push(`/auctions?room=${encodeURIComponent(roomId)}`, { scroll: true });
  };

  const handleReturnToRing = () => {
    setEnteredRoom(false);
    setInspectedLotId(null);
    setError("");
    setNotice("");
    router.push("/auctions", { scroll: true });
  };

  const needsDepositTopUp = Boolean(
    room && token && !isJoinedActive && passes === 0 && balance < room.entry_deposit_minor
  );
  const isDisplayedBidding = displayedLot?.status === "bidding";
  const countdownMax = Math.max(room?.countdown_seconds ?? 15, 1);
  const countdownRatio = isDisplayedBidding ? Math.min(100, (secondsLeft / countdownMax) * 100) : 100;

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-8 lg:px-8">
      <Suspense fallback={null}>
        <AuctionQuerySync onRoomParam={handleRoomParam} />
      </Suspense>
      <Breadcrumbs
        items={
          enteredRoom && room
            ? [
                { label: "Trang chủ", href: "/" },
                { label: "Sảnh vòng xoay đấu giá", href: "/auctions" },
                { label: room.title },
              ]
            : [{ label: "Trang chủ", href: "/" }, { label: "Phòng đấu giá C2C" }]
        }
      />

      {!enteredRoom ? (
        <>
          <div className="mb-5 max-w-3xl sm:mb-7">
            <p className="text-xs font-medium text-rust sm:text-sm">
              Đấu giá tuần tự theo lô · Chọn phòng trên vòng xoay 3D
            </p>
            <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
              Sảnh phòng đấu giá đồ sưu tầm
            </h1>
            <p className="mt-1.5 text-sm text-muted sm:mt-2 sm:text-base">
              Kéo xoay vòng 3D để xem trước các phòng đấu giá đang mở, chọn phòng phù hợp rồi bấm vào phòng riêng để xem toàn bộ 4 lô, mở cổng vé và trả giá trực tiếp.
            </p>
          </div>

          {loading ? (
            <div className="h2h-skeleton h-[340px] rounded-2xl sm:h-[460px] sm:rounded-3xl" aria-busy="true" />
          ) : rooms.length > 0 ? (
            <div className="max-w-full overflow-hidden rounded-2xl sm:rounded-3xl">
              <AuctionRingCarousel3D
                rooms={rooms}
                initialRoomId={selectedRoomId}
                passes={passes}
                onEnterRoom={handleEnterRoomFromRing}
              />
            </div>
          ) : (
            <p className="rounded-2xl border border-paper/75 bg-surface/80 p-8 text-center text-sm text-muted backdrop-blur-md sm:text-base">
              Hiện chưa có phòng đấu giá nào đang mở.
            </p>
          )}
        </>
      ) : (
        <>
          {/* Compact Single-Row Room Command Bar (fits theater cleanly above the fold) */}
          <header className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-paper/80 bg-surface/82 px-3 py-2.5 shadow-xs backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={handleReturnToRing}
                className="h2h-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-ink/14 bg-paper/90 px-3 text-xs font-semibold text-ink hover:border-rust/40 hover:bg-surface sm:min-h-10 sm:px-3.5 sm:text-sm"
              >
                <ArrowLeft size={14} aria-hidden="true" /> Sảnh vòng xoay
              </button>

              <div className="hidden h-6 w-px bg-ink/12 sm:block" aria-hidden="true" />

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  <h1 className="truncate font-display text-base font-bold text-ink sm:text-xl">
                    {room?.title ?? "Phòng đấu giá đồ sưu tầm"}
                  </h1>
                  {room && (
                    <span
                      role="status"
                      aria-atomic="true"
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold sm:text-[12px] ${
                        room.status === "live"
                          ? "bg-rust/12 text-rust"
                          : room.status === "completed"
                          ? "bg-verified-soft text-verified-ink"
                          : "bg-amber-500/15 text-amber-900"
                      }`}
                    >
                      <span
                        className={`size-1.5 rounded-full ${
                          room.status === "live"
                            ? "animate-pulse bg-rust"
                            : room.status === "completed"
                            ? "bg-verified"
                            : "bg-amber-600"
                        }`}
                        aria-hidden="true"
                      />
                      {room.status === "live"
                        ? "Đang đấu trực tiếp"
                        : room.status === "completed"
                        ? "Phiên đã kết thúc"
                        : "Phòng sắp mở"}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Custom Frosted-Glass Quick Room Switcher (no ugly native <select>) */}
              {rooms.length > 1 && (
                <GlassSelect
                  value={selectedRoomId}
                  ariaLabel="Chuyển nhanh sang phòng đấu giá khác"
                  align="left"
                  onChange={(roomId) => handleEnterRoomFromRing(roomId)}
                  options={rooms.map((r, idx) => ({
                    value: r.room_id,
                    label: `Phòng ${String(idx + 1).padStart(2, "0")}`,
                    hint: r.status === "live" ? "Đang đấu" : "Sắp mở",
                    icon: <Gavel size={13} aria-hidden="true" />,
                  }))}
                />
              )}

              {/* Compact Wallet & Pass Status */}
              {token && (
                <div className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-ink/12 bg-paper/90 px-2.5 text-xs font-medium text-ink sm:min-h-10 sm:gap-2 sm:px-3 sm:text-[13px]">
                  <Wallet size={14} aria-hidden="true" className="text-rust" />
                  <span className="font-mono font-semibold tabular-nums">{formatMoney(balance)}</span>
                  {passes > 0 && (
                    <span className="rounded-full bg-verified-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-verified-ink sm:text-[11px]">
                      {passes} vé
                    </span>
                  )}
                </div>
              )}

              {/* Entry Access Status Badge */}
              {isJoinedActive && (
                <span className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-verified px-3 text-xs font-semibold text-paper shadow-xs sm:min-h-10 sm:px-3.5 sm:text-[13px]">
                  <CheckCircle2 size={14} aria-hidden="true" /> Đã mở cổng vé
                </span>
              )}
            </div>
          </header>

          {/* Inline Atomic Feedback Banners */}
          {error && (
            <p
              role="alert"
              className="mt-3 rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
            >
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              aria-atomic="true"
              className="mt-3 rounded-xl border border-verified/25 bg-verified-soft px-4 py-3 text-sm font-medium text-verified-ink"
            >
              {notice}
            </p>
          )}

          {loading || !room ? (
            <div className="h2h-skeleton mt-5 h-[420px] rounded-2xl sm:h-[520px] sm:rounded-3xl" aria-busy="true" />
          ) : (
            <div className="relative mt-4 overflow-hidden rounded-2xl border border-paper/65 p-3 shadow-[0_26px_64px_-22px_rgba(32,36,52,0.34)] ring-1 ring-ink/10 sm:rounded-3xl sm:p-6">
              {/* GPU-downsampled Dynamic Frosted-Glass Backdrop following the currently inspected lot */}
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
                <div
                  className="absolute top-1/2 left-1/2 h-[240px] w-[420px]"
                  style={{ transform: "translate3d(-50%,-50%,0) scale(3.6)" }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={safeImage(displayedLot?.image_url)}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover blur-[10px] saturate-[1.35] brightness-[0.84] transition-all duration-700"
                    draggable={false}
                  />
                </div>
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_90%_80%_at_25%_25%,rgba(255,252,247,0.68)_0%,rgba(250,247,242,0.78)_55%,rgba(28,32,48,0.34)_100%)]" />
              </div>

              {/* INTERACTIVE 4-LOT TIMELINE RAIL (Clickable thumbnails to inspect every lot!) */}
              <div
                role="tablist"
                aria-label="Danh sách 4 lô sản phẩm trong phòng đấu giá"
                className="relative z-10 grid grid-cols-2 gap-2 sm:gap-2.5 lg:grid-cols-4"
              >
                {(room.lots ?? []).map((lot) => {
                  const isSelected = displayedLot?.room_lot_id === lot.room_lot_id;
                  const isBidding = lot.status === "bidding";
                  const isSold = lot.status === "sold";
                  return (
                    <button
                      key={lot.room_lot_id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setInspectedLotId(lot.room_lot_id)}
                      className={`h2h-btn flex min-w-0 items-center gap-2 rounded-xl border p-2 text-left transition-all sm:gap-3 sm:rounded-2xl sm:p-2.5 ${
                        isSelected
                          ? "border-rust bg-surface shadow-md ring-2 ring-rust/25"
                          : isBidding
                          ? "border-rust/50 bg-rust/12 text-ink hover:bg-surface/95"
                          : "border-paper/75 bg-surface/75 text-ink backdrop-blur-md hover:bg-surface/95"
                      }`}
                    >
                      <div className="relative size-10 shrink-0 overflow-hidden rounded-lg border border-ink/10 bg-sand sm:size-12 sm:rounded-xl">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={safeImage(lot.image_url)}
                          alt={lot.title}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-0.5 left-0.5 rounded bg-ink/82 px-1 font-mono text-[9px] font-bold text-paper sm:text-[10px]">
                          #{lot.position}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5">
                          <span
                            className={`inline-flex items-center gap-1 whitespace-nowrap text-[10px] font-semibold sm:text-[11px] ${
                              isBidding
                                ? "text-rust"
                                : isSold
                                ? "text-verified-ink"
                                : "text-muted"
                            }`}
                          >
                            <span
                              className={`size-1.5 shrink-0 rounded-full ${
                                isBidding
                                  ? "animate-pulse bg-rust"
                                  : isSold
                                  ? "bg-verified"
                                  : "bg-ink/30"
                              }`}
                              aria-hidden="true"
                            />
                            {isBidding
                              ? "Đang đấu"
                              : isSold
                              ? "Đã chốt"
                              : lot.status === "ended_no_bids"
                              ? "Hết lượt"
                              : "Chờ"}
                          </span>
                          <span className="whitespace-nowrap font-mono text-[10px] font-semibold text-rust tabular-nums sm:text-[11px]">
                            {formatMoney(lot.current_bid_minor ?? lot.minimum_bid_minor)}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs font-semibold text-ink sm:text-[13px]">
                          {lot.title}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* MAIN 2-COLUMN AUCTION THEATER */}
              <div className="relative z-10 mt-4 grid gap-4 sm:mt-5 sm:gap-5 lg:grid-cols-[1.08fr_0.92fr]">
                {/* LEFT — Editorial Product Gallery Podium */}
                <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-paper/80 bg-surface/90 shadow-lg backdrop-blur-md">
                  <div className="relative">
                    <SmartPhoto
                      src={safeImage(displayedLot?.image_url)}
                      alt={displayedLot?.title ?? room.title}
                      ratio="aspect-[16/10]"
                      sizes="(max-width: 1024px) 100vw, 52vw"
                      priority
                    />
                    {/* Clean Minimal Top-Left Lot Tag */}
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5 sm:top-3.5 sm:left-3.5 sm:gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-paper/25 bg-ink/85 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-paper backdrop-blur-sm sm:px-3 sm:py-1 sm:text-[12px]">
                        LÔ #{displayedLot?.position ?? 1} / {room.lots?.length ?? 4}
                      </span>
                      {isPreviewingOtherLot && (
                        <span className="rounded-full bg-amber-400/95 px-2.5 py-0.5 font-mono text-[10px] font-bold text-ink shadow-xs sm:py-1 sm:text-[11px]">
                          Đang xem trước
                        </span>
                      )}
                    </div>

                    {/* Fullscreen Zoom Inspection Button */}
                    {displayedLot && (
                      <button
                        type="button"
                        onClick={() =>
                          setZoomedPhoto({
                            src: safeImage(displayedLot.image_url),
                            title: displayedLot.title,
                          })
                        }
                        aria-label="Phóng to ảnh sản phẩm để kiểm tra chi tiết"
                        className="h2h-btn absolute right-3 bottom-3 inline-flex min-h-8 items-center gap-1.5 rounded-full border border-paper/35 bg-ink/72 px-2.5 text-[11px] font-medium text-paper backdrop-blur-md hover:bg-ink sm:right-3.5 sm:bottom-3.5 sm:min-h-9 sm:px-3 sm:text-[12px]"
                      >
                        <Maximize2 size={12} aria-hidden="true" /> Soi chi tiết
                      </button>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-4 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <h2 className="font-display text-lg font-bold leading-snug text-ink sm:text-2xl">
                        {displayedLot?.title ?? "Chưa có lô đang mở"}
                      </h2>
                    </div>

                    <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">
                      {displayedLot?.description ||
                        room.description ||
                        "Sản phẩm độc bản được kiểm định kỹ tình trạng trước khi đưa lên sàn."}
                    </p>

                    {/* 3-Tile HypeVerified Trust & Provenance Strip */}
                    <dl className="mt-4 grid grid-cols-3 gap-1.5 border-t border-ink/10 pt-3.5 text-[11px] sm:mt-5 sm:gap-2.5 sm:pt-4 sm:text-[13px]">
                      <div className="min-w-0 rounded-xl bg-paper/90 p-2 sm:p-3">
                        <dt className="truncate text-muted">Tình trạng</dt>
                        <dd className="mt-0.5 truncate font-mono font-semibold text-ink">
                          {displayedLot ? conditionLabel(displayedLot.condition_code) : "—"}
                        </dd>
                      </div>
                      <div className="min-w-0 rounded-xl bg-verified-soft/75 p-2 sm:p-3">
                        <dt className="truncate text-verified-ink/80">Kiểm định</dt>
                        <dd className="mt-0.5 inline-flex items-center gap-1 truncate font-semibold text-verified-ink">
                          <ShieldCheck size={12} aria-hidden="true" className="shrink-0" /> 12 bước QR
                        </dd>
                      </div>
                      <div className="min-w-0 rounded-xl bg-paper/90 p-2 sm:p-3">
                        <dt className="truncate text-muted">Bảo vệ tiền</dt>
                        <dd className="mt-0.5 truncate font-mono font-semibold text-ink">Escrow 48h</dd>
                      </div>
                    </dl>

                    {displayedLot?.seller_name && (
                      <p className="mt-3.5 inline-flex items-center gap-1.5 text-xs text-muted sm:text-sm">
                        <UserCheck size={14} aria-hidden="true" className="shrink-0 text-verified" />
                        Người ký gửi:{" "}
                        <strong className="font-semibold text-ink">{displayedLot.seller_name}</strong>
                      </p>
                    )}
                  </div>
                </article>

                {/* RIGHT — Smart Progressive-Disclosure Bidding & Entry Console */}
                <aside className="h2h-obsidian flex min-w-0 flex-col rounded-2xl border border-paper/18 bg-[#171B2A]/94 p-4 text-paper shadow-xl backdrop-blur-xl sm:p-6">
                  {/* Top Price & Context-Aware Status/Clock Header (ZERO alarming fake 00:00!) */}
                  <div className="border-b border-paper/14 pb-4 sm:pb-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 sm:gap-4">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-paper/70 sm:text-[13px]">
                          {currentBid !== null ? "Giá dẫn đầu hiện tại" : "Giá khởi điểm"}
                        </p>
                        <p className="mt-1 font-mono text-2xl font-bold tracking-tight text-paper tabular-nums sm:text-4xl">
                          {formatMoney(currentBid ?? minBid)}
                        </p>
                        <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-paper/78 sm:text-[13px]">
                          Bước giá tối thiểu:
                          <strong className="font-mono text-amber-300 tabular-nums">
                            +{formatMoney(increment)}
                          </strong>
                        </p>
                      </div>

                      <div className="text-right">
                        {isDisplayedBidding ? (
                          <>
                            <p className="text-xs font-medium text-paper/70 sm:text-[13px]">Đếm ngược hồi gõ</p>
                            <p
                              className={`mt-1 font-mono text-2xl font-bold tabular-nums sm:text-4xl ${
                                secondsLeft <= 5 ? "text-live" : "text-amber-300"
                              }`}
                              aria-live="off"
                            >
                              {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                              {String(secondsLeft % 60).padStart(2, "0")}
                            </p>
                            <div className="mt-1.5 flex items-center justify-end gap-1 font-mono text-[10px] text-paper/75 sm:gap-1.5 sm:text-[11px]">
                              {[1, 2, 3].map((step) => {
                                const hit = (displayedLot?.callout_count ?? 0) >= step;
                                return (
                                  <span
                                    key={step}
                                    className={`inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 sm:px-2 ${
                                      hit
                                        ? "bg-live text-ink font-bold"
                                        : "bg-paper/10 text-paper/65"
                                    }`}
                                  >
                                    Hồi {step}
                                  </span>
                                );
                              })}
                            </div>
                          </>
                        ) : displayedLot?.status === "sold" ? (
                          <div className="inline-flex flex-col items-end">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-verified/25 px-3 py-1 text-xs font-semibold text-emerald-300">
                              <CheckCircle2 size={13} aria-hidden="true" /> Đã chốt búa
                            </span>
                            <p className="mt-1.5 text-xs text-paper/65">
                              Chuyển sang lô tiếp theo
                            </p>
                          </div>
                        ) : (
                          <div className="inline-flex flex-col items-end">
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/18 px-3 py-1 text-xs font-semibold text-amber-200">
                              <Clock size={13} aria-hidden="true" />
                              {displayedLot?.status === "ended_no_bids"
                                ? "Đã hết lượt"
                                : "Chờ mở lượt"}
                            </span>
                            <p className="mt-1.5 font-mono text-xs text-paper/70">
                              Chu kỳ {room.countdown_seconds}s · 3 hồi gõ
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Visual countdown progress bar ONLY when actively bidding */}
                    {isDisplayedBidding && (
                      <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-paper/12">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-300 to-live transition-all duration-700"
                          style={{ width: `${countdownRatio}%` }}
                        />
                      </div>
                    )}
                  </div>

                  {/* MIDDLE — Contextual Progressive Action Deck (ZERO Dead Gray Disabled Buttons!) */}
                  <div className="mt-5">
                    {isPreviewingOtherLot && liveLot?.status === "bidding" ? (
                      <div className="rounded-2xl border border-amber-300/30 bg-amber-300/10 p-4">
                        <p className="text-sm font-semibold text-amber-200">
                          Bạn đang xem trước Lô #{displayedLot?.position}
                        </p>
                        <p className="mt-1 text-[13px] text-paper/80">
                          Lô #{liveLot.position} ({liveLot.title}) hiện đang nhận trả giá trực tiếp trong phòng.
                        </p>
                        <button
                          type="button"
                          onClick={() => setInspectedLotId(liveLot.room_lot_id)}
                          className="h2h-btn mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 text-sm font-bold text-ink hover:bg-amber-200"
                        >
                          Quay về Lô #{liveLot.position} đang đấu <ArrowRight size={15} aria-hidden="true" />
                        </button>
                      </div>
                    ) : !token ? (
                      /* Step 1: Guest -> Direct 1-click Login CTA */
                      <div className="rounded-2xl border border-paper/15 bg-paper/6 p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-amber-200 uppercase">
                          <Lock size={13} aria-hidden="true" /> Tham gia trả giá minh bạch
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-paper/85">
                          Đăng nhập để mở cổng vé bằng <strong className="text-paper">Free Session Pass (0₫)</strong> hoặc cọc{" "}
                          <strong className="font-mono text-amber-300 tabular-nums">
                            {formatMoney(room.entry_deposit_minor)}
                          </strong>{" "}
                          (hoàn 100% nếu không thắng lô nào).
                        </p>
                        <button
                          type="button"
                          onClick={() => openAuth("login")}
                          className="h2h-btn mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-rust px-5 text-sm font-semibold text-paper shadow-md hover:bg-rust-hover"
                        >
                          Đăng nhập để tham gia phòng <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </div>
                    ) : !isJoinedActive ? (
                      /* Step 2: Logged-in but not yet unlocked -> Inline 1-Click Ticket/Deposit Gate! */
                      <div className="rounded-2xl border border-live/35 bg-live/10 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-amber-200 uppercase">
                            <Ticket size={14} aria-hidden="true" /> Mở khóa quyền trả giá
                          </span>
                          <span className="font-mono text-xs text-paper/80">
                            Ví: {formatMoney(balance)}
                          </span>
                        </div>

                        <p className="mt-2 text-sm leading-relaxed text-paper/88">
                          {passes > 0 ? (
                            <>
                              Bạn có <strong className="text-emerald-300">{passes} Free Session Pass</strong> — mở phòng ngay với{" "}
                              <strong className="font-mono text-paper">0₫ tiền cọc</strong>.
                            </>
                          ) : needsDepositTopUp ? (
                            <>
                              Cần cọc{" "}
                              <strong className="font-mono text-amber-300">
                                {formatMoney(room.entry_deposit_minor)}
                              </strong>{" "}
                              để mở khóa trả giá (hoàn 100% nếu không thắng). Nạp nhanh demo 200.000₫ vào ví trước để tiếp tục.
                            </>
                          ) : (
                            <>
                              Đặt cọc{" "}
                              <strong className="font-mono text-amber-300">
                                {formatMoney(room.entry_deposit_minor)}
                              </strong>{" "}
                              từ Ví H²H để tham gia tất cả 4 lô trong phòng (hoàn 100% nếu không thắng).
                            </>
                          )}
                        </p>

                        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
                          {needsDepositTopUp ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                void handleQuickTopUp();
                              }}
                              className="h2h-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-rust px-4 text-sm font-semibold text-paper shadow-md hover:bg-rust-hover disabled:opacity-50"
                            >
                              <Wallet size={16} aria-hidden="true" />
                              {busy ? "Đang nạp ví…" : "1. Nạp nhanh 200.000₫ vào Ví H²H"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => {
                                void handleJoinRoom();
                              }}
                              className="h2h-btn inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-rust px-4 text-sm font-semibold text-paper shadow-md hover:bg-rust-hover disabled:opacity-50"
                            >
                              <Ticket size={16} aria-hidden="true" />
                              {busy
                                ? "Đang mở phòng…"
                                : passes > 0
                                ? "Dùng 01 Free Pass · Mở khóa ngay"
                                : `Đặt cọc ${formatMoney(room.entry_deposit_minor)} · Mở khóa phòng`}
                            </button>
                          )}
                        </div>
                      </div>
                    ) : isDisplayedBidding ? (
                      /* Step 3A: Unlocked + Active Bidding -> Crisp 1-Tap Bidding Controls! */
                      <div className="space-y-3">
                        <div className="flex items-center justify-between text-[13px]">
                          <span className="font-medium text-paper/90">Chọn mức trả giá nhanh:</span>
                          <span className="font-mono text-xs text-emerald-300">● Sẵn sàng trả giá</span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 min-[360px]:grid-cols-3 sm:gap-2.5">
                          {bidSteps.map((step, idx) => (
                            <button
                              key={step.amount}
                              type="button"
                              disabled={busy || secondsLeft === 0}
                              onClick={() => {
                                void handlePlaceBid(step.amount);
                              }}
                              className={`h2h-btn flex min-h-13 flex-col items-center justify-center rounded-xl px-2 py-2 text-center disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-14 sm:px-3 ${
                                idx === 0
                                  ? "bg-rust text-paper shadow-md hover:bg-rust-hover"
                                  : "border border-paper/25 bg-paper/10 text-paper hover:bg-paper/20"
                              }`}
                            >
                              <span className="text-[11px] opacity-85 sm:text-[12px]">{step.label}</span>
                              <span className="font-mono text-xs font-bold tabular-nums sm:text-[15px]">
                                {formatMoney(step.amount)}
                              </span>
                            </button>
                          ))}
                        </div>
                        <p className="text-[12px] leading-relaxed text-paper/65">
                          Mọi lượt trả giá đã xác nhận không thể rút lại. Hệ thống tự động chặn người bán tự đẩy giá.
                        </p>
                      </div>
                    ) : (
                      /* Step 3B: Unlocked + Waiting for lot to open or finished */
                      <div className="rounded-2xl border border-verified/35 bg-verified/15 p-4">
                        <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-300">
                          <Sparkles size={15} aria-hidden="true" />
                          {room.status === "completed"
                            ? "Phiên đấu giá đã khép lại"
                            : "Bạn đã giữ chỗ hợp lệ trong phòng"}
                        </p>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-paper/82">
                          {room.status === "completed"
                            ? "Cảm ơn bạn đã tham gia phiên đấu giá. Nếu không thắng lô nào, bạn có thể rút lại 100% tiền cọc ngay bên dưới."
                            : `Bạn có thể xem trước cả 4 lô ở thanh phía trên. Bộ nút trả giá sẽ tự động kích hoạt ngay khi Lô #${displayedLot?.position ?? 1} mở búa.`}
                        </p>
                        {room.status === "completed" && participation.entry_deposit_minor > 0 && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              void handleRefundEntry();
                            }}
                            className="h2h-btn mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-paper px-4 text-sm font-semibold text-ink hover:bg-sand disabled:opacity-50"
                          >
                            Hoàn cọc {formatMoney(participation.entry_deposit_minor)} về Ví H²H
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* BOTTOM — Live Hammer Callout Timeline + Quick Top-up */}
                  <div className="mt-5 flex flex-1 flex-col border-t border-paper/14 pt-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="flex items-center gap-2 text-sm font-semibold text-paper">
                        <Gavel size={15} aria-hidden="true" className="text-live" />
                        Diễn biến gõ búa · Lô #{displayedLot?.position ?? 1}
                      </h3>
                      {token && !needsDepositTopUp && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            void handleQuickTopUp();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-paper/20 px-2.5 py-1 text-xs font-medium text-paper/85 hover:bg-paper/12 disabled:opacity-50"
                        >
                          <Wallet size={12} aria-hidden="true" /> + Nạp demo 200k
                        </button>
                      )}
                    </div>

                    {displayedLot?.callouts?.length ? (
                      <ul className="mt-3 max-h-40 divide-y divide-paper/12 overflow-y-auto font-mono text-xs sm:text-[13px]">
                        {[...displayedLot.callouts].reverse().map((c) => (
                          <li key={c.sequence_number} className="flex flex-wrap items-center justify-between gap-1.5 py-2 sm:gap-2">
                            <span className="text-paper/65">
                              {new Date(c.occurred_at).toLocaleTimeString("vi-VN", { hour12: false })}
                            </span>
                            <span className="rounded bg-paper/10 px-2 py-0.5 text-[11px] text-paper/90 sm:text-xs">
                              Lần gọi #{c.callout_count}
                            </span>
                            <strong className="text-amber-300 tabular-nums">
                              {formatMoney(c.amount_minor)}
                            </strong>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="mt-3 rounded-xl border border-dashed border-paper/15 bg-paper/4 px-4 py-4 text-center text-[13px] text-paper/68">
                        Chưa có lượt trả giá nào cho Lô #{displayedLot?.position ?? 1}. Mức giá mở màn là{" "}
                        <strong className="font-mono text-paper/90">{formatMoney(minBid)}</strong>.
                      </div>
                    )}

                    <p className="mt-auto flex items-center gap-1.5 pt-4 text-[12px] text-paper/68">
                      <ShieldCheck size={14} aria-hidden="true" className="shrink-0 text-emerald-300" />
                      Thanh toán bảo vệ Escrow 48h · Hoàn tiền 7 ngày nếu phát hiện lỗi ẩn.
                    </p>
                  </div>
                </aside>
              </div>
            </div>
          )}
        </>
      )}

      {/* High-Res Lot Photo Inspection Lightbox */}
      {zoomedPhoto && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomedPhoto(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/82 p-3 backdrop-blur-sm sm:p-4"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ảnh phóng to ${zoomedPhoto.title}`}
            className="relative max-h-[90dvh] max-w-[calc(100vw-1.5rem)] overflow-hidden rounded-2xl border border-paper/25 bg-ink shadow-2xl sm:max-w-4xl"
          >
            <button
              type="button"
              onClick={() => setZoomedPhoto(null)}
              aria-label="Đóng ảnh phóng to"
              className="h2h-btn absolute top-3 right-3 z-10 grid size-10 place-items-center rounded-full bg-ink/80 text-paper hover:bg-rust"
            >
              <X size={18} aria-hidden="true" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={zoomedPhoto.src}
              alt={zoomedPhoto.title}
              loading="eager"
              decoding="async"
              className="max-h-[82dvh] max-w-full w-auto object-contain"
            />
            <p className="bg-ink/90 px-4 py-2.5 text-center text-sm font-medium text-paper">
              {zoomedPhoto.title}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
