"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";
import {
  adjustShopInventory,
  createShopShipment,
  listModerationListings,
  listShopInventory,
  listShopOrders,
  reviewModerationListing,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatMoney } from "@/lib/format";
import type {
  ModerationDecision,
  ModerationListingItem,
  ShopInventoryItem,
  ShopOrderItem,
} from "@/lib/types";

const ORDER_STATUS_LABELS: Record<string, string> = {
  awaiting_payment: "Chờ thanh toán",
  paid: "Đã thanh toán",
  confirmed: "Đã xác nhận",
  processing: "Đang xử lý",
  ready_to_ship: "Sẵn sàng giao",
  shipped: "Đang giao",
  delivered: "Đã giao",
  completed: "Hoàn tất",
  cancelled: "Đã hủy",
};

const PAYMENT_STATUS_LABELS: Record<string, string> = {
  paid: "Đã trả",
  unpaid: "Chưa trả",
  pending: "Đang chờ",
  due_on_delivery: "COD khi nhận",
  refunded: "Đã hoàn",
};

const CONDITION_LABELS: Record<string, string> = {
  new: "Mới",
  like_new: "Như mới",
  used_good: "Đã dùng – tốt",
  used_fair: "Đã dùng – khá",
  used_poor: "Đã dùng – kém",
};

export default function AdminPage() {
  const { token, user, ready, openAuth, logout } = useAuth();
  const roles = user?.roles ?? [];
  const canShop = roles.includes("ADMIN") || roles.includes("SHOP_OPERATOR");
  const canModerate = roles.includes("ADMIN") || roles.includes("MODERATOR");
  const canAny = canShop || canModerate;

  const [tab, setTab] = useState<"orders" | "listings" | "inventory">("orders");
  const [orders, setOrders] = useState<ShopOrderItem[]>([]);
  const [inventory, setInventory] = useState<ShopInventoryItem[]>([]);
  const [listings, setListings] = useState<ModerationListingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [orderId, setOrderId] = useState("");
  const [carrier, setCarrier] = useState("GHN");
  const [tracking, setTracking] = useState("");
  const [skuId, setSkuId] = useState("");
  const [delta, setDelta] = useState("");
  const [reason, setReason] = useState("Kiểm kê kho định kỳ");
  const [reviewReason, setReviewReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token || !canAny) return;
    setLoading(true);
    setError("");
    try {
      if (canShop) {
        const [orderData, inventoryData] = await Promise.all([
          listShopOrders(token),
          listShopInventory(token),
        ]);
        setOrders(orderData.items);
        setInventory(inventoryData.items);
      }
      if (canModerate) {
        const listingData = await listModerationListings(token);
        setListings(listingData.items);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tải được dữ liệu quản trị.");
    } finally {
      setLoading(false);
    }
  }, [token, canAny, canShop, canModerate]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!ready || !user) return;
    setTab(canShop ? "orders" : "listings");
  }, [ready, user, canShop]);

  const shipOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || !orderId || !tracking.trim()) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await createShopShipment(token, orderId, {
        carrier_code: carrier,
        tracking_number: tracking.trim(),
      });
      setNotice(`Đã tạo vận đơn ${result.tracking_number} (${result.status}).`);
      setTracking("");
      setOrderId("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không tạo được vận đơn.");
    } finally {
      setBusy(false);
    }
  };

  const adjustStock = async (event: React.FormEvent) => {
    event.preventDefault();
    const quantity = Number(delta);
    if (!token || !skuId || !Number.isFinite(quantity) || quantity === 0) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await adjustShopInventory(token, skuId, {
        quantity_delta: quantity,
        reason: reason.trim() || "Điều chỉnh tồn kho",
      });
      setNotice(
        `Đã cập nhật tồn kho: trên kho ${result.on_hand_qty}, khả dụng ${result.available_qty}.`
      );
      setDelta("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không cập nhật được tồn kho.");
    } finally {
      setBusy(false);
    }
  };

  const reviewListing = async (listingId: string, decision: ModerationDecision) => {
    if (!token) return;
    const defaults: Record<ModerationDecision, string> = {
      approved: "Đạt chuẩn kiểm định và hình ảnh",
      changes_requested: "Cần bổ sung ảnh cận cảnh khuyết điểm",
      rejected: "Không đáp ứng chính sách đăng bán",
    };
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await reviewModerationListing(token, listingId, {
        decision,
        reason: reviewReason.trim().length >= 3 ? reviewReason.trim() : defaults[decision],
      });
      setNotice("Đã cập nhật quyết định kiểm duyệt kèm nhật ký kiểm toán.");
      setReviewReason("");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Không duyệt được tin đăng.");
    } finally {
      setBusy(false);
    }
  };

  if (!ready) {
    return <main className="mx-auto max-w-5xl px-5 py-16 text-base text-muted">Đang kiểm tra đăng nhập…</main>;
  }

  if (!token || !user) {
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <p className="text-sm font-medium text-rust">Hype2Hand · Cổng quản trị</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Đăng nhập quản trị viên</h1>
        <p className="mt-2 text-base text-muted">
          Đăng nhập bằng tài khoản ADMIN, SHOP_OPERATOR hoặc MODERATOR để vận hành đơn hàng, kho và duyệt tin đăng.
        </p>
        <button
          type="button"
          onClick={() => openAuth("login")}
          className="h2h-btn mt-6 inline-flex min-h-12 items-center justify-center rounded-lg bg-rust px-6 text-base font-medium text-paper hover:bg-rust-hover"
        >
          Đăng nhập
        </button>
        <p className="mt-6 text-sm text-muted">
          <Link href="/" className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-rust">
            <ArrowLeft size={15} aria-hidden="true" /> Quay về cửa hàng
          </Link>
        </p>
      </main>
    );
  }

  if (!canAny) {
    return (
      <main className="mx-auto max-w-md px-5 py-16">
        <p className="text-sm font-medium text-rust">Hype2Hand · Cổng quản trị</p>
        <h1 className="mt-2 text-3xl font-semibold text-ink">Không đủ quyền truy cập</h1>
        <p className="mt-2 text-base text-muted">
          Tài khoản {user.display_name} chưa được cấp vai trò ADMIN, SHOP_OPERATOR hoặc MODERATOR.
        </p>
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            className="h2h-btn min-h-11 rounded-lg border border-ink/20 bg-surface px-4 text-sm font-medium"
          >
            Đăng xuất
          </button>
          <Link
            href="/"
            className="h2h-btn inline-flex min-h-11 items-center rounded-lg bg-rust px-4 text-sm font-medium text-paper"
          >
            Về cửa hàng
          </Link>
        </div>
      </main>
    );
  }

  const tabs: Array<["orders" | "listings" | "inventory", string]> = [];
  if (canShop) tabs.push(["orders", "Đơn hàng"]);
  if (canModerate) tabs.push(["listings", "Duyệt tin đăng"]);
  if (canShop) tabs.push(["inventory", "Tồn kho"]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-ink/12 pb-6">
        <div>
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-rust">
            <ShieldCheck size={16} aria-hidden="true" /> Hype2Hand · Điều hành nội bộ
          </p>
          <h1 className="mt-1 text-3xl font-semibold text-ink">Bảng điều khiển vận hành</h1>
          <p className="mt-1 text-sm text-muted">
            {user.display_name} · Quyền: <strong className="font-mono text-ink">{roles.join(", ")}</strong>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              void load();
            }}
            disabled={loading}
            className="h2h-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-ink/20 bg-surface px-4 text-sm font-medium disabled:opacity-50"
          >
            <RefreshCw size={15} aria-hidden="true" /> {loading ? "Đang tải…" : "Làm mới"}
          </button>
          <button
            type="button"
            onClick={() => {
              void logout();
            }}
            className="h2h-btn min-h-11 rounded-lg border border-ink/20 bg-surface px-4 text-sm font-medium"
          >
            Đăng xuất
          </button>
          <Link
            href="/"
            className="h2h-btn inline-flex min-h-11 items-center rounded-lg bg-rust px-4 text-sm font-medium text-paper hover:bg-rust-hover"
          >
            Về cửa hàng
          </Link>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {canShop && (
          <div className="rounded-xl border border-ink/12 bg-surface p-4">
            <p className="text-sm text-muted">Đơn hàng Blindbox</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-ink tabular-nums">{orders.length}</p>
          </div>
        )}
        {canModerate && (
          <div className="rounded-xl border border-ink/12 bg-surface p-4">
            <p className="text-sm text-muted">Tin đăng chờ duyệt</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-rust tabular-nums">{listings.length}</p>
          </div>
        )}
        {canShop && (
          <div className="rounded-xl border border-ink/12 bg-surface p-4">
            <p className="text-sm text-muted">SKU đang quản lý</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-ink tabular-nums">{inventory.length}</p>
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Phân khu quản trị">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`min-h-11 rounded-lg px-4 text-sm font-medium transition-colors ${
              tab === key
                ? "bg-ink text-paper"
                : "border border-ink/15 bg-surface text-ink hover:bg-sand"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-4 rounded-xl border border-danger/25 bg-danger-soft p-3.5 text-sm font-medium text-danger">
          {error}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-xl bg-verified-soft p-3.5 text-sm font-medium text-verified-ink">
          {notice}
        </p>
      )}

      {tab === "orders" && canShop && (
        <section className="mt-6 space-y-4">
          <form onSubmit={shipOrder} className="flex flex-wrap items-end gap-3 rounded-xl border border-ink/12 bg-surface p-4">
            <label className="text-sm font-medium text-ink">
              Đơn hàng sẵn sàng
              <select
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className="mt-1 block min-h-11 rounded-lg border border-ink/20 bg-paper px-3 font-normal"
              >
                <option value="">Chọn đơn sẵn sàng giao (Đã trả / COD)</option>
                {orders
                  .filter((order) => ["paid", "processing", "confirmed"].includes(order.status))
                  .map((order) => (
                    <option key={order.id} value={order.id}>
                      {order.order_number} · {formatMoney(order.total_minor)} ({ORDER_STATUS_LABELS[order.status] ?? order.status})
                    </option>
                  ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Đơn vị vận chuyển
              <input
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                className="mt-1 block min-h-11 w-32 rounded-lg border border-ink/20 bg-paper px-3 font-normal"
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Mã vận đơn
              <input
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="GHN-2026-001"
                className="mt-1 block min-h-11 w-48 rounded-lg border border-ink/20 bg-paper px-3 font-normal"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !orderId || !tracking.trim()}
              className="h2h-btn min-h-11 rounded-lg bg-rust px-5 text-sm font-medium text-paper hover:bg-rust-hover disabled:opacity-45"
            >
              Tạo vận đơn
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-ink/12 bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-sand text-ink">
                <tr>
                  <th className="p-3.5 font-semibold">Mã đơn</th>
                  <th className="p-3.5 font-semibold">Trạng thái</th>
                  <th className="p-3.5 font-semibold">Thanh toán</th>
                  <th className="p-3.5 text-right font-semibold">Tổng tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="p-3.5 font-mono font-medium">{order.order_number}</td>
                    <td className="p-3.5">{ORDER_STATUS_LABELS[order.status] ?? order.status}</td>
                    <td className="p-3.5">
                      {PAYMENT_STATUS_LABELS[order.payment_status] ?? order.payment_status}
                    </td>
                    <td className="p-3.5 text-right font-mono font-medium tabular-nums">
                      {formatMoney(order.total_minor)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {orders.length === 0 && <p className="p-5 text-sm text-muted">Chưa có đơn hàng nào.</p>}
          </div>
        </section>
      )}

      {tab === "listings" && canModerate && (
        <section className="mt-6 space-y-4">
          <div className="rounded-xl border border-ink/12 bg-surface p-4">
            <label htmlFor="mod-reason" className="block text-sm font-medium text-ink">
              Ghi chú kiểm duyệt (tùy chọn — lưu vào AuditEvent)
            </label>
            <input
              id="mod-reason"
              value={reviewReason}
              onChange={(e) => setReviewReason(e.target.value)}
              placeholder="Ví dụ: Đã kiểm tra ảnh đường may và nhãn size"
              className="mt-1.5 block min-h-11 w-full max-w-xl rounded-lg border border-ink/20 bg-paper px-3.5 text-sm"
            />
          </div>

          {listings.length === 0 && (
            <p className="rounded-xl border border-ink/12 bg-surface p-6 text-base text-muted">
              Hiện không có tin đăng nào đang chờ kiểm duyệt.
            </p>
          )}

          {listings.map((listing) => (
            <article key={listing.id} className="rounded-xl border border-ink/12 bg-surface p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <h2 className="text-lg font-semibold text-ink">{listing.title}</h2>
                  <p className="mt-1 text-sm text-muted">
                    Tình trạng: {CONDITION_LABELS[listing.condition_code] ?? listing.condition_code}
                  </p>
                  <p className="mt-2 text-base text-ink">{listing.description}</p>
                  {listing.defects_disclosure && (
                    <p className="mt-1.5 text-sm text-muted">
                      Khuyết điểm khai báo: {listing.defects_disclosure}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void reviewListing(listing.id, "approved");
                    }}
                    className="h2h-btn min-h-11 rounded-lg bg-verified px-4 text-sm font-medium text-paper disabled:opacity-50"
                  >
                    Duyệt đăng
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void reviewListing(listing.id, "changes_requested");
                    }}
                    className="h2h-btn min-h-11 rounded-lg border border-ink/20 bg-paper px-4 text-sm font-medium text-ink disabled:opacity-50"
                  >
                    Yêu cầu sửa
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      void reviewListing(listing.id, "rejected");
                    }}
                    className="h2h-btn min-h-11 rounded-lg border border-danger px-4 text-sm font-medium text-danger disabled:opacity-50"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "inventory" && canShop && (
        <section className="mt-6 space-y-4">
          <form onSubmit={adjustStock} className="flex flex-wrap items-end gap-3 rounded-xl border border-ink/12 bg-surface p-4">
            <label className="text-sm font-medium text-ink">
              SKU
              <select
                value={skuId}
                onChange={(e) => setSkuId(e.target.value)}
                className="mt-1 block min-h-11 rounded-lg border border-ink/20 bg-paper px-3 font-normal"
              >
                <option value="">Chọn mã SKU</option>
                {inventory.map((sku) => (
                  <option key={sku.sku_id} value={sku.sku_id}>
                    {sku.sku_code} · khả dụng {sku.available_qty}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm font-medium text-ink">
              Chênh lệch (+/-)
              <input
                value={delta}
                onChange={(e) => setDelta(e.target.value)}
                inputMode="numeric"
                placeholder="+5 hoặc -2"
                className="mt-1 block min-h-11 w-32 rounded-lg border border-ink/20 bg-paper px-3 font-normal"
              />
            </label>
            <label className="text-sm font-medium text-ink">
              Lý do kiểm toán
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="mt-1 block min-h-11 w-56 rounded-lg border border-ink/20 bg-paper px-3 font-normal"
              />
            </label>
            <button
              type="submit"
              disabled={busy || !skuId || !delta || !reason.trim()}
              className="h2h-btn min-h-11 rounded-lg bg-rust px-5 text-sm font-medium text-paper hover:bg-rust-hover disabled:opacity-45"
            >
              Cập nhật kho
            </button>
          </form>

          <div className="overflow-x-auto rounded-xl border border-ink/12 bg-surface">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-sand text-ink">
                <tr>
                  <th className="p-3.5 font-semibold">Mã SKU</th>
                  <th className="p-3.5 font-semibold">Trạng thái</th>
                  <th className="p-3.5 text-right font-semibold">Trên kho</th>
                  <th className="p-3.5 text-right font-semibold">Đang giữ</th>
                  <th className="p-3.5 text-right font-semibold">Khả dụng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {inventory.map((sku) => (
                  <tr key={sku.sku_id}>
                    <td className="p-3.5 font-mono font-medium">{sku.sku_code}</td>
                    <td className="p-3.5">{sku.status}</td>
                    <td className="p-3.5 text-right font-mono tabular-nums">{sku.on_hand_qty}</td>
                    <td className="p-3.5 text-right font-mono tabular-nums">{sku.reserved_qty}</td>
                    <td className="p-3.5 text-right font-mono font-semibold text-verified-ink tabular-nums">
                      {sku.available_qty}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
