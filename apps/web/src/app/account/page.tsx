"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, ShieldCheck, Ticket, Wallet } from "lucide-react";
import {
  getWallet,
  listBuyerOrders,
  listWalletTransactions,
  onboardSeller,
  topUpWallet,
  withdrawWallet,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import type { BuyerOrderItem, WalletSummary, WalletTransactionItem } from "@/lib/types";
import { Breadcrumbs } from "@/components/BrandMark";

export default function AccountPage() {
  const { token, user, ready, openAuth, logout } = useAuth();
  const [wallet, setWallet] = useState<WalletSummary | null>(null);
  const [orders, setOrders] = useState<BuyerOrderItem[]>([]);
  const [transactions, setTransactions] = useState<WalletTransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [sellerSent, setSellerSent] = useState(false);

  const isStaff = Boolean(
    user?.roles.some((r) => ["ADMIN", "SHOP_OPERATOR", "MODERATOR"].includes(r))
  );

  const loadAll = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError("");
    try {
      const [w, ord, tx] = await Promise.all([
        getWallet(token),
        listBuyerOrders(token),
        listWalletTransactions(token),
      ]);
      setWallet(w);
      setOrders(ord.items);
      setTransactions(tx.items);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể tải dữ liệu tài khoản.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleTopUp = async (amount: number) => {
    if (!token) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await topUpWallet(token, amount);
      await loadAll();
      setNotice(`Đã nạp thử nghiệm ${formatMoney(amount)} vào Ví H²H.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể nạp ví.");
    } finally {
      setBusy(false);
    }
  };

  const handleWithdraw = async () => {
    if (!token || !wallet || wallet.balance_minor <= 0) return;
    const withdrawAmount = Math.min(wallet.balance_minor, 100_000);
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await withdrawWallet(token, withdrawAmount);
      await loadAll();
      setNotice(`Đã tạo lệnh rút ${formatMoney(withdrawAmount)} (phí 0₫).`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Không thể rút tiền.");
    } finally {
      setBusy(false);
    }
  };

  const handleSellerOnboarding = async () => {
    if (!token) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await onboardSeller(token, { seller_name: user?.display_name ?? "H2H Seller" });
      setSellerSent(true);
      setNotice("Đã gửi hồ sơ đăng bán C2C. Kiểm duyệt viên sẽ xác nhận trong 24 giờ.");
    } catch (reason) {
      const status = (reason as { status?: number }).status;
      if (status === 409) {
        setSellerSent(true);
        setNotice("Hồ sơ người bán của bạn đã tồn tại trên hệ thống.");
      } else {
        setError(reason instanceof Error ? reason.message : "Không thể gửi hồ sơ người bán.");
      }
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return <div className="mx-auto max-w-7xl px-4 py-12 text-base text-muted">Đang kiểm tra phiên đăng nhập…</div>;
  }

  if (!token || !user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <Wallet className="mx-auto size-10 text-rust" aria-hidden="true" />
        <h1 className="mt-4 text-3xl font-semibold text-ink">Ví H²H & Lịch sử đơn hàng</h1>
        <p className="mt-2 text-base text-muted">
          Đăng nhập để quản lý số dư ví, vé đấu giá miễn phí, lịch sử mua sắm và hồ sơ đăng bán C2C.
        </p>
        <button
          type="button"
          onClick={() => openAuth("login")}
          className="h2h-btn mt-6 inline-flex min-h-12 items-center justify-center rounded-lg bg-rust px-6 text-base font-medium text-paper hover:bg-rust-hover"
        >
          Đăng nhập tài khoản
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Tài khoản & Ví H²H" }]} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-rust">Tài khoản thành viên</p>
          <h1 className="mt-1 text-3xl font-semibold text-ink">{user.display_name}</h1>
          <p className="mt-1 text-sm text-muted">
            {user.email || "Thành viên Hype2Hand"} · Vai trò: {user.roles.join(", ") || "BUYER"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isStaff && (
            <Link
              href="/admin"
              className="h2h-btn inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-paper"
            >
              <ShieldCheck size={16} aria-hidden="true" /> Bảng quản trị
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            className="h2h-btn min-h-11 rounded-lg border border-ink/20 bg-surface px-4 text-sm font-medium text-ink hover:bg-sand"
          >
            Đăng xuất
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-5 rounded-lg border border-danger/25 bg-danger-soft px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-5 rounded-lg bg-verified-soft px-4 py-3 text-sm font-medium text-verified-ink">
          {notice}
        </p>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl bg-ink p-6 text-paper">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm text-live">
              <Wallet size={17} aria-hidden="true" /> Ví Hype2Hand
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-paper/10 px-3 py-1 font-mono text-sm">
              <Ticket size={14} aria-hidden="true" className="text-live" />
              {wallet?.session_passes ?? 0} vé miễn phí
            </span>
          </div>
          <p className="mt-4 font-mono text-4xl font-semibold tabular-nums">
            {formatMoney(wallet?.balance_minor ?? 0)}
          </p>
          <p className="mt-1 text-sm text-paper/75">
            Đang giữ Escrow: <span className="font-mono">{formatMoney(wallet?.escrow_minor ?? 0)}</span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                void handleTopUp(200_000);
              }}
              className="h2h-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-rust px-4 text-sm font-medium text-paper hover:bg-rust-hover disabled:opacity-50"
            >
              <ArrowDownLeft size={16} aria-hidden="true" /> Nạp demo 200.000₫
            </button>
            <button
              type="button"
              disabled={busy || !wallet || wallet.balance_minor <= 0}
              onClick={() => {
                void handleWithdraw();
              }}
              className="h2h-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-paper/30 px-4 text-sm font-medium text-paper hover:bg-paper/10 disabled:opacity-45"
            >
              <ArrowUpRight size={16} aria-hidden="true" /> Rút 100.000₫ (0₫ phí)
            </button>
          </div>
        </section>

        <section className="flex flex-col justify-between rounded-2xl border border-ink/12 bg-surface p-6">
          <div>
            <p className="text-sm font-medium text-verified-ink">Kênh người bán C2C</p>
            <h2 className="mt-1 text-2xl font-semibold text-ink">Đăng ký bán lại món đồ cũ</h2>
            <p className="mt-2 text-base leading-relaxed text-muted">
              Đưa sản phẩm Blindbox chưa hợp gu hoặc đồ sưu tầm của bạn lên sàn kiểm định Hype2Hand với phí sàn 12% GMV (bao gồm kiểm định & Escrow 48h).
            </p>
          </div>
          <div className="mt-5">
            <button
              type="button"
              disabled={busy || sellerSent}
              onClick={() => {
                void handleSellerOnboarding();
              }}
              className="h2h-btn inline-flex min-h-11 items-center gap-2 rounded-lg bg-ink px-5 text-sm font-medium text-paper hover:bg-ink/90 disabled:opacity-55"
            >
              <Plus size={16} aria-hidden="true" />
              {sellerSent ? "Hồ sơ người bán đã gửi" : "Gửi hồ sơ đăng bán C2C"}
            </button>
          </div>
        </section>
      </div>

      {/* Real Buyer Order History + Real Wallet Ledger */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-ink/12 bg-surface p-6">
          <h2 className="text-xl font-semibold text-ink">Đơn hàng Blindbox của bạn ({orders.length})</h2>
          {loading ? (
            <p className="mt-4 text-sm text-muted">Đang tải đơn hàng…</p>
          ) : orders.length === 0 ? (
            <p className="mt-4 text-base text-muted">Bạn chưa có đơn hàng nào.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10">
              {orders.map((ord) => (
                <li key={ord.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <p className="font-mono font-semibold text-ink">{ord.order_number}</p>
                    <p className="text-muted">
                      Trạng thái: {ord.status} · Thanh toán: {ord.payment_status}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-rust tabular-nums">
                    {formatMoney(ord.total_minor)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-ink/12 bg-surface p-6">
          <h2 className="text-xl font-semibold text-ink">Sao kê Ví H²H ({transactions.length})</h2>
          {loading ? (
            <p className="mt-4 text-sm text-muted">Đang tải lịch sử giao dịch…</p>
          ) : transactions.length === 0 ? (
            <p className="mt-4 text-base text-muted">Chưa có giao dịch ví nào.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10">
              {transactions.slice(0, 15).map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink">{tx.description}</p>
                    <time className="font-mono text-[13px] text-muted" dateTime={tx.created_at}>
                      {new Date(tx.created_at).toLocaleString("vi-VN")}
                    </time>
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <p className={tx.amount_minor >= 0 ? "font-semibold text-verified-ink" : "font-semibold text-rust"}>
                      {tx.amount_minor >= 0 ? "+" : ""}
                      {formatMoney(tx.amount_minor)}
                    </p>
                    <p className="text-[13px] text-muted">Sau GD: {formatMoney(tx.balance_after_minor)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
