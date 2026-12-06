"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle2, ShieldCheck, ShoppingBag } from "lucide-react";
import {
  addBlindboxCartItem,
  addShoppingCartItem,
  checkoutBlindbox,
  checkoutShopping,
  confirmBlindboxCodOrder,
  confirmShoppingOrder,
  createBlindboxCart,
  getWallet,
  payBlindboxWithWallet,
  payShoppingWithWallet,
  simulateBlindboxPayment,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { formatMoney } from "@/lib/format";
import { Breadcrumbs, SmartPhoto } from "@/components/BrandMark";

type PaymentChoice = "wallet" | "cod" | "bank_transfer";

interface CreatedReceipt {
  orderNumber: string;
  kindLabel: string;
  totalMinor: number;
  paymentStatus: string;
}

export default function CheckoutPage() {
  const { token, user, openAuth } = useAuth();
  const { items, subtotal, shippingMinor, grandTotal, clearKind } = useCart();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentChoice>("wallet");
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipts, setReceipts] = useState<CreatedReceipt[]>([]);
  const errorSummaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user?.display_name && !fullName) {
      setFullName(user.display_name);
    }
  }, [user, fullName]);

  useEffect(() => {
    if (!token) {
      setWalletBalance(null);
      return;
    }
    getWallet(token)
      .then((w) => setWalletBalance(w.balance_minor))
      .catch(() => undefined);
  }, [token]);

  const validateField = (field: "fullName" | "phone" | "address", value: string): string => {
    const trimmed = value.trim();
    if (field === "fullName" && trimmed.length < 2) {
      return "Nhập họ và tên người nhận (tối thiểu 2 ký tự).";
    }
    if (field === "phone" && !/^[0-9+\s.-]{8,15}$/.test(trimmed)) {
      return "Nhập số điện thoại hợp lệ từ 8 đến 15 chữ số.";
    }
    if (field === "address" && trimmed.length < 8) {
      return "Nhập địa chỉ nhận hàng rõ ràng (đường, phường/quận, thành phố).";
    }
    return "";
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError("");

    const nextErrors: Record<string, string> = {};
    const nameErr = validateField("fullName", fullName);
    const phoneErr = validateField("phone", phone);
    const addrErr = validateField("address", address);
    if (nameErr) nextErrors.fullName = nameErr;
    if (phoneErr) nextErrors.phone = phoneErr;
    if (addrErr) nextErrors.address = addrErr;

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    if (!token) {
      openAuth("login");
      setServerError("Vui lòng đăng nhập để hoàn tất đơn hàng.");
      return;
    }

    if (paymentMethod === "wallet" && walletBalance !== null && walletBalance < grandTotal) {
      setServerError(
        `Số dư Ví H²H (${formatMoney(walletBalance)}) chưa đủ cho tổng đơn ${formatMoney(grandTotal)}. Hãy nạp thêm ở trang Tài khoản hoặc chọn COD / VietQR.`
      );
      return;
    }

    const blindboxItems = items.filter((item) => item.kind === "blindbox");
    const usedItems = items.filter((item) => item.kind === "used");
    const shippingPayload = {
      full_name: fullName.trim(),
      phone: phone.trim(),
      address: address.trim(),
    };

    setBusy(true);
    try {
      const created: CreatedReceipt[] = [];

      if (blindboxItems.length > 0) {
        const cartSession = await createBlindboxCart();
        for (const row of blindboxItems) {
          await addBlindboxCartItem(cartSession.cart_id, cartSession.guest_token, {
            sku_id: row.id,
            quantity: row.quantity,
          });
        }
        const order = await checkoutBlindbox(token, {
          cart_id: cartSession.cart_id,
          guest_token: cartSession.guest_token,
          shipping_address: shippingPayload,
          payment_method: paymentMethod,
        });
        if (paymentMethod === "wallet") {
          await payBlindboxWithWallet(token, order.order_id);
        } else if (paymentMethod === "cod") {
          await confirmBlindboxCodOrder(token, order.order_id);
        } else {
          await simulateBlindboxPayment(token, order.payment_attempt_id, { result: "success" });
        }
        created.push({
          orderNumber: order.order_number,
          kindLabel: "Đơn Blindbox B2C",
          totalMinor: order.total_minor,
          paymentStatus: paymentMethod === "cod" ? "Thanh toán khi nhận hàng" : "Đã thanh toán",
        });
        clearKind("blindbox");
      }

      if (usedItems.length > 0) {
        const cartSession = await createBlindboxCart();
        for (const row of usedItems) {
          await addShoppingCartItem({
            cart_id: cartSession.cart_id,
            guest_token: cartSession.guest_token,
            product_id: row.id,
            quantity: row.quantity,
          });
        }
        const order = await checkoutShopping(token, {
          cart_id: cartSession.cart_id,
          guest_token: cartSession.guest_token,
          shipping_address: shippingPayload,
          payment_method: paymentMethod,
        });
        if (paymentMethod === "wallet") {
          await payShoppingWithWallet(token, order.order_id);
        } else {
          await confirmShoppingOrder(token, order.order_id);
        }
        created.push({
          orderNumber: order.order_number,
          kindLabel: "Đơn Sàn đồ cũ",
          totalMinor: order.total_minor,
          paymentStatus: paymentMethod === "cod" ? "Thanh toán khi nhận hàng" : "Đã thanh toán",
        });
        clearKind("used");
      }

      setReceipts(created);
    } catch (reason) {
      setServerError(
        reason instanceof Error ? reason.message : "Không thể xử lý đơn hàng. Vui lòng thử lại."
      );
    } finally {
      setBusy(false);
    }
  };

  if (receipts.length > 0) {
    return (
      <div className="mx-auto max-w-3xl px-3 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="rounded-2xl border border-verified/30 bg-surface p-5 sm:p-8">
          <CheckCircle2 size={32} aria-hidden="true" className="text-verified sm:size-9" />
          <h1 className="mt-3 text-2xl font-semibold text-ink sm:mt-4 sm:text-3xl">Đơn hàng đã được ghi nhận</h1>
          <p className="mt-2 text-sm text-muted sm:text-base">
            Cảm ơn bạn đã mua sắm tại Hype2Hand. Mọi đơn Blindbox đã tự động kích hoạt Free Session Pass trong Ví H²H của bạn.
          </p>

          <ul className="mt-5 space-y-3 sm:mt-6">
            {receipts.map((rc) => (
              <li
                key={rc.orderNumber}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-sand p-3.5 sm:gap-3 sm:p-4"
              >
                <div className="min-w-0">
                  <p className="text-xs text-muted sm:text-sm">{rc.kindLabel}</p>
                  <p className="break-all font-mono text-sm font-semibold text-ink sm:text-base">{rc.orderNumber}</p>
                  <p className="text-xs text-verified-ink sm:text-sm">{rc.paymentStatus}</p>
                </div>
                <p className="shrink-0 font-mono text-base font-semibold text-rust tabular-nums sm:text-lg">
                  {formatMoney(rc.totalMinor)}
                </p>
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-2.5 sm:mt-7 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              href="/account"
              className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-rust px-5 text-sm font-medium text-paper hover:bg-rust-hover sm:min-h-12 sm:w-auto sm:px-6 sm:text-base"
            >
              Xem lịch sử đơn hàng <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href="/auctions"
              className="h2h-btn inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-ink/20 bg-paper px-5 text-sm font-medium text-ink hover:bg-sand sm:min-h-12 sm:w-auto sm:text-base"
            >
              Vào phòng đấu giá
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-3 py-6 sm:px-6 sm:py-10 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "Thanh toán an toàn" }]} />

      <header className="max-w-2xl">
        <p className="text-xs font-medium text-rust sm:text-sm">Thanh toán & Bảo vệ Escrow 48h</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
          Hoàn tất đơn hàng của bạn
        </h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          Phí vận chuyển chuẩn 30.000₫ và tự động miễn phí cho đơn trên 500.000₫, khớp 100% với hóa đơn hệ thống.
        </p>
      </header>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-ink/12 bg-surface p-6 text-center sm:mt-8 sm:p-10">
          <ShoppingBag className="mx-auto size-9 text-muted sm:size-10" aria-hidden="true" />
          <p className="mt-4 text-base font-semibold text-ink sm:text-lg">Chưa có sản phẩm nào trong giỏ hàng</p>
          <p className="mt-1 text-sm text-muted sm:text-base">
            Thêm một hộp Blindbox hoặc món đồ cũ để tiến hành thanh toán.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
            <Link
              href="/blindbox"
              className="h2h-btn inline-flex min-h-11 items-center justify-center rounded-lg bg-rust px-5 text-sm font-medium text-paper sm:text-base"
            >
              Chọn Blindbox
            </Link>
            <Link
              href="/marketplace"
              className="h2h-btn inline-flex min-h-11 items-center justify-center rounded-lg border border-ink/20 px-5 text-sm font-medium text-ink sm:text-base"
            >
              Xem sàn đồ cũ
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="min-w-0 space-y-5 rounded-2xl border border-ink/12 bg-surface p-4 sm:space-y-6 sm:p-8">
            {/* Focusable Error Summary (WCAG 2.2 AA + UI/UX Pro Max) */}
            {Object.keys(errors).length > 0 && (
              <div
                ref={errorSummaryRef}
                role="alert"
                tabIndex={-1}
                aria-labelledby="checkout-error-summary"
                className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm text-danger"
              >
                <h2 id="checkout-error-summary" className="font-semibold">
                  Vui lòng kiểm tra lại thông tin giao hàng:
                </h2>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {errors.fullName && (
                    <li>
                      <a href="#checkout-name" className="underline">
                        {errors.fullName}
                      </a>
                    </li>
                  )}
                  {errors.phone && (
                    <li>
                      <a href="#checkout-phone" className="underline">
                        {errors.phone}
                      </a>
                    </li>
                  )}
                  {errors.address && (
                    <li>
                      <a href="#checkout-address" className="underline">
                        {errors.address}
                      </a>
                    </li>
                  )}
                </ul>
              </div>
            )}

            {serverError && (
              <div role="alert" className="rounded-xl border border-danger/30 bg-danger-soft p-4 text-sm font-medium text-danger">
                {serverError}
              </div>
            )}

            <section className="space-y-4">
              <h2 className="text-xl font-semibold text-ink">1. Thông tin giao hàng</h2>

              <div>
                <label htmlFor="checkout-name" className="block text-sm font-medium text-ink">
                  Họ và tên <span className="text-rust">*</span>
                </label>
                <input
                  id="checkout-name"
                  name="name"
                  autoComplete="name"
                  value={fullName}
                  aria-invalid={Boolean(errors.fullName)}
                  aria-describedby={errors.fullName ? "checkout-name-err" : undefined}
                  onBlur={() => {
                    const msg = validateField("fullName", fullName);
                    setErrors((prev) => ({ ...prev, fullName: msg }));
                  }}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    if (errors.fullName && !validateField("fullName", e.target.value)) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.fullName;
                        return next;
                      });
                    }
                  }}
                  className="mt-1.5 block min-h-12 w-full rounded-lg border border-ink/25 bg-paper px-4 text-base text-ink"
                  placeholder="Nguyễn Minh Anh"
                />
                {errors.fullName && (
                  <p id="checkout-name-err" className="mt-1 text-sm text-danger">
                    {errors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-phone" className="block text-sm font-medium text-ink">
                  Số điện thoại <span className="text-rust">*</span>
                </label>
                <input
                  id="checkout-phone"
                  name="tel"
                  type="tel"
                  autoComplete="tel"
                  value={phone}
                  aria-invalid={Boolean(errors.phone)}
                  aria-describedby={errors.phone ? "checkout-phone-err" : undefined}
                  onBlur={() => {
                    const msg = validateField("phone", phone);
                    setErrors((prev) => ({ ...prev, phone: msg }));
                  }}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (errors.phone && !validateField("phone", e.target.value)) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.phone;
                        return next;
                      });
                    }
                  }}
                  className="mt-1.5 block min-h-12 w-full rounded-lg border border-ink/25 bg-paper px-4 text-base text-ink"
                  placeholder="0912 345 678"
                />
                {errors.phone && (
                  <p id="checkout-phone-err" className="mt-1 text-sm text-danger">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="checkout-address" className="block text-sm font-medium text-ink">
                  Địa chỉ nhận hàng <span className="text-rust">*</span>
                </label>
                <input
                  id="checkout-address"
                  name="street-address"
                  autoComplete="street-address"
                  value={address}
                  aria-invalid={Boolean(errors.address)}
                  aria-describedby={errors.address ? "checkout-address-err" : undefined}
                  onBlur={() => {
                    const msg = validateField("address", address);
                    setErrors((prev) => ({ ...prev, address: msg }));
                  }}
                  onChange={(e) => {
                    setAddress(e.target.value);
                    if (errors.address && !validateField("address", e.target.value)) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.address;
                        return next;
                      });
                    }
                  }}
                  className="mt-1.5 block min-h-12 w-full rounded-lg border border-ink/25 bg-paper px-4 text-base text-ink"
                  placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                />
                {errors.address && (
                  <p id="checkout-address-err" className="mt-1 text-sm text-danger">
                    {errors.address}
                  </p>
                )}
              </div>
            </section>

            <fieldset className="space-y-3 border-t border-ink/10 pt-5 sm:pt-6">
              <legend className="text-lg font-semibold text-ink sm:text-xl">2. Phương thức thanh toán</legend>

              <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-ink/15 bg-paper p-3.5 sm:p-4 has-[:checked]:border-rust has-[:checked]:bg-sand/60">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="wallet"
                  checked={paymentMethod === "wallet"}
                  onChange={() => setPaymentMethod("wallet")}
                  className="mt-1 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink sm:text-base">
                    Ví Hype2Hand (Trừ trực tiếp · Đang hoạt động)
                  </p>
                  <p className="text-xs text-muted sm:text-sm">
                    {walletBalance !== null
                      ? `Số dư khả dụng: ${formatMoney(walletBalance)}`
                      : "Đăng nhập để kiểm tra số dư ví của bạn."}
                  </p>
                </div>
              </label>

              <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-ink/15 bg-paper p-3.5 sm:p-4 has-[:checked]:border-rust has-[:checked]:bg-sand/60">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="cod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink sm:text-base">
                    Thanh toán khi nhận hàng — COD (Đang hoạt động)
                  </p>
                  <p className="text-xs text-muted sm:text-sm">
                    Kiểm tra tem niêm phong và thanh toán cho đơn vị giao hàng.
                  </p>
                </div>
              </label>

              <label className="flex min-h-14 cursor-pointer items-start gap-3 rounded-xl border border-ink/15 bg-paper p-3.5 sm:p-4 has-[:checked]:border-rust has-[:checked]:bg-sand/60">
                <input
                  type="radio"
                  name="paymentMethod"
                  value="bank_transfer"
                  checked={paymentMethod === "bank_transfer"}
                  onChange={() => setPaymentMethod("bank_transfer")}
                  className="mt-1 shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink sm:text-base">
                    VietQR / Chuyển khoản ngân hàng (Mô phỏng xác nhận demo)
                  </p>
                  <p className="text-xs text-muted sm:text-sm">
                    Môi trường thử nghiệm xác nhận tự động; MoMo, ZaloPay, thẻ và BNPL kết nối cổng thương mại khi ra mắt chính thức.
                  </p>
                </div>
              </label>
            </fieldset>
          </div>

          <aside className="h-fit min-w-0 space-y-5 rounded-2xl border border-ink/12 bg-sand p-4 sm:p-6">
            <h2 className="text-lg font-semibold text-ink sm:text-xl">Tóm tắt đơn hàng</h2>

            <ul className="divide-y divide-ink/10">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-3 py-3">
                  <div className="w-12 shrink-0 overflow-hidden rounded-lg border border-ink/10 sm:w-14">
                    <SmartPhoto src={item.image} alt={item.title} ratio="aspect-square" sizes="56px" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.title}</p>
                    <p className="text-xs text-muted sm:text-[13px]">
                      SL: {item.quantity}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-ink tabular-nums sm:text-sm">
                    {formatMoney(item.priceMinor * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="space-y-2 border-t border-ink/12 pt-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Tạm tính</dt>
                <dd className="shrink-0 font-mono font-medium tabular-nums">{formatMoney(subtotal)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-muted">Phí vận chuyển</dt>
                <dd className="shrink-0 font-mono font-medium tabular-nums">
                  {shippingMinor === 0 ? "Miễn phí (> 500k)" : formatMoney(shippingMinor)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-ink/12 pt-3 text-base font-semibold sm:text-lg">
                <dt>Tổng thanh toán</dt>
                <dd className="shrink-0 font-mono text-rust tabular-nums">{formatMoney(grandTotal)}</dd>
              </div>
            </dl>

            <div className="flex items-start gap-2.5 rounded-xl bg-verified-soft p-3.5 text-sm text-verified-ink">
              <ShieldCheck size={18} aria-hidden="true" className="mt-0.5 shrink-0" />
              <p>
                Bảo vệ Escrow 48 giờ sau khi nhận hàng và hoàn tiền 100% trong 7 ngày với lỗi ẩn của Blindbox.
              </p>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="h2h-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-rust px-6 text-base font-medium text-paper hover:bg-rust-hover disabled:opacity-55"
            >
              {busy ? "Đang tạo đơn hàng…" : "Xác nhận đặt hàng"}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </aside>
        </form>
      )}
    </div>
  );
}
