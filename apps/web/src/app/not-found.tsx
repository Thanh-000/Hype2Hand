import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-sm font-medium text-rust">404</p>
      <h1 className="mt-2 text-3xl font-semibold text-ink">Không tìm thấy trang bạn yêu cầu</h1>
      <p className="mt-3 text-base text-muted">
        Đường dẫn có thể đã thay đổi hoặc sản phẩm đã kết thúc giao dịch.
      </p>
      <Link
        href="/"
        className="h2h-btn mt-6 inline-flex min-h-12 items-center gap-2 rounded-lg bg-rust px-6 text-base font-medium text-paper hover:bg-rust-hover"
      >
        <ArrowLeft size={17} aria-hidden="true" /> Quay về trang chủ
      </Link>
    </div>
  );
}
