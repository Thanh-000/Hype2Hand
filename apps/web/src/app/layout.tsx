import type { Metadata, Viewport } from "next";
import type { CSSProperties, ReactNode } from "react";
import {
  Be_Vietnam_Pro,
  Bricolage_Grotesque,
  JetBrains_Mono,
} from "next/font/google";
import { AuthProvider } from "@/lib/auth";
import { CartProvider } from "@/lib/cart";
import { LocaleProvider } from "@/lib/i18n";
import { ThemeProvider } from "@/lib/theme";
import { StoreShell } from "@/components/SiteChrome";
import "./styles.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: true,
  variable: "--font-be-vietnam",
});

const bricolageGrotesque = Bricolage_Grotesque({
  subsets: ["latin", "vietnamese"],
  weight: ["600", "700"],
  display: "swap",
  preload: true,
  variable: "--font-bricolage",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600"],
  display: "swap",
  preload: false,
  variable: "--font-jetbrains",
});

const FONT_THEME_VARS = {
  "--font-sans":
    "var(--font-be-vietnam), 'Be Vietnam Pro', system-ui, -apple-system, sans-serif",
  "--font-display":
    "var(--font-bricolage), 'Bricolage Grotesque', var(--font-be-vietnam), sans-serif",
  "--font-mono":
    "var(--font-jetbrains), 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace",
} as CSSProperties;

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Hype2Hand — Đồ cũ kiểm định, Blindbox và Đấu giá C2C",
    template: "%s · Hype2Hand",
  },
  description:
    "Nền tảng mua bán đồ cũ đã kiểm định 12 bước tại Việt Nam: Blindbox tuyển chọn công khai tỷ lệ và sàn đấu giá C2C bảo vệ bằng Escrow 48 giờ.",
  icons: {
    icon: [{ url: "/favicon.svg?v=2", type: "image/svg+xml" }],
    shortcut: [{ url: "/favicon.svg?v=2", type: "image/svg+xml" }],
    apple: [{ url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" }],
  },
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
    <html
      lang="vi"
      suppressHydrationWarning
      className={`${beVietnamPro.variable} ${bricolageGrotesque.variable} ${jetbrainsMono.variable}`}
      style={FONT_THEME_VARS}
    >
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
