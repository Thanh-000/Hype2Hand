"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileCheck2,
  Gavel,
  HelpCircle,
  Lock,
  PackageCheck,
  QrCode,
  RotateCcw,
  Scale,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from "lucide-react";
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_FEE, formatMoney } from "@/lib/format";
import { SmartPhoto } from "@/components/BrandMark";
import { TrustShield3DViewer } from "@/components/three/TrustShield3DLoader";
import { TiltSurface } from "@/components/ui/TiltSurface";

const ANCHOR_TABS = [
  { id: "escrow", label: "Escrow 48h & Phí" },
  { id: "inspection", label: "Kiểm định 12 bước" },
  { id: "cond", label: "Thang chấm Cond" },
  { id: "refund", label: "Hoàn tiền & Tranh chấp" },
  { id: "security", label: "Bảo mật & Pháp lý" },
  { id: "faq", label: "Hỏi đáp nhanh" },
];

const TRUST_KPIS = [
  {
    metric: "48 Giờ",
    title: "Tạm giữ tiền Escrow",
    detail: "Tiền đơn C2C & đấu giá được khóa an toàn để bạn đối chiếu hàng thực tế trước khi giải ngân.",
    Icon: ShieldCheck,
    accent: "text-verified-ink bg-verified-soft/80",
  },
  {
    metric: "12 Bước",
    title: "Kiểm định & QR Passport",
    detail: "Đo số đo thật, soi lỗi cận cảnh, vệ sinh khử khuẩn UV và gắn tem niêm phong định danh.",
    Icon: QrCode,
    accent: "text-rust bg-rust/12",
  },
  {
    metric: "7 Ngày",
    title: "Hoàn tiền 100% lỗi ẩn",
    detail: "Áp dụng cho Blindbox B2C nếu phát hiện vết rách, ố hoặc hỏng kỹ thuật chưa công khai.",
    Icon: RotateCcw,
    accent: "text-amber-900 bg-amber-500/15",
  },
  {
    metric: "1,5%",
    title: "Khấu trừ thuế minh bạch",
    detail: "Tự động kê khai & khấu trừ thuế người bán đúng quy định Nghị định 117/2025/NĐ-CP.",
    Icon: Scale,
    accent: "text-ink bg-ink/10",
  },
];

const ESCROW_STEPS = [
  {
    step: "01",
    title: "Xác nhận đơn & niêm phong",
    holder: "Hệ thống Hype2Hand",
    image: "/images/packaging-3d.jpg",
    imageLabel: "Niêm phong hộp Kraft & tem QR định danh",
    buyerBenefit: "Xem đủ ảnh lỗi thực tế, điểm Cond và phí vận chuyển (miễn phí từ 500.001₫).",
    sellerAction: "Đóng gói bằng hộp Kraft tái chế, giữ nguyên tem QR niêm phong trước khi giao vận chuyển.",
    summary:
      "Người mua chọn Ví H²H, COD hoặc VietQR. Hệ thống khóa số lượng tồn kho theo phiên để tránh đặt trùng món độc bản.",
  },
  {
    step: "02",
    title: "Khóa tiền trong kho Escrow",
    holder: "Tài khoản bảo chứng Escrow",
    image: "/images/journal-3.png",
    imageLabel: "Bảo chứng dòng tiền & đấu giá minh bạch",
    buyerBenefit: "Người bán chưa thể rút tiền khi hàng còn đang vận chuyển — loại bỏ rủi ro ôm tiền.",
    sellerAction: "Được đảm bảo người mua đã thanh toán/đặt cọc hợp lệ trước khi gửi món đồ giá trị cao.",
    summary:
      "Với đơn Ví H²H & đơn thắng đấu giá C2C, tiền được tách riêng bằng cơ chế row-level locking cho tới khi bàn giao thành công.",
  },
  {
    step: "03",
    title: "48 giờ kiểm tra & đối chiếu QR",
    holder: "Người mua kiểm nghiệm thực tế",
    image: "/images/journal-1.png",
    imageLabel: "Đối chiếu tình trạng & số đo thực tế trong 48h",
    buyerBenefit: "Quét tem QR Passport đối chiếu hồ sơ 12 bước; có 48 giờ bấm khiếu nại ngay nếu sai mô tả.",
    sellerAction: "Hồ sơ kiểm định gốc & ảnh chụp trước đóng gói bảo vệ người bán trước khiếu nại sai sự thật.",
    summary:
      "Đồng hồ 48 giờ chỉ bắt đầu chạy sau khi đơn vị vận chuyển xác nhận giao hàng thành công đến tay người mua.",
  },
  {
    step: "04",
    title: "Giải ngân & khấu trừ thuế 1,5%",
    holder: "Tự động chuyển Ví Người bán",
    image: "/images/blindbox-unbox-glow.png",
    imageLabel: "Hoàn tất giải ngân & chứng từ thuế NĐ 117/2025",
    buyerBenefit: "Nhận chứng từ giao dịch minh bạch và mở quyền đánh giá xác thực (Verified Buyer Review).",
    sellerAction: "Nhận tự động 98,5% tiền hàng về Ví H²H kèm chứng từ khấu trừ thuế theo NĐ 117/2025/NĐ-CP.",
    summary:
      "Hết 48 giờ không có tranh chấp (hoặc ngay khi người mua xác nhận hài lòng), tiền giải ngân tức thì và hoàn 100% cọc cho người không thắng phiên.",
  },
];

const INSPECTION_PHASES = [
  {
    phase: "Giai đoạn 1 · Bước 01–03",
    title: "Xác thực nguồn gốc & cấu trúc",
    items: [
      "Kiểm tra nhãn mác thương hiệu, chất liệu vải/kim loại/gốm và font chữ tem gốc.",
      "Đối chiếu số Serial / IMEI / mã lô sản xuất với đồ công nghệ retro & đồng hồ.",
      "Kiểm tra cấu trúc khung, khóa kéo, đường may chịu lực và linh kiện nguyên bản.",
    ],
  },
  {
    phase: "Giai đoạn 2 · Bước 04–06",
    title: "Đo thực tế & công khai khuyết điểm",
    items: [
      "Đo kích thước thực bằng thước chuẩn (vai, ngực, dài áo, size chân hoặc kích thước mm).",
      "Chụp ảnh cận cảnh dưới ánh sáng trung tính mọi vết sờn, xước dăm hoặc dấu thời gian.",
      "Ghi nhận minh bạch vào mục Công khai khuyết điểm ngay trên trang sản phẩm.",
    ],
  },
  {
    phase: "Giai đoạn 3 · Bước 07–09",
    title: "Vệ sinh chuyên sâu & khử khuẩn UV",
    items: [
      "Làm sạch bề mặt phù hợp từng chất liệu (hấp hơi nước, giặt khô, vệ sinh tiếp điểm mạch).",
      "Khử mùi và chiếu tia UV-C tiêu chuẩn để sản phẩm sẵn sàng sử dụng ngay khi mở hộp.",
      "Chấm điểm cuối cùng theo thang Grade S / A / B hoặc nhóm Đồ Tái Chế (Upcycled).",
    ],
  },
  {
    phase: "Giai đoạn 4 · Bước 10–12",
    title: "Niêm phong Kraft & phát hành QR",
    items: [
      "Đóng gói 100% hộp giấy Kraft tái chế + giấy chèn chống sốc, không dùng màng co nhựa.",
      "Dán tem niêm phong 1 lần tích hợp QR Passport liên kết thẳng hồ sơ kiểm định.",
      "Lưu ảnh đối chiếu trước xuất kho để làm bằng chứng xử lý tranh chấp trong 24 giờ.",
    ],
  },
];

type CondKey = "s" | "a" | "b" | "upcycled";

const COND_GRADES: Record<
  CondKey,
  {
    badge: string;
    label: string;
    score: string;
    percent: number;
    specimenImage: string;
    specimenCaption: string;
    headline: string;
    wear: string;
    suitability: string;
    guarantee: string;
    tone: string;
  }
> = {
  s: {
    badge: "Grade S",
    label: "Cond 9.5/10",
    score: "95%",
    percent: 95,
    specimenImage: "/images/collection-blindbox.png",
    specimenCaption: "Mẫu trưng bày 3D chuẩn Grade S · Bề mặt như mới",
    headline: "Gần như mới · Sưu tầm trưng bày",
    wear: "Không vết rách, không ố, bề mặt sắc nét; có thể chỉ thiếu hộp gốc hoặc có dấu lưu trữ cực nhỏ dưới kính lúp.",
    suitability: "Phù hợp làm quà tặng, đồ sưu tầm hiếm và các phiên đấu giá C2C giá trị cao.",
    guarantee: "Hoàn 100% trong 48h nếu thực tế thấp hơn chuẩn 9.5/10 hoặc sai lệch ảnh cận cảnh.",
    tone: "bg-verified-soft text-verified-ink border-verified/30",
  },
  a: {
    badge: "Grade A",
    label: "Cond 9.0/10",
    score: "90%",
    percent: 90,
    specimenImage: "/images/journal-4.png",
    specimenCaption: "Mẫu máy ảnh 3D chuẩn Grade A · Giữ gìn rất đẹp",
    headline: "Rất đẹp · Đã dùng giữ gìn",
    wear: "Dấu sử dụng rất nhẹ và đồng đều (phai wash tự nhiên hoặc xước hairline khó thấy ở khoảng cách 50cm).",
    suitability: "Lựa chọn cân bằng nhất giữa ngoại hình xuất sắc và mức giá tiết kiệm 40–65% so với hàng mới.",
    guarantee: "Công khai đủ ảnh vết nhỏ trước khi mua · Bảo vệ Escrow 48h & hoàn lỗi ẩn 7 ngày (Blindbox).",
    tone: "bg-amber-500/15 text-amber-900 border-amber-600/25",
  },
  b: {
    badge: "Grade B",
    label: "Cond 8.0–8.5/10",
    score: "82%",
    percent: 82,
    specimenImage: "/images/auction-handheld.png",
    specimenCaption: "Mẫu máy game Retro 3D chuẩn Grade B · Đậm patina",
    headline: "Đậm chất Vintage · Hoạt động hoàn hảo",
    wear: "Có patina cổ điển rõ nét theo năm tháng (mòn gờ nhẹ, sờn viền denim), kết cấu & công năng hoạt động 100%.",
    suitability: "Dành cho người chuộng thẩm mỹ retro đích thực, giá dễ tiếp cận và bền bỉ sử dụng hằng ngày.",
    guarantee: "Mọi điểm hao mòn đều được đánh dấu rõ trong phần Ghi nhận khuyết điểm.",
    tone: "bg-rust/12 text-rust border-rust/25",
  },
  upcycled: {
    badge: "Upcycled",
    label: "Tái chế · 9/10",
    score: "Độc bản",
    percent: 100,
    specimenImage: "/images/auction-hero-lot.png",
    specimenCaption: "Mẫu gốm di sản 3D chuẩn Upcycled · Chế tác độc bản",
    headline: "Chế tác tái sinh thủ công · Duy nhất 1 bản",
    wear: "Phục chế hoặc tái tạo từ vật liệu denim, da, bạc, gốm cũ bởi nghệ nhân; mỗi món có họa tiết không trùng lặp.",
    suitability: "Người sưu tầm cá tính, ưu tiên thời trang tuần hoàn và giá trị thủ công độc bản.",
    guarantee: "Kiểm tra độ bền mối ghép & an toàn tiếp xúc trước khi gắn tem HypeVerified.",
    tone: "bg-ink/10 text-ink border-ink/20",
  },
};

const FAQ_ITEMS = [
  {
    q: "Khi nhận hàng cần quay video mở kiện như thế nào để được bảo vệ Escrow 48h?",
    a: "Bạn chỉ cần quay liền mạch 1 clip ngắn từ lúc hộp Kraft còn nguyên tem niêm phong QR đến khi mở ra kiểm tra bề mặt món đồ. Nếu phát hiện sai mô tả, sai số đo hoặc hư hại vận chuyển, gửi clip trong mục Tài khoản trong vòng 48 giờ để được xử lý trong 24 giờ.",
  },
  {
    q: "Nếu tham gia phòng đấu giá nhưng không thắng lô nào thì bao lâu nhận lại tiền cọc?",
    a: "Ngay khi phòng đấu giá kết thúc, nếu bạn không thắng bất kỳ lô nào, 100% tiền cọc vào phòng sẽ được mở nút hoàn tự động về Ví H²H (hoặc dùng lại ngay cho phiên khác). Nếu dùng Free Session Pass từ Blindbox, bạn không cần cọc đồng nào.",
  },
  {
    q: "Thuế 1,5% theo Nghị định 117/2025/NĐ-CP tính cho người mua hay người bán?",
    a: "Khoản khấu trừ 1,5% áp dụng trên doanh thu thực nhận của người bán cá nhân trong giao dịch C2C khi tiền Escrow được giải ngân. Người mua chỉ trả đúng giá niêm yết (hoặc giá thắng đấu giá) cộng phí vận chuyển nếu đơn từ 500.000₫ trở xuống.",
  },
  {
    q: "Đơn mua Blindbox B2C mở ra chưa hợp gu thì có bán lại được không?",
    a: "Có. Với món đồ đạt chuẩn và còn tem QR HypeVerified, bạn có thể đăng bán lại trực tiếp trên Sàn đồ cũ C2C ngay trong trang Tài khoản chỉ bằng một chạm, không cần chụp kiểm định lại từ đầu.",
  },
  {
    q: "Hype2Hand bảo vệ dữ liệu cá nhân theo Luật 91/2025/QH15 ra sao?",
    a: "Chúng tôi chỉ thu thập thông tin tối thiểu cho vận chuyển, thanh toán và nghĩa vụ thuế; mã hóa toàn bộ truyền tải bằng HTTPS/TLS và băm mật khẩu bằng PBKDF2-SHA256 kèm salt ngẫu nhiên. Bạn có toàn quyền xem, chỉnh sửa, rút đồng ý tiếp thị hoặc yêu cầu xóa dữ liệu bất kỳ lúc nào.",
  },
  {
    q: "Tại sao chỉ người đã mua mới được viết đánh giá trên Sàn đồ cũ?",
    a: "Để loại bỏ đánh giá ảo và seeding, hệ thống khóa quyền đánh giá sao gắn liền với đơn hàng đã hoàn tất thực tế của tài khoản đó (Verified Buyer Review).",
  },
];

const QUICK_PRICES = [350_000, 650_000, 1_200_000, 2_500_000];

export function PoliciesCenter() {
  const [activeStepIdx, setActiveStepIdx] = useState(2);
  const [simPrice, setSimPrice] = useState(650_000);
  const [activeCond, setActiveCond] = useState<CondKey>("s");
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  const activeStep = ESCROW_STEPS[activeStepIdx] ?? ESCROW_STEPS[0];
  const condInfo = COND_GRADES[activeCond];

  const shippingFee = simPrice > FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
  const buyerTotal = simPrice + shippingFee;
  const taxWithholding = Math.round(simPrice * 0.015);
  const sellerNet = simPrice - taxWithholding;

  const filteredFaqs = FAQ_ITEMS.filter((item) => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return true;
    return item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-7 sm:space-y-10">
      {/* 1. HERO 2-COLUMN SPLIT — Editorial Trust Masthead + LIVE 360° THREE.JS 3D ESCROW SHIELD */}
      <header className="rounded-2xl border border-paper/85 bg-surface/80 p-4 shadow-[0_24px_60px_-26px_rgba(45,49,66,0.28)] backdrop-blur-md sm:rounded-3xl sm:p-8">
        <div className="grid gap-6 sm:gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div className="min-w-0">
            <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-rust/20 bg-rust/8 px-3 py-1 font-mono text-[10px] font-semibold tracking-wide text-rust uppercase sm:gap-2 sm:px-3.5 sm:text-[11px]">
              <ShieldCheck size={13} aria-hidden="true" className="shrink-0" />
              HYPE2HAND TRUST & SAFETY · NĐ 117/2025 · LUẬT 91/2025
            </div>

            <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:mt-4 sm:text-4xl lg:text-[2.85rem] lg:leading-[1.1]">
              An toàn giao dịch, kiểm định 12 bước & bảo chứng 3D minh bạch.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-muted sm:mt-3.5 sm:text-base">
              Mọi đơn hàng Blindbox B2C, Sàn đồ cũ và Phòng đấu giá C2C đều vận hành dưới cùng một lá chắn bảo vệ: khóa tiền Escrow 48 giờ, công khai lỗi thực tế và hoàn 100% khi sai cam kết.
            </p>

            <div className="mt-5 flex flex-col gap-2.5 sm:mt-6 sm:flex-row sm:flex-wrap sm:gap-3">
              <Link
                href="/marketplace"
                className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-rust px-5 text-sm font-semibold text-paper shadow-sm hover:bg-rust-hover sm:w-auto"
              >
                Khám phá sàn đồ cũ <ArrowRight size={15} aria-hidden="true" />
              </Link>
              <Link
                href="/auctions"
                className="h2h-btn inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-ink/18 bg-paper/90 px-4 text-sm font-semibold text-ink hover:bg-surface sm:w-auto"
              >
                <Gavel size={15} aria-hidden="true" className="text-rust" /> Vào phòng đấu giá
              </Link>
            </div>

            {/* Quick Anchor Navigation */}
            <nav
              aria-label="Mục lục chính sách an toàn"
              className="mt-5 flex flex-wrap gap-1.5 border-t border-ink/10 pt-4 sm:mt-6 sm:gap-2 sm:pt-5"
            >
              {ANCHOR_TABS.map((tab) => (
                <a
                  key={tab.id}
                  href={`#${tab.id}`}
                  className="h2h-btn inline-flex min-h-9 items-center rounded-full border border-ink/12 bg-paper/85 px-3 text-[11px] font-semibold text-ink hover:border-rust/45 hover:bg-surface hover:text-rust sm:px-3.5 sm:text-[12px]"
                >
                  {tab.label}
                </a>
              ))}
            </nav>
          </div>

          {/* LIVE INTERACTIVE 3D WEBGL ESCROW SHIELD & GYROSCOPE VAULT */}
          <div className="min-w-0 overflow-hidden rounded-3xl">
            <TrustShield3DViewer />
          </div>
        </div>
      </header>

      {/* 2. 4 Instant Trust Proof KPI Cards */}
      <section aria-label="Bốn cam kết cốt lõi" className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4">
        {TRUST_KPIS.map(({ metric, title, detail, Icon, accent }) => (
          <article
            key={title}
            className="h2h-card flex min-w-0 flex-col rounded-2xl border border-paper/80 bg-surface/84 p-3.5 shadow-xs backdrop-blur-md sm:p-5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className={`grid size-9 shrink-0 place-items-center rounded-xl sm:size-10 ${accent}`}>
                <Icon size={18} aria-hidden="true" className="sm:size-5" />
              </span>
              <span className="font-mono text-lg font-bold text-ink tabular-nums sm:text-2xl">{metric}</span>
            </div>
            <h2 className="mt-3 font-display text-sm font-bold text-ink sm:mt-4 sm:text-base">{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted sm:mt-1.5 sm:text-sm">{detail}</p>
          </article>
        ))}
      </section>

      {/* 3. Interactive Escrow 48h Journey (with live-swapping 3D Visuals) + Live Fee & Tax Simulator */}
      <section
        id="escrow"
        aria-labelledby="escrow-heading"
        className="rounded-2xl border border-paper/80 bg-surface/85 p-4 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-8"
      >
        <div className="max-w-2xl">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-rust uppercase">
            <Wallet size={14} aria-hidden="true" /> Cơ chế bảo chứng dòng tiền
          </p>
          <h2 id="escrow-heading" className="mt-1.5 font-display text-xl font-bold text-ink sm:text-3xl">
            Quy trình thanh toán & Escrow 48 giờ tương tác
          </h2>
          <p className="mt-1.5 text-sm text-muted sm:text-base">
            Bấm chọn từng bước để xem trực quan 3D ai đang giữ tiền cùng quyền lợi của người mua & người bán.
          </p>
        </div>

        {/* Clickable 4-Step Interactive Stepper */}
        <div
          className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-3 lg:grid-cols-4"
          role="tablist"
          aria-label="Các bước thanh toán Escrow"
        >
          {ESCROW_STEPS.map((item, idx) => {
            const active = idx === activeStepIdx;
            return (
              <button
                key={item.step}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveStepIdx(idx)}
                className={`h2h-btn flex min-w-0 flex-col rounded-xl border p-3 text-left transition-all sm:rounded-2xl sm:p-4 ${
                  active
                    ? "border-rust bg-ink text-paper shadow-md"
                    : "border-ink/12 bg-paper/85 text-ink hover:border-rust/40 hover:bg-surface"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold sm:px-2.5 sm:text-xs ${
                      active ? "bg-live text-ink" : "bg-ink/8 text-rust"
                    }`}
                  >
                    BƯỚC {item.step}
                  </span>
                  {active && <Sparkles size={13} aria-hidden="true" className="shrink-0 text-amber-300" />}
                </div>
                <span className="mt-2 font-display text-sm font-bold leading-snug sm:mt-3 sm:text-base">
                  {item.title}
                </span>
                <span className={`mt-1 text-[11px] sm:text-xs ${active ? "text-paper/75" : "text-muted"}`}>
                  {item.holder}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Step 3D Visual Card + Details + Interactive Fee/Tax Calculator */}
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-ink/10 bg-paper/90">
            {/* Live-swapping 3D Studio Visual per Escrow Step */}
            <div className="relative h-44 w-full overflow-hidden bg-ink/10 sm:h-52">
              <SmartPhoto
                src={activeStep.image}
                alt={activeStep.imageLabel}
                ratio="h-full w-full"
                sizes="(max-width: 1024px) 100vw, 55vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/15 to-transparent" />
              <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-1.5 text-paper sm:right-4 sm:bottom-3.5 sm:left-4 sm:gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-ink/80 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 backdrop-blur-md sm:px-3 sm:py-1 sm:text-[11px]">
                  BƯỚC {activeStep.step} / 04 · {activeStep.holder.toUpperCase()}
                </span>
                <span className="text-[11px] font-medium text-paper/90 sm:text-xs">{activeStep.imageLabel}</span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
              <div>
                <h3 className="font-display text-lg font-bold text-ink sm:text-xl">{activeStep.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted sm:text-[15px]">{activeStep.summary}</p>
              </div>

              <div className="mt-4 grid gap-3 sm:mt-5 sm:grid-cols-2">
                <div className="rounded-xl border border-verified/25 bg-verified-soft/75 p-3.5 sm:p-4">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-verified-ink uppercase">
                    <UserCheck size={14} aria-hidden="true" /> Quyền lợi người mua
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink sm:text-sm">{activeStep.buyerBenefit}</p>
                </div>
                <div className="rounded-xl border border-ink/12 bg-surface p-3.5 sm:p-4">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-rust uppercase">
                    <PackageCheck size={14} aria-hidden="true" /> Bảo vệ người bán
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink sm:text-sm">{activeStep.sellerAction}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Transparent Escrow & Tax 1.5% Simulator */}
          <div className="h2h-obsidian flex min-w-0 flex-col justify-between rounded-2xl border border-paper/18 bg-[#181C2B] p-4 text-paper shadow-lg sm:p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-amber-200 uppercase">
                  <Calculator size={14} aria-hidden="true" /> Tính thử phí & thuế C2C
                </p>
                <span className="rounded-full bg-paper/10 px-2.5 py-0.5 font-mono text-[11px] text-paper/80">
                  NĐ 117/2025
                </span>
              </div>

              <div className="mt-4 sm:mt-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <label htmlFor="escrow-sim-range" className="text-xs text-paper/75">
                    Giá trị món hàng giả định
                  </label>
                  <span className="font-mono text-xl font-bold text-amber-300 tabular-nums sm:text-2xl">
                    {formatMoney(simPrice)}
                  </span>
                </div>
                <input
                  id="escrow-sim-range"
                  type="range"
                  min={150_000}
                  max={3_000_000}
                  step={50_000}
                  value={simPrice}
                  onChange={(e) => setSimPrice(Number(e.target.value))}
                  className="mt-3 w-full accent-[#FF784F]"
                />
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {QUICK_PRICES.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSimPrice(preset)}
                      className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
                        simPrice === preset
                          ? "bg-live text-ink"
                          : "bg-paper/10 text-paper/80 hover:bg-paper/20"
                      }`}
                    >
                      {formatMoney(preset)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <dl className="mt-5 space-y-2.5 border-t border-paper/14 pt-4 text-xs sm:mt-6 sm:space-y-3 sm:pt-5 sm:text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-paper/72">Phí vận chuyển</dt>
                <dd className="shrink-0 font-mono font-semibold tabular-nums">
                  {shippingFee === 0 ? (
                    <span className="text-emerald-300">Miễn phí (&gt; 500k)</span>
                  ) : (
                    formatMoney(shippingFee)
                  )}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <dt className="text-paper/72">Người mua thanh toán</dt>
                <dd className="shrink-0 font-mono font-bold text-paper tabular-nums">
                  {formatMoney(buyerTotal)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 border-t border-paper/10 pt-2.5 sm:pt-3">
                <dt className="text-paper/72">Khấu trừ thuế người bán (1,5%)</dt>
                <dd className="shrink-0 font-mono text-amber-200 tabular-nums">
                  −{formatMoney(taxWithholding)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-2 rounded-xl bg-emerald-400/10 p-3">
                <dt className="font-medium text-emerald-300">Thực nhận Ví Người bán (sau 48h)</dt>
                <dd className="shrink-0 font-mono text-sm font-bold text-emerald-300 tabular-nums sm:text-base">
                  {formatMoney(sellerNet)}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* 4. 12-Step Physical Inspection (with 3D Packaging + HypeFox Inspector Visuals) & 3D Cond Explorer */}
      <section
        id="inspection"
        aria-labelledby="inspection-heading"
        className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]"
      >
        <div className="min-w-0 rounded-2xl border border-paper/80 bg-surface/85 p-4 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-8">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-verified-ink uppercase">
            <FileCheck2 size={14} aria-hidden="true" /> Hồ sơ HypeVerified
          </p>
          <h2 id="inspection-heading" className="mt-1.5 font-display text-2xl font-bold text-ink">
            Quy trình kiểm định vật lý 12 bước
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Mọi món đồ cũ trước khi vào hộp Blindbox hoặc lên sàn kiểm định đều vượt qua 4 giai đoạn bắt buộc.
          </p>

          {/* 2-Card 3D Studio Visual Showcase Strip */}
          <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
            <TiltSurface maxTilt={5} className="rounded-2xl">
              <div className="relative overflow-hidden rounded-2xl border border-ink/10 shadow-md">
                <SmartPhoto
                  src="/images/packaging-3d.jpg"
                  alt="Hộp Kraft Hype2Hand Checked and Sanitized 3D"
                  ratio="aspect-[16/10]"
                  sizes="(max-width: 768px) 100vw, 28vw"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-transparent to-transparent" />
                <span className="absolute right-3 bottom-2.5 left-3 text-xs font-semibold text-paper">
                  Đóng gói Kraft tái chế · Tem Checked & Sanitized
                </span>
              </div>
            </TiltSurface>

            <TiltSurface maxTilt={5} className="rounded-2xl">
              <div className="relative overflow-hidden rounded-2xl border border-ink/10 shadow-md">
                <SmartPhoto
                  src="/images/mascot/card-normal.jpg"
                  alt="Linh vật HypeFox kiểm định kính lúp 12 bước"
                  ratio="aspect-[16/10]"
                  sizes="(max-width: 768px) 100vw, 28vw"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/78 via-transparent to-transparent" />
                <span className="absolute right-3 bottom-2.5 left-3 text-xs font-semibold text-paper">
                  Cáo Kiểm Định H²H · Kính lúp 12 bước & QR Passport
                </span>
              </div>
            </TiltSurface>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {INSPECTION_PHASES.map((group) => (
              <article
                key={group.phase}
                className="rounded-2xl border border-ink/10 bg-paper/85 p-4"
              >
                <p className="font-mono text-[11px] font-bold text-rust uppercase">{group.phase}</p>
                <h3 className="mt-1 font-display text-base font-bold text-ink">{group.title}</h3>
                <ul className="mt-2.5 space-y-2 text-[13px] leading-relaxed text-muted">
                  {group.items.map((line) => (
                    <li key={line} className="flex items-start gap-2">
                      <CheckCircle2
                        size={14}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-verified"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>

        {/* Interactive Cond Scale Explorer with Live-Swapping 3D Specimen Visual */}
        <div
          id="cond"
          className="flex min-w-0 flex-col rounded-2xl border border-paper/80 bg-surface/85 p-4 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-8"
        >
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-rust uppercase">
            <Sparkles size={14} aria-hidden="true" /> Chuẩn minh bạch tình trạng
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold text-ink">
            Tra cứu thang điểm Cond 3D
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Chọn từng hạng điểm để xem mẫu đối chiếu 3D và tiêu chuẩn hao mòn tương ứng.
          </p>

          <div
            className="mt-5 grid grid-cols-2 gap-2"
            role="tablist"
            aria-label="Chọn hạng tình trạng Cond"
          >
            {(Object.keys(COND_GRADES) as CondKey[]).map((key) => {
              const g = COND_GRADES[key];
              const selected = activeCond === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveCond(key)}
                  className={`h2h-btn rounded-xl border px-3.5 py-2.5 text-left ${
                    selected
                      ? "border-ink bg-ink text-paper shadow-sm"
                      : "border-ink/12 bg-paper/85 text-ink hover:border-rust/40 hover:bg-surface"
                  }`}
                >
                  <span className="block font-mono text-xs font-bold opacity-80">{g.badge}</span>
                  <span className="mt-0.5 block text-sm font-semibold">{g.label}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-ink/10 bg-paper/90">
            {/* Live-swapping 3D Studio Specimen Photo */}
            <TiltSurface maxTilt={4.5} className="w-full">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-sand">
                <SmartPhoto
                  src={condInfo.specimenImage}
                  alt={condInfo.specimenCaption}
                  ratio="aspect-[16/10]"
                  sizes="(max-width: 1024px) 100vw, 35vw"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                <span className="absolute top-3 left-3 rounded-full bg-ink/82 px-3 py-1 font-mono text-xs font-bold text-amber-200 backdrop-blur-sm">
                  {condInfo.badge} · {condInfo.label}
                </span>
                <span className="absolute right-3 bottom-2.5 left-3 text-xs font-medium text-paper/92">
                  {condInfo.specimenCaption}
                </span>
              </div>
            </TiltSurface>

            <div className="flex flex-1 flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-lg font-bold text-ink">{condInfo.headline}</h3>
                  <span className="font-mono text-sm font-bold text-rust">{condInfo.score}</span>
                </div>

                {/* Visual Condition Integrity Progress Bar */}
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-ink/10">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-rust to-verified transition-all duration-500"
                    style={{ width: `${condInfo.percent}%` }}
                  />
                </div>

                <dl className="mt-4 space-y-2.5 text-sm">
                  <div>
                    <dt className="font-semibold text-ink">Mức độ hao mòn cho phép</dt>
                    <dd className="mt-0.5 leading-relaxed text-muted">{condInfo.wear}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-ink">Phù hợp với</dt>
                    <dd className="mt-0.5 leading-relaxed text-muted">{condInfo.suitability}</dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-xl bg-verified-soft/80 p-3 text-[13px] font-medium text-verified-ink">
                <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
                <span>{condInfo.guarantee}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Refund & Dispute Matrix with 3D Unboxing Protection Visual */}
      <section
        id="refund"
        aria-labelledby="refund-heading"
        className="rounded-2xl border border-paper/80 bg-surface/85 p-4 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-8"
      >
        <div className="grid gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:items-center">
          <TiltSurface maxTilt={5} className="rounded-2xl">
            <div className="relative overflow-hidden rounded-2xl border border-ink/12 shadow-lg">
              <SmartPhoto
                src="/images/blindbox-unbox-glow.png"
                alt="Minh họa 3D mở hộp Blindbox được bảo vệ hoàn tiền 7 ngày"
                ratio="aspect-[4/3]"
                sizes="(max-width: 1024px) 100vw, 36vw"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
              <div className="absolute right-4 bottom-4 left-4 text-paper">
                <span className="inline-flex items-center gap-1 rounded-full bg-live px-2.5 py-0.5 font-mono text-[11px] font-bold text-ink">
                  100% MONEY-BACK GUARANTEE
                </span>
                <p className="mt-1.5 font-display text-lg font-bold">
                  Quay clip mở kiện · Hoàn tiền thẳng về Ví H²H
                </p>
              </div>
            </div>
          </TiltSurface>

          <div>
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-rust uppercase">
              <RotateCcw size={14} aria-hidden="true" /> Chính sách đổi trả & hoàn tiền
            </p>
            <h2 id="refund-heading" className="mt-1.5 font-display text-2xl font-bold text-ink">
              Khung thời hạn bảo vệ & SLA xử lý tranh chấp
            </h2>

            <div className="mt-5 grid gap-3.5 sm:grid-cols-3">
              <article className="rounded-2xl border border-ink/10 bg-paper/90 p-4">
                <span className="inline-flex items-center gap-1 rounded-full bg-rust/12 px-2.5 py-1 font-mono text-[11px] font-bold text-rust">
                  <Clock size={11} aria-hidden="true" /> 48 GIỜ · C2C
                </span>
                <h3 className="mt-2.5 font-display text-base font-bold text-ink">Sai mô tả / nghi giả</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  Mở khiếu nại kèm video nguyên tem QR trong 48h từ lúc nhận hàng. Tiền Escrow đóng băng ngay lập tức.
                </p>
              </article>

              <article className="rounded-2xl border border-ink/10 bg-paper/90 p-4">
                <span className="inline-flex items-center gap-1 rounded-full bg-verified-soft px-2.5 py-1 font-mono text-[11px] font-bold text-verified-ink">
                  <Clock size={11} aria-hidden="true" /> 7 NGÀY · B2C
                </span>
                <h3 className="mt-2.5 font-display text-base font-bold text-ink">Hoàn 100% lỗi ẩn</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  Áp dụng với Blindbox nếu phát hiện vết rách, ố bẩn hoặc lỗi kỹ thuật chưa ghi nhận trước khi đóng hộp.
                </p>
              </article>

              <article className="rounded-2xl border border-ink/10 bg-paper/90 p-4">
                <span className="inline-flex items-center gap-1 rounded-full bg-ink/10 px-2.5 py-1 font-mono text-[11px] font-bold text-ink">
                  <ShieldAlert size={11} aria-hidden="true" /> SLA ≤ 24 GIỜ
                </span>
                <h3 className="mt-2.5 font-display text-base font-bold text-ink">Đối chiếu ảnh kho</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  Vận hành đối chiếu hồ sơ kiểm định 12 bước với clip mở kiện để chốt hoàn tiền minh bạch trong 24 giờ.
                </p>
              </article>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Smoked Obsidian Technical Security & Privacy Architecture + 3D Prism Vault Artwork */}
      <section
        id="security"
        aria-labelledby="security-heading"
        className="h2h-obsidian rounded-2xl border border-paper/20 bg-[#171B2A] p-4 text-paper shadow-xl sm:rounded-3xl sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-live uppercase">
              <Lock size={14} aria-hidden="true" /> Bảo mật hệ thống & Quyền riêng tư
            </p>
            <h2 id="security-heading" className="mt-1.5 font-display text-xl font-bold text-paper sm:text-2xl">
              Hạ tầng kỹ thuật & tuân thủ Luật Bảo vệ dữ liệu cá nhân 91/2025/QH15
            </h2>
          </div>
          <span className="rounded-full border border-paper/20 bg-paper/8 px-3 py-1 font-mono text-[11px] text-emerald-300 sm:px-3.5 sm:py-1.5 sm:text-xs">
            ● Audit Log & Row-Lock Active
          </span>
        </div>

        <div className="mt-5 grid gap-5 sm:mt-6 lg:grid-cols-[0.72fr_1.28fr]">
          {/* 3D Holographic Prism Archivist Card */}
          <TiltSurface maxTilt={6} className="rounded-2xl">
            <div className="relative h-full min-h-[220px] overflow-hidden rounded-2xl border border-paper/25 shadow-2xl sm:min-h-[260px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/mascot/card-ultra.jpg"
                alt="Linh vật HypeFox Lưu Trữ Bảo Mật trong vòng lăng kính 3D"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#121524]/92 via-transparent to-transparent" />
              <div className="absolute right-4 bottom-4 left-4">
                <span className="inline-flex items-center gap-1 rounded-full bg-paper/15 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-200 backdrop-blur-md">
                  PBKDF2-SHA256 · TLS 1.3
                </span>
                <p className="mt-1 font-display text-base font-bold text-paper">
                  Kho lưu trữ mã hóa & Nhật ký kiểm toán
                </p>
              </div>
            </div>
          </TiltSurface>

          <div className="grid min-w-0 gap-4 sm:gap-5">
            <div className="rounded-2xl border border-paper/15 bg-paper/6 p-4 sm:p-5">
              <h3 className="font-display text-base font-bold text-paper sm:text-lg">
                An toàn tài khoản & chống gian lận
              </h3>
              <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-paper/85 sm:text-sm">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-300" />
                  <span>
                    Mã hóa toàn bộ đường truyền <strong>HTTPS/TLS</strong>, băm mật khẩu <strong>PBKDF2-SHA256</strong> kèm salt ngẫu nhiên và phiên token giới hạn thời gian.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-300" />
                  <span>
                    Khóa giao dịch ví ở mức dòng dữ liệu (<strong>row-level locking</strong>), chống ghi đúp bằng khóa idempotency và tự động chặn người bán tự đấu giá món hàng của chính mình.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-300" />
                  <span>
                    Phân quyền tối thiểu theo vai trò (<code>ADMIN</code>, <code>SHOP_OPERATOR</code>, <code>MODERATOR</code>) kèm nhật ký kiểm toán mọi thao tác duyệt tin và xuất nhập kho.
                  </span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-paper/15 bg-paper/6 p-4 sm:p-5">
              <h3 className="font-display text-base font-bold text-paper sm:text-lg">
                Quyền kiểm soát dữ liệu cá nhân (Luật 91/2025/QH15)
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-paper/82 sm:text-sm">
                Hype2Hand chỉ thu thập dữ liệu tối thiểu cho vận chuyển, thanh toán và nghĩa vụ thuế — cam kết <strong>không bán dữ liệu khách hàng cho bên thứ ba</strong>.
              </p>
              <div className="mt-3.5 grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                {[
                  "Quyền xem & trích xuất hồ sơ",
                  "Quyền chỉnh sửa thông tin",
                  "Quyền rút đồng ý tiếp thị",
                  "Quyền yêu cầu xóa dữ liệu",
                ].map((right) => (
                  <div
                    key={right}
                    className="flex items-center gap-2 rounded-xl border border-paper/12 bg-paper/6 px-3 py-2 font-medium text-paper/92"
                  >
                    <ShieldCheck size={14} aria-hidden="true" className="shrink-0 text-amber-300" />
                    <span>{right}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. Searchable Interactive Policy FAQ */}
      <section
        id="faq"
        aria-labelledby="faq-heading"
        className="rounded-2xl border border-paper/80 bg-surface/85 p-4 shadow-sm backdrop-blur-md sm:rounded-3xl sm:p-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-wide text-rust uppercase">
              <HelpCircle size={14} aria-hidden="true" /> Giải đáp thực tế
            </p>
            <h2 id="faq-heading" className="mt-1.5 font-display text-xl font-bold text-ink sm:text-2xl">
              Câu hỏi thường gặp về an toàn & chính sách
            </h2>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted"
            />
            <label htmlFor="policy-faq-search" className="sr-only">
              Tìm câu hỏi chính sách
            </label>
            <input
              id="policy-faq-search"
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="Tìm: hoàn cọc, thuế, video…"
              className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/90 py-2 pr-3 pl-9 text-sm text-ink"
            />
          </div>
        </div>

        <div className="mt-5 divide-y divide-ink/10 rounded-2xl border border-ink/10 bg-paper/85">
          {filteredFaqs.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted">
              Không tìm thấy câu hỏi khớp từ khóa “{faqQuery}”.
            </p>
          ) : (
            filteredFaqs.map((item, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                    className="flex min-h-13 w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-semibold text-ink hover:text-rust sm:min-h-14 sm:gap-4 sm:px-5 sm:py-4 sm:text-[15px]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      size={18}
                      aria-hidden="true"
                      className={`shrink-0 text-muted transition-transform duration-200 ${
                        isOpen ? "rotate-180 text-rust" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-xs leading-relaxed text-muted sm:px-5 sm:pb-5 sm:text-sm">{item.a}</div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
