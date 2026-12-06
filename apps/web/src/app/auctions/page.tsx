"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Gavel, ShieldCheck, Ticket, Wallet, X } from "lucide-react";
import {
  confirmAuctionRoomEntryDeposit,
  getAuctionRoom,
  getMyAuctionRoomParticipation,
  getWallet,
  joinAuctionRoom,
  listAuctionRooms,
  placeAuctionBid,
  refundAuctionRoomEntry,
  topUpWallet,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { conditionLabel, formatMoney, safeImage } from "@/lib/format";
import type { AuctionRoom, AuctionRoomLot } from "@/lib/types";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";
import { AuctionRingCarousel3D } from "@/components/three/AuctionRingCarousel3D";
import { TiltSurface } from "@/components/ui/TiltSurface";

function AuctionsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token, openAuth } = useAuth();

  const [rooms, setRooms] = useState<AuctionRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState("");
  const [enteredRoom, setEnteredRoom] = useState(() => Boolean(searchParams.get("room")));
  const [room, setRoom] = useState<AuctionRoom | null>(null);
  const [loading, setLoading] = useState(true);

  const [participation, setParticipation] = useState<{
    status: string;
    entry_deposit_minor: number;
  }>({ status: "not_joined", entry_deposit_minor: 0 });
  const [balance, setBalance] = useState(0);
  const [passes, setPasses] = useState(0);

  const [secondsLeft, setSecondsLeft] = useState(0);
  const [gateOpen, setGateOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listAuctionRooms()
      .then((res) => {
        if (!active) return;
        setRooms(res.items);
        const queryRoom = searchParams.get("room");
        const initial =
          res.items.find((r) => r.room_id === queryRoom) ??
          res.items.find((r) => r.status === "live") ??
          res.items[0];
        if (initial) setSelectedRoomId(initial.room_id);
        setEnteredRoom(Boolean(queryRoom));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [searchParams]);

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

  useEffect(() => {
    if (!selectedRoomId) return;
    void refreshRoom();
    const id = setInterval(() => {
      void refreshRoom();
    }, 4000);
    return () => clearInterval(id);
  }, [selectedRoomId, refreshRoom]);

  const activeLot: AuctionRoomLot | null = useMemo(() => {
    if (!room?.lots?.length) return null;
    return (
      room.lots.find((lot) => lot.status === "bidding") ??
      room.lots.find((lot) => lot.position === room.current_position) ??
      room.lots[0]
    );
  }, [room]);

  useEffect(() => {
    if (!activeLot?.ends_at) {
      setSecondsLeft(room?.countdown_seconds ?? 0);
      return;
    }
    const rawEnds = activeLot.ends_at;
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
  }, [activeLot, room]);

  useEffect(() => {
    if (!gateOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setGateOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [gateOpen]);

  const isJoinedActive = participation.status === "active";
  const currentBid = activeLot?.current_bid_minor ?? null;
  const minBid = activeLot?.minimum_bid_minor ?? 0;
  const increment = Math.max(10_000, activeLot?.minimum_increment_minor || 20_000);
  const bidSteps = useMemo(() => {
    if (!activeLot) return [];
    return [
      { label: "Đặt giá tối thiểu", amount: minBid },
      { label: `+1 bước (${formatMoney(increment)})`, amount: minBid + increment },
      { label: `+2 bước (${formatMoney(increment * 2)})`, amount: minBid + increment * 2 },
    ];
  }, [activeLot, minBid, increment]);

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
      setGateOpen(false);
      await Promise.all([refreshWallet(), refreshRoom()]);
      setNotice(
        joined.session_pass_used
          ? "Đã sử dụng 01 Free Session Pass để vào phòng đấu giá."
          : "Đã xác nhận cọc vào phòng đấu giá từ Ví H²H."
      );
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể tham gia phòng đấu giá.");
    } finally {
      setBusy(false);
    }
  };

  const handlePlaceBid = async (amount: number) => {
    if (!token) {
      openAuth("login");
      return;
    }
    if (!activeLot) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await placeAuctionBid(token, activeLot.auction_session_id, {
        amount_minor: amount,
      });
      setNotice(`Đã ghi nhận mức giá ${formatMoney(result.amount_minor)}.`);
      await refreshRoom();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể đặt giá.");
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
    try {
      await topUpWallet(token, 200_000);
      await refreshWallet();
      setNotice("Đã nạp thử nghiệm 200.000₫ vào Ví H²H.");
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
    setError("");
    setNotice("");
    router.replace(`/auctions?room=${encodeURIComponent(roomId)}`, { scroll: false });
  };

  const handleReturnToRing = () => {
    setEnteredRoom(false);
    setError("");
    setNotice("");
    router.replace("/auctions", { scroll: false });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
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
          <div className="mb-7 max-w-3xl">
            <p className="text-sm font-medium text-rust">Đấu giá tuần tự theo lô · Chọn phòng trên vòng xoay 3D</p>
            <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Sảnh phòng đấu giá đồ sưu tầm
            </h1>
            <p className="mt-2 text-base text-muted">
              Kéo xoay vòng 3D để xem trước các phòng đấu giá đang mở, chọn phòng phù hợp rồi bấm vào phòng riêng để mở cổng vé và trả giá trực tiếp.
            </p>
          </div>

          {loading ? (
            <div className="h-[460px] animate-pulse rounded-3xl bg-sand" aria-busy="true" />
          ) : rooms.length > 0 ? (
            <AuctionRingCarousel3D
              rooms={rooms}
              initialRoomId={selectedRoomId}
              passes={passes}
              onEnterRoom={handleEnterRoomFromRing}
            />
          ) : (
            <p className="rounded-2xl border border-ink/12 bg-surface p-8 text-center text-base text-muted">
              Hiện chưa có phòng đấu giá nào đang mở.
            </p>
          )}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <button
                type="button"
                onClick={handleReturnToRing}
                className="h2h-btn mb-3 inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-ink/15 bg-surface px-3.5 text-sm font-medium text-ink hover:bg-sand"
              >
                <ArrowLeft size={16} aria-hidden="true" /> Quay lại vòng xoay chọn phòng
              </button>
              <p className="text-sm font-medium text-rust">Phòng đấu giá riêng · Đấu tuần tự theo lô</p>
              <h1 className="mt-1 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                {room?.title ?? "Phòng đấu giá đồ sưu tầm"}
              </h1>
              <p className="mt-2 text-base text-muted">
                Trả giá minh bạch với bước giá thật từ máy chủ, đồng hồ đồng bộ thời gian thực và hoàn 100% tiền cọc nếu không thắng lô nào.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setGateOpen(true)}
              className="h2h-btn inline-flex min-h-12 items-center gap-2 rounded-lg bg-rust px-5 text-base font-medium text-paper hover:bg-rust-hover"
            >
              <Ticket size={18} aria-hidden="true" />
              {isJoinedActive ? "Đã vào phòng · Xem vé" : "Mở cổng vé vào phòng"}
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-5 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="mt-5 rounded-lg bg-verified-soft px-4 py-3 text-sm font-medium text-verified-ink">
              {notice}
            </p>
          )}

          {loading || !room ? (
            <div className="mt-8 h-96 animate-pulse rounded-3xl bg-sand/70" aria-busy="true" />
          ) : (
            <div className="relative mt-6 overflow-hidden rounded-3xl border border-paper/60 p-4 shadow-[0_24px_60px_-20px_rgba(32,36,52,0.32)] ring-1 ring-ink/10 sm:p-6">
              {/* Dynamic Frosted-Glass Product Backdrop for the Live Auction Room */}
              <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={safeImage(activeLot?.image_url)}
                  alt=""
                  className="h-full w-full scale-115 object-cover blur-[30px] saturate-[1.35] brightness-[0.86] transition-all duration-700"
                  draggable={false}
                />
                <div className="absolute inset-0 bg-[radial-gradient(ellipse_85%_75%_at_30%_25%,rgba(255,255,255,0.58)_0%,rgba(250,249,246,0.72)_58%,rgba(32,36,52,0.28)_100%)] backdrop-blur-2xl" />
              </div>

              {/* Lot sequence bar */}
              <div className="relative z-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {(room.lots ?? []).map((lot) => {
                  const isBidding = lot.status === "bidding";
                  const isSold = lot.status === "sold";
                  return (
                    <div
                      key={lot.room_lot_id}
                      className={`rounded-xl border p-3.5 text-sm backdrop-blur-md ${
                        isBidding
                          ? "border-rust bg-rust/95 text-paper shadow-md"
                          : isSold
                          ? "border-verified/35 bg-verified-soft/90 text-verified-ink"
                          : "border-paper/60 bg-surface/80 text-ink shadow-xs"
                      }`}
                    >
                      <p className="font-mono font-semibold">Lô #{lot.position}</p>
                      <p className="mt-0.5 truncate text-sm opacity-90">{lot.title}</p>
                      <p className="mt-1 font-mono text-[13px] opacity-85">
                        {isBidding
                          ? "Đang nhận trả giá"
                          : isSold
                          ? `Đã chốt · ${formatMoney(lot.current_bid_minor ?? lot.minimum_bid_minor)}`
                          : lot.status === "ended_no_bids"
                          ? "Kết thúc (chưa có bid)"
                          : "Đang chờ lượt"}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Main Auction Console */}
              <div className="relative z-10 mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
                <TiltSurface maxTilt={4} className="rounded-2xl">
                  <article className="h-full overflow-hidden rounded-2xl border border-paper/70 bg-surface/85 shadow-lg backdrop-blur-md">
                <div className="relative">
                  <SmartPhoto
                    src={safeImage(activeLot?.image_url)}
                    alt={activeLot?.title ?? room.title}
                    ratio="aspect-[4/3]"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                  <span className="absolute top-3.5 left-3.5 rounded-full border border-paper/20 bg-ink/88 px-3 py-1 font-mono text-[12px] font-medium text-paper backdrop-blur-xs">
                    BỤC TRƯNG BÀY LÔ #{activeLot?.position ?? 1}
                  </span>
                </div>
                <div className="p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-verified-soft px-3 py-1 text-[13px] font-medium text-verified-ink">
                      <ShieldCheck size={14} aria-hidden="true" /> Đã kiểm định bởi H²H
                    </span>
                    {activeLot && (
                      <span className="rounded-full bg-sand px-3 py-1 font-mono text-[13px] text-ink">
                        {conditionLabel(activeLot.condition_code)}
                      </span>
                    )}
                  </div>

                  <h2 className="mt-3 text-2xl font-semibold text-ink">
                    {activeLot?.title ?? "Chưa có lô đang mở"}
                  </h2>
                  <p className="mt-2 text-base leading-relaxed text-muted">
                    {activeLot?.description || room.description || "Sản phẩm độc bản được kiểm định kỹ trước khi đưa lên sàn."}
                  </p>
                  {activeLot?.seller_name && (
                    <p className="mt-3 text-sm text-muted">
                      Người đăng bán: <strong className="text-ink">{activeLot.seller_name}</strong>
                    </p>
                  )}
                </div>
              </article>
            </TiltSurface>

            {/* Smoked Obsidian Glass Auction Bidding Panel — crisp contrast over frosted product backdrop */}
            <aside className="flex flex-col rounded-2xl border border-paper/18 bg-[#1A1E2D]/92 p-6 text-paper shadow-xl backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-paper/15 pb-5">
                <div>
                  <p className="text-sm text-paper/75">
                    {currentBid !== null ? "Giá dẫn đầu hiện tại" : "Giá khởi điểm"}
                  </p>
                  <p className="mt-1 font-mono text-4xl font-semibold text-paper tabular-nums">
                    {formatMoney(currentBid ?? minBid)}
                  </p>
                  <p className="mt-1.5 text-sm text-paper/80">
                    Bước giá tối thiểu:{" "}
                    <strong className="font-mono text-live tabular-nums">
                      {formatMoney(increment)}
                    </strong>
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-sm text-paper/75">Thời gian còn lại</p>
                  <p
                    className="mt-1 font-mono text-4xl font-semibold text-live tabular-nums"
                    aria-live="off"
                  >
                    {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:
                    {String(secondsLeft % 60).padStart(2, "0")}
                  </p>
                  <p className="mt-1 text-[13px] text-paper/70">
                    Chu kỳ phòng {room.countdown_seconds}s · 3 hồi gõ búa
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <p className="text-sm font-medium text-paper/90">Chọn mức trả giá hợp lệ:</p>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {bidSteps.map((step, idx) => (
                    <button
                      key={step.amount}
                      type="button"
                      disabled={
                        busy ||
                        !isJoinedActive ||
                        activeLot?.status !== "bidding" ||
                        secondsLeft === 0
                      }
                      onClick={() => {
                        void handlePlaceBid(step.amount);
                      }}
                      className={`h2h-btn flex min-h-14 flex-col items-center justify-center rounded-xl px-3 py-2 text-center disabled:cursor-not-allowed disabled:opacity-45 ${
                        idx === 0
                          ? "bg-rust text-paper hover:bg-rust-hover"
                          : "border border-paper/25 bg-paper/10 text-paper hover:bg-paper/20"
                      }`}
                    >
                      <span className="text-[13px] opacity-90">{step.label}</span>
                      <span className="font-mono text-base font-semibold tabular-nums">
                        {formatMoney(step.amount)}
                      </span>
                    </button>
                  ))}
                </div>

                {!isJoinedActive && (
                  <p className="text-sm text-live">
                    Cần mở cổng vé (bằng Free Session Pass hoặc cọc vào phòng) trước khi đặt giá.
                  </p>
                )}
                <p className="text-[13px] text-paper/70">
                  Mọi mức giá đã gửi không thể rút lại. Hệ thống tự động chặn người bán tự đấu giá món hàng của mình.
                </p>
              </div>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-paper/15 bg-paper/5 p-4 text-sm">
                <div>
                  <p className="text-paper/75">Ví H²H của bạn</p>
                  <p className="mt-0.5 font-mono text-base font-semibold tabular-nums">
                    {formatMoney(balance)} · {passes} vé miễn phí
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void handleQuickTopUp();
                  }}
                  className="h2h-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-paper/30 px-3.5 text-sm font-medium text-paper hover:bg-paper/15 disabled:opacity-50"
                >
                  <Wallet size={15} aria-hidden="true" /> + Nạp demo 200k
                </button>
              </div>

              <div className="mt-5 flex-1">
                <h3 className="flex items-center gap-2 text-base font-semibold text-paper">
                  <Gavel size={16} aria-hidden="true" className="text-live" /> Lịch sử gõ búa & trả giá
                </h3>
                {activeLot?.callouts?.length ? (
                  <ul className="mt-2.5 max-h-44 divide-y divide-paper/15 overflow-y-auto font-mono text-sm">
                    {[...activeLot.callouts].reverse().map((c) => (
                      <li key={c.sequence_number} className="flex items-center justify-between gap-2 py-2">
                        <span className="text-paper/75">
                          {new Date(c.occurred_at).toLocaleTimeString("vi-VN", { hour12: false })}
                        </span>
                        <span className="text-paper/90">Lần gọi #{c.callout_count}</span>
                        <strong className="tabular-nums">{formatMoney(c.amount_minor)}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-paper/70">
                    Chưa có lượt trả giá nào cho lô hiện tại.
                  </p>
                )}
              </div>

              {room.status === "completed" && participation.entry_deposit_minor > 0 && participation.status === "active" && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void handleRefundEntry();
                  }}
                  className="h2h-btn mt-4 min-h-11 rounded-lg border border-paper/30 px-4 text-sm font-medium text-paper hover:bg-paper/15"
                >
                  Hoàn cọc phiên về Ví H²H
                </button>
              )}
            </aside>
          </div>
            </div>
          )}
        </>
      )}

      {/* Accessible Room Entry Gate Dialog */}
      {gateOpen && room && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 grid place-items-center bg-ink/55 p-4 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setGateOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="auction-gate-title"
            className="w-full max-w-md rounded-2xl border border-ink/15 bg-paper p-6 text-ink shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-rust">Cổng vé vào phòng</p>
                <h2 id="auction-gate-title" className="mt-1 text-2xl font-semibold">
                  {room.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng hộp thoại cổng vé"
                onClick={() => setGateOpen(false)}
                className="h2h-btn grid size-11 place-items-center rounded-lg border border-ink/15 hover:bg-sand"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-3 rounded-xl bg-sand p-4 text-sm">
              <p className="text-ink">
                {passes > 0 ? (
                  <>
                    Bạn đang có <strong className="font-mono text-verified-ink">{passes} Free Session Pass</strong>. Hệ thống sẽ ưu tiên dùng 01 vé miễn phí (0₫ tiền cọc) để mở khóa phòng.
                  </>
                ) : (
                  <>
                    Phí cọc tham gia phòng:{" "}
                    <strong className="font-mono text-rust tabular-nums">
                      {formatMoney(room.entry_deposit_minor)}
                    </strong>{" "}
                    (hoàn 100% về Ví H²H nếu bạn không thắng lô nào khi kết phiên).
                  </>
                )}
              </p>
              <p className="text-muted">
                Số dư Ví H²H hiện tại:{" "}
                <strong className="font-mono text-ink tabular-nums">{formatMoney(balance)}</strong>
              </p>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={
                  busy ||
                  isJoinedActive ||
                  (passes === 0 && balance < room.entry_deposit_minor)
                }
                onClick={() => {
                  void handleJoinRoom();
                }}
                className="h2h-btn inline-flex min-h-12 flex-1 items-center justify-center rounded-lg bg-rust px-5 text-base font-medium text-paper hover:bg-rust-hover disabled:opacity-50"
              >
                {isJoinedActive
                  ? "Bạn đã ở trong phòng"
                  : busy
                  ? "Đang xác nhận…"
                  : passes > 0
                  ? "Dùng 01 vé miễn phí"
                  : `Đặt cọc ${formatMoney(room.entry_deposit_minor)}`}
              </button>
              {passes === 0 && balance < room.entry_deposit_minor && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    void handleQuickTopUp();
                  }}
                  className="h2h-btn min-h-12 rounded-lg border border-ink/25 bg-surface px-4 text-sm font-medium text-ink hover:bg-sand"
                >
                  Nạp demo 200k
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AuctionsPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12 text-base text-muted">Đang tải phòng đấu giá…</div>}>
      <AuctionsContent />
    </Suspense>
  );
}
