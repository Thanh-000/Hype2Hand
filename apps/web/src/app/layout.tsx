import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { LocaleProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { StoreShell } from "@/components/SiteChrome";
import "./styles.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://ecommerce-seven-tau-47.vercel.app"),
  title: {
    default: "Hype2Hand — Đồ cũ kiểm định, Blindbox và Đấu giá C2C",
    template: "%s · Hype2Hand",
  },
  description:
    "Nền tảng mua bán đồ cũ đã kiểm định 12 bước tại Việt Nam: Blindbox tuyển chọn công khai tỷ lệ và sàn đấu giá C2C bảo vệ bằng Escrow 48 giờ.",
  icons: { icon: "/favicon.svg" },
  openGraph: {
    type: "website",
    locale: "vi_VN",
    title: "Hype2Hand — Đồ cũ kiểm định, Blindbox và Đấu giá C2C",
    description:
      "Blindbox đồ cũ tuyển chọn công khai tỷ lệ, sàn đồ cũ xác thực và phòng đấu giá C2C bảo vệ thanh toán Escrow 48 giờ.",
    images: [{ url: "/h2h-hero.png", width: 1200, height: 900, alt: "Hype2Hand Blindbox và áo khoác vintage kiểm định" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Hype2Hand — Đồ cũ kiểm định & Đấu giá minh bạch",
    description: "Kiểm định 12 bước, Escrow 48 giờ và hoàn tiền lỗi ẩn trong 7 ngày.",
    images: ["/h2h-hero.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body>
        <a href="#main-content" className="skip-link">
          Chuyển đến nội dung chính
        </a>
        <ThemeProvider>
          <LocaleProvider>
            <AuthProvider>
              <CartProvider>
                <StoreShell>{children}</StoreShell>
              </CartProvider>
            </AuthProvider>
          </LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
