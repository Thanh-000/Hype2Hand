import type { Metadata } from "next";
import { Lock, RotateCcw, ShieldCheck, Wallet } from "lucide-react";
import { Breadcrumbs } from "@/components/BrandMark";

export const metadata: Metadata = {
  title: "An toàn & Chính sách",
  description:
    "Quy trình thanh toán Escrow 48 giờ, tiêu chuẩn kiểm định 12 bước, bảo vệ dữ liệu cá nhân và chính sách hoàn tiền tại Hype2Hand.",
};

const PAYMENT_STEPS = [
  {
    step: "01",
    title: "Kiểm tra đơn & phí vận chuyển",
    body: "Xác nhận phân loại, tình trạng Cond và tổng thanh toán. Đơn trên 500.000₫ được miễn phí vận chuyển (phí chuẩn 30.000₫).",
  },
  {
    step: "02",
    title: "Chọn phương thức phù hợp",
    body: "Thanh toán trực tiếp bằng Ví H²H hoặc COD ngay trên hệ thống; VietQR xác nhận demo; MoMo, ZaloPay, thẻ và BNPL kết nối qua cổng đối tác.",
  },
  {
    step: "03",
    title: "Bảo vệ Escrow 48 giờ",
    body: "Khoản thanh toán đơn giao dịch C2C được tạm giữ trong 48 giờ kể từ khi giao hàng thành công để người mua đối chiếu thực tế.",
  },
  {
    step: "04",
    title: "Giải ngân & khấu trừ thuế",
    body: "Khi hết 48 giờ không phát sinh tranh chấp, tiền tự động giải ngân cho người bán kèm khấu trừ thuế 1,5% theo Nghị định 117/2025/NĐ-CP.",
  },
];

export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Trang chủ", href: "/" }, { label: "An toàn & Chính sách" }]} />

      <header className="max-w-3xl">
        <p className="text-sm font-medium text-rust">Trung tâm tin cậy Hype2Hand</p>
        <h1 className="mt-1.5 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          An toàn giao dịch, kiểm định và chính sách thông tin
        </h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Mọi giao dịch Blindbox B2C, sàn đồ cũ và phòng đấu giá C2C đều tuân theo một bộ quy chuẩn thống nhất về thanh toán, kiểm định vật lý và bảo vệ dữ liệu cá nhân.
        </p>
      </header>

      <section className="mt-10 rounded-xl border border-ink/12 bg-surface p-6 sm:p-8" aria-labelledby="payment-heading">
        <div className="flex items-center gap-2.5 text-rust">
          <Wallet size={20} aria-hidden="true" />
          <span className="text-sm font-medium">Quy trình thanh toán điện tử</span>
        </div>
        <h2 id="payment-heading" className="mt-2 text-2xl font-semibold text-ink">
          Bốn bước thanh toán minh bạch
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PAYMENT_STEPS.map((item) => (
            <li key={item.step} className="rounded-xl bg-sand p-5">
              <span className="font-mono text-sm font-semibold text-rust">{item.step}</span>
              <h3 className="mt-2 text-base font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-8 rounded-xl bg-ink p-6 text-paper sm:p-8" aria-labelledby="security-heading">
        <div className="flex items-center gap-2.5 text-live">
          <Lock size={20} aria-hidden="true" />
          <span className="text-sm font-medium">Biện pháp bảo mật & kiểm định</span>
        </div>
        <h2 id="security-heading" className="mt-2 text-2xl font-semibold text-paper">
          Bảo vệ tài khoản, dữ liệu và tính xác thực hàng cũ
        </h2>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-xl border border-paper/15 bg-paper/5 p-5">
            <h3 className="text-lg font-semibold text-paper">Bảo mật kỹ thuật & vận hành</h3>
            <ul className="mt-3 list-disc space-y-2.5 pl-5 text-base leading-relaxed text-paper/85">
              <li>Mã hóa đường truyền HTTPS/TLS, băm mật khẩu PBKDF2-SHA256 kèm salt ngẫu nhiên và phiên đăng nhập có thời hạn.</li>
              <li>Phân quyền tối thiểu theo vai trò (ADMIN, SHOP_OPERATOR, MODERATOR) kèm nhật ký kiểm toán mọi thao tác duyệt tin và điều chỉnh kho.</li>
              <li>Khóa giao dịch ví ở mức dòng dữ liệu (row-level locking) và chặn người bán tự đấu giá món hàng của chính mình.</li>
            </ul>
          </div>
          <div className="rounded-xl border border-paper/15 bg-paper/5 p-5">
            <h3 className="text-lg font-semibold text-paper">Kiểm định vật lý 12 bước</h3>
            <ul className="mt-3 list-disc space-y-2.5 pl-5 text-base leading-relaxed text-paper/85">
              <li>Kiểm tra nhãn mác, đường may, số serial/IMEI và công khai ảnh cận cảnh mọi vết hao mòn trước khi niêm yết.</li>
              <li>Chấm điểm tình trạng theo chuẩn Grade S / A / B (tương đương Cond 8/10 đến 9.5/10), vệ sinh khử khuẩn trước khi niêm phong.</li>
              <li>Gắn tem QR Passport liên kết hồ sơ kiểm định để người mua đối chiếu khi quay video mở kiện trong 48 giờ.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-6 lg:grid-cols-2" aria-labelledby="privacy-heading">
        <article className="rounded-xl border border-ink/12 bg-surface p-6">
          <div className="flex items-center gap-2 text-verified-ink">
            <ShieldCheck size={20} aria-hidden="true" />
            <span className="text-sm font-medium">Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15</span>
          </div>
          <h2 id="privacy-heading" className="mt-2 text-2xl font-semibold text-ink">
            Chính sách quyền riêng tư
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Hype2Hand chỉ thu thập thông tin cần thiết để giao nhận, xử lý thanh toán, bảo vệ tài khoản và tuân thủ nghĩa vụ thuế. Chúng tôi không bán dữ liệu khách hàng cho bên thứ ba; thông tin giao hàng chỉ chuyển cho đối tác vận chuyển phục vụ đơn hàng.
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Người dùng có quyền xem, chỉnh sửa, yêu cầu xóa dữ liệu cá nhân hoặc rút lại đồng ý nhận tin tiếp thị bất cứ lúc nào (ngoại trừ chứng từ bắt buộc lưu theo quy định pháp luật và giải quyết tranh chấp).
          </p>
        </article>

        <article className="rounded-xl border border-ink/12 bg-surface p-6">
          <div className="flex items-center gap-2 text-rust">
            <RotateCcw size={20} aria-hidden="true" />
            <span className="text-sm font-medium">Hoàn tiền 100% qua Ví H²H</span>
          </div>
          <h2 className="mt-2 text-2xl font-semibold text-ink">
            Đổi trả, hoàn tiền & giải quyết tranh chấp
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Người mua có <strong>48 giờ</strong> sau khi nhận hàng để báo sai mô tả, sai số đo hoặc nghi ngờ hàng giả trên sàn đồ cũ/đấu giá, và <strong>7 ngày</strong> để báo lỗi ẩn (rách, ố, hỏng kỹ thuật) đối với Blindbox B2C.
          </p>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Đội ngũ hỗ trợ phản hồi trong vòng 24 giờ dựa trên hồ sơ kiểm định gốc và video mở kiện. Khiếu nại hợp lệ được hoàn 100% giá trị đơn hàng về Ví H²H hoặc tài khoản ngân hàng gốc.
          </p>
        </article>
      </section>
    </div>
  );
}
