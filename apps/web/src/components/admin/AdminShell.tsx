"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Activity,
  ArrowLeft,
  Boxes,
  ChevronRight,
  ClipboardCheck,
  Crown,
  Eye,
  EyeOff,
  Gavel,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MoonStar,
  PackageCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Store,
  Sun,
  Truck,
  UsersRound,
  X,
} from "lucide-react";
import { OPS_VISUALS } from "@/components/admin/adminVisuals";
import { BrandLockup, BrandMark } from "@/components/BrandMark";
import { loginAccount, setStoredToken } from "@/lib/api";
import type { AuthUser } from "@/lib/auth";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

export type StaffRoleProfile = "ADMIN" | "SHOP_OPERATOR" | "MODERATOR";

export type AdminWorkspaceId =
  | "overview"
  | "orders"
  | "moderation"
  | "inventory"
  | "auctions"
  | "governance";

export function resolveStaffRoleProfile(roles: string[]): StaffRoleProfile | null {
  if (roles.includes("ADMIN")) return "ADMIN";
  if (roles.includes("SHOP_OPERATOR")) return "SHOP_OPERATOR";
  if (roles.includes("MODERATOR")) return "MODERATOR";
  return null;
}

export function getAllowedWorkspaces(profile: StaffRoleProfile): AdminWorkspaceId[] {
  if (profile === "ADMIN") {
    return ["overview", "orders", "moderation", "inventory", "auctions", "governance"];
  }
  if (profile === "SHOP_OPERATOR") {
    return ["overview", "orders", "inventory", "auctions"];
  }
  return ["overview", "moderation", "auctions"];
}

interface WorkspaceMeta {
  id: AdminWorkspaceId;
  label: string;
  subtitle: string;
  Icon: typeof LayoutDashboard;
  readOnlyTag?: boolean;
}

export function getWorkspaceCatalog(profile: StaffRoleProfile): WorkspaceMeta[] {
  const allowed = new Set(getAllowedWorkspaces(profile));
  const catalog: WorkspaceMeta[] = [
    {
      id: "overview",
      label:
        profile === "ADMIN"
          ? "Tổng quan điều hành"
          : profile === "SHOP_OPERATOR"
            ? "Tổng quan Vận hành Kho"
            : "Tổng quan Kiểm duyệt",
      subtitle:
        profile === "ADMIN"
          ? "Chỉ số doanh thu 3 kênh, kiểm định chất lượng và sức khỏe hệ thống"
          : profile === "SHOP_OPERATOR"
            ? "Điều phối giao vận SLA 24h, tồn kho Blindbox và năng lực xuất kho"
            : "Chất lượng sản phẩm toàn sàn, tiến độ kiểm duyệt C2C và cộng đồng",
      Icon: LayoutDashboard,
    },
    {
      id: "orders",
      label: profile === "ADMIN" ? "Đơn hàng & Giao vận" : "Đơn hàng & Tạo vận đơn",
      subtitle: "Xử lý đơn Blindbox B2C, đơn Sàn đồ cũ C2C và tạo vận đơn đối tác",
      Icon: Truck,
    },
    {
      id: "moderation",
      label: profile === "ADMIN" ? "Kiểm duyệt C2C" : "Hàng đợi Kiểm duyệt C2C",
      subtitle: "Thẩm định tin đăng theo quy trình 12 bước và lưu nhật ký kiểm toán",
      Icon: ShieldAlert,
    },
    {
      id: "inventory",
      label: profile === "ADMIN" ? "Kho & SKU Blindbox" : "Quản trị Tồn kho SKU",
      subtitle: "Cập nhật tồn kho Blindbox tức thì và phân bổ danh mục đồ cũ",
      Icon: Boxes,
    },
    {
      id: "auctions",
      label:
        profile === "SHOP_OPERATOR"
          ? "Lịch phiên Đấu giá"
          : profile === "MODERATOR"
            ? "Đấu giá & Tạp chí"
            : "Giám sát Đấu giá",
      subtitle:
        profile === "SHOP_OPERATOR"
          ? "Chế độ chỉ xem · Theo dõi 5 phòng đấu giá để chuẩn bị đóng gói sau phiên"
          : profile === "MODERATOR"
            ? "Giám sát tuân thủ 5 phòng đấu giá và chỉ số tương tác Tạp chí H²H"
            : "Theo dõi trực tiếp 5 phòng đấu giá, 20 lô hàng và cọc tham gia",
      Icon: Gavel,
      readOnlyTag: profile === "SHOP_OPERATOR",
    },
    {
      id: "governance",
      label: "Nhân sự & Kiểm toán",
      subtitle: "Danh bạ phân quyền RBAC và nhật ký kiểm toán bất biến hệ thống",
      Icon: UsersRound,
    },
  ];
  return catalog.filter((item) => allowed.has(item.id));
}

interface RoleIdentitySpec {
  code: StaffRoleProfile;
  title: string;
  scopeSummary: string;
  thumb: string;
  thumbAlt: string;
  Icon: typeof Crown;
}

const ROLE_SPECS: Record<StaffRoleProfile, RoleIdentitySpec> = {
  ADMIN: {
    code: "ADMIN",
    title: "Quản trị Điều hành",
    scopeSummary: "Toàn quyền 6 phân khu điều hành",
    thumb: OPS_VISUALS.adminCommand,
    thumbAlt: "Biểu tượng 3D khối lăng trụ điều hành trung tâm Hype2Hand",
    Icon: Crown,
  },
  SHOP_OPERATOR: {
    code: "SHOP_OPERATOR",
    title: "Vận hành Kho & Giao vận",
    scopeSummary: "Đơn hàng · Vận đơn · Kho SKU",
    thumb: OPS_VISUALS.warehouseDispatch,
    thumbAlt: "Biểu tượng 3D hộp Blindbox niêm phong và máy quét kho vận",
    Icon: PackageCheck,
  },
  MODERATOR: {
    code: "MODERATOR",
    title: "Kiểm duyệt & Chất lượng",
    scopeSummary: "Duyệt tin C2C · Đấu giá · Tạp chí",
    thumb: OPS_VISUALS.moderationAtelier,
    thumbAlt: "Biểu tượng 3D kính lúp quang học UV xưởng kiểm định 12 bước",
    Icon: ClipboardCheck,
  },
};

function ThemeAndLocaleControls({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
      <div
        role="group"
        data-no-translate="true"
        aria-label={t(
          "Chọn ngôn ngữ Tiếng Việt hoặc Tiếng Anh",
          "Switch language between Vietnamese and English"
        )}
        className={`inline-flex items-center rounded-full border border-ink/15 bg-surface/85 p-0.5 text-xs font-semibold shadow-xs backdrop-blur-md ${
          compact ? "h-8 sm:h-10" : "h-9 sm:h-10"
        }`}
      >
        <button
          type="button"
          onClick={() => setLocale("vi")}
          aria-pressed={locale === "vi"}
          className={`h2h-btn inline-flex items-center rounded-full font-mono font-bold tracking-wide ${
            compact
              ? "h-7 px-1.5 text-[10px] sm:h-8 sm:px-2 sm:text-[11px]"
              : "h-7 px-2 text-[10px] sm:h-8 sm:px-2.5 sm:text-[11px]"
          } ${
            locale === "vi"
              ? "bg-ink text-paper shadow-xs"
              : "text-muted hover:text-ink"
          }`}
        >
          VI
        </button>
        <button
          type="button"
          onClick={() => setLocale("en")}
          aria-pressed={locale === "en"}
          className={`h2h-btn inline-flex items-center rounded-full font-mono font-bold tracking-wide ${
            compact
              ? "h-7 px-1.5 text-[10px] sm:h-8 sm:px-2 sm:text-[11px]"
              : "h-7 px-2 text-[10px] sm:h-8 sm:px-2.5 sm:text-[11px]"
          } ${
            locale === "en"
              ? "bg-ink text-paper shadow-xs"
              : "text-muted hover:text-ink"
          }`}
        >
          EN
        </button>
      </div>

      <button
        type="button"
        data-no-translate="true"
        onClick={toggleTheme}
        aria-pressed={theme === "dark"}
        aria-label={
          theme === "dark"
            ? t("Chuyển sang giao diện Sáng", "Switch to Light Mode")
            : t("Chuyển sang giao diện Đêm sao Tối", "Switch to Starry Night Dark Mode")
        }
        title={
          theme === "dark"
            ? t("Chế độ Sáng (Hoàng hôn Hologram)", "Light Mode (Sunset Hologram)")
            : t("Chế độ Tối (Đêm sao Tím Xanh)", "Dark Mode (Starry Violet-Blue)")
        }
        className={`h2h-btn grid shrink-0 place-items-center rounded-full border shadow-xs backdrop-blur-md ${
          compact ? "size-8 sm:size-10" : "size-9 sm:size-10"
        } ${
          theme === "dark"
            ? "border-indigo-300/35 bg-indigo-500/20 text-sky-200 hover:border-sky-300/60 hover:bg-indigo-500/30"
            : "border-ink/15 bg-surface/85 text-ink hover:border-rust/45 hover:bg-sand"
        }`}
      >
        {theme === "dark" ? (
          <Sun size={15} aria-hidden="true" className="text-amber-300 sm:size-[17px]" />
        ) : (
          <MoonStar size={15} aria-hidden="true" className="text-indigo-600 sm:size-[17px]" />
        )}
      </button>
    </div>
  );
}

/* ========================================================================== */
/* Branded Enterprise Ops Shell (Sidebar + Top Command Header + Mobile Drawer)*/
/* ========================================================================== */

interface AdminShellProps {
  roleProfile: StaffRoleProfile;
  user: AuthUser;
  activeWorkspace: AdminWorkspaceId;
  onSelectWorkspace: (id: AdminWorkspaceId) => void;
  badges?: Partial<Record<AdminWorkspaceId, number>>;
  loading?: boolean;
  lastSyncedAt?: Date | null;
  onRefresh: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function AdminShell({
  roleProfile,
  user,
  activeWorkspace,
  onSelectWorkspace,
  badges = {},
  loading = false,
  lastSyncedAt = null,
  onRefresh,
  onLogout,
  children,
}: AdminShellProps) {
  const { theme } = useTheme();
  const { locale } = useLocale();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const workspaces = getWorkspaceCatalog(roleProfile);
  const currentMeta =
    workspaces.find((w) => w.id === activeWorkspace) ?? workspaces[0];
  const roleSpec = ROLE_SPECS[roleProfile];
  const RoleIcon = roleSpec.Icon;

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const roleBadgeClass =
    roleProfile === "ADMIN"
      ? "border-rust/30 bg-rust/12 text-rust"
      : roleProfile === "SHOP_OPERATOR"
        ? "border-verified/30 bg-verified-soft text-verified-ink"
        : theme === "dark"
          ? "border-sky-400/35 bg-sky-500/18 text-sky-200"
          : "border-sky-700/25 bg-sky-100/80 text-sky-900";

  const syncTimeLabel = lastSyncedAt
    ? lastSyncedAt.toLocaleTimeString(locale === "en" ? "en-US" : "vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      {/* Brand Lockup + OPS CENTER Header */}
      <div className="border-b border-ink/10 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg focus-visible:outline-2"
          >
            <BrandLockup />
          </Link>
          {isMobile && (
            <button
              type="button"
              aria-label="Đóng thanh điều hướng"
              onClick={() => setDrawerOpen(false)}
              className="h2h-btn grid size-10 shrink-0 place-items-center rounded-lg border border-ink/15 bg-paper text-ink hover:bg-sand"
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-ink/10 bg-sand/70 px-3 py-1.5">
          <span
            data-no-translate="true"
            className="font-mono text-[11px] font-bold tracking-[0.14em] text-rust uppercase"
          >
            OPS CENTER
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-verified-ink">
            <span className="relative flex size-2" aria-hidden="true">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-verified opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex size-2 rounded-full bg-verified" />
            </span>
            Hoạt động ổn định
          </span>
        </div>
      </div>

      {/* Role Identity Card with 3D Studio Role Medallion */}
      <div className="border-b border-ink/10 px-4 py-3.5">
        <div className="rounded-xl border border-ink/12 bg-paper/75 p-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-ink/15 bg-[#121622] shadow-xs">
              <Image
                src={roleSpec.thumb}
                alt={roleSpec.thumbAlt}
                fill
                sizes="44px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {user.display_name}
              </p>
              <p className="truncate font-mono text-[11px] text-muted">
                {user.email}
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-semibold ${roleBadgeClass}`}
            >
              <RoleIcon size={13} aria-hidden="true" />
              <span>{roleSpec.title}</span>
            </span>
            <span
              data-no-translate="true"
              className="font-mono text-[10px] font-bold tracking-wider text-muted"
            >
              {roleSpec.code}
            </span>
          </div>

          <p className="mt-2 text-[11px] leading-snug text-muted">
            {roleSpec.scopeSummary}
          </p>
        </div>
      </div>

      {/* Role-Tailored Workspace Navigation */}
      <nav
        aria-label="Phân khu vận hành nội bộ"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
      >
        <p className="px-2.5 pb-1.5 font-mono text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
          Phân khu được cấp quyền
        </p>
        {workspaces.map((item) => {
          const Icon = item.Icon;
          const active = item.id === activeWorkspace;
          const badgeCount = badges[item.id];
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => {
                onSelectWorkspace(item.id);
                setDrawerOpen(false);
              }}
              className={`h2h-btn group flex min-h-11 w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium ${
                active
                  ? "bg-ink text-paper shadow-sm"
                  : "text-ink/85 hover:bg-sand/85 hover:text-ink"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <Icon
                  size={17}
                  aria-hidden="true"
                  className={
                    active
                      ? "shrink-0 text-live"
                      : "shrink-0 text-muted group-hover:text-rust"
                  }
                />
                <span className="truncate">{item.label}</span>
              </span>

              <span className="flex shrink-0 items-center gap-1.5">
                {item.readOnlyTag && (
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-paper/15 text-paper/90"
                        : "bg-sand text-muted"
                    }`}
                  >
                    Chỉ xem
                  </span>
                )}
                {typeof badgeCount === "number" && badgeCount > 0 && (
                  <span
                    className={`min-w-6 rounded-full px-2 py-0.5 text-center font-mono text-[11px] font-semibold tabular-nums ${
                      active
                        ? "bg-paper/20 text-paper"
                        : item.id === "moderation" || item.id === "inventory"
                          ? "bg-rust/15 text-rust"
                          : "bg-sand text-ink"
                    }`}
                  >
                    {badgeCount}
                  </span>
                )}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Sidebar Footer Quick Links */}
      <div className="border-t border-ink/10 px-3 py-3">
        <div className="space-y-1">
          <Link
            href="/"
            className="flex min-h-10 items-center justify-between rounded-xl px-3 text-xs font-medium text-ink/85 transition-colors hover:bg-sand hover:text-rust"
          >
            <span className="inline-flex items-center gap-2">
              <Store size={15} aria-hidden="true" />
              <span>Về cửa hàng</span>
            </span>
            <ChevronRight size={14} aria-hidden="true" className="text-muted" />
          </Link>
          <Link
            href="/policies"
            className="flex min-h-10 items-center justify-between rounded-xl px-3 text-xs font-medium text-ink/85 transition-colors hover:bg-sand hover:text-rust"
          >
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Trung tâm Chính sách</span>
            </span>
            <ChevronRight size={14} aria-hidden="true" className="text-muted" />
          </Link>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-dvh w-full">
      {/* Desktop Left Sidebar Rail (264px) */}
      <aside
        aria-label="Thanh điều hướng quản trị"
        className="hidden w-[264px] shrink-0 border-r border-ink/12 bg-surface/82 backdrop-blur-xl lg:sticky lg:top-0 lg:block lg:h-dvh"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex bg-ink/55 backdrop-blur-[2px] lg:hidden"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDrawerOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu điều hướng quản trị"
            className="h-full w-[284px] max-w-[85vw] border-r border-ink/15 bg-surface shadow-2xl"
          >
            {renderSidebarContent(true)}
          </div>
        </div>
      )}

      {/* Main Command Workspace Canvas */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Sticky Top Command Header */}
        <header className="sticky top-0 z-30 border-b border-ink/10 bg-surface/78 backdrop-blur-xl">
          <div className="mx-auto flex min-h-14 max-w-[1440px] items-center justify-between gap-1.5 px-2.5 py-2 sm:min-h-16 sm:gap-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                aria-label="Mở menu điều hướng quản trị"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="h2h-btn grid size-8 shrink-0 place-items-center rounded-lg border border-ink/15 bg-paper/85 text-ink hover:bg-sand sm:size-10 sm:rounded-xl lg:hidden"
              >
                <Menu size={17} aria-hidden="true" className="sm:size-[18px]" />
              </button>

              <Link
                href="/"
                aria-label="Hype2Hand"
                className="hidden shrink-0 min-[400px]:inline-flex lg:hidden"
              >
                <BrandMark size="sm" />
              </Link>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate font-display text-sm font-semibold tracking-tight text-ink min-[360px]:text-[15px] sm:text-xl">
                    {currentMeta.label}
                  </h1>
                  <span className="hidden items-center gap-1 rounded-full border border-ink/12 bg-sand/80 px-2 py-0.5 font-mono text-[11px] font-medium text-muted md:inline-flex tabular-nums">
                    <Activity size={12} aria-hidden="true" className="text-verified" />
                    <span>Đồng bộ</span>
                    <span>{syncTimeLabel}</span>
                  </span>
                </div>
                <p className="hidden truncate text-xs text-muted xl:block">
                  {currentMeta.subtitle}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Làm mới dữ liệu"
                className="h2h-btn inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-ink/15 bg-paper/85 px-2 text-xs font-semibold text-ink hover:border-rust/40 hover:bg-sand disabled:opacity-55 sm:h-10 sm:rounded-xl sm:px-3.5 sm:text-sm"
              >
                <RefreshCw
                  size={14}
                  aria-hidden="true"
                  className={loading ? "animate-spin text-rust" : "text-rust"}
                />
                <span className="hidden sm:inline">
                  {loading ? "Đang tải…" : "Làm mới"}
                </span>
              </button>

              <ThemeAndLocaleControls compact />

              <button
                type="button"
                onClick={onLogout}
                aria-label="Đăng xuất"
                className="h2h-btn inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-danger/25 bg-danger-soft/75 px-2 text-xs font-semibold text-danger hover:bg-danger-soft sm:h-10 sm:rounded-xl sm:px-3.5 sm:text-sm"
              >
                <LogOut size={14} aria-hidden="true" />
                <span className="hidden md:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Content Area */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-2.5 py-4 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Executive Staff Sign-In Gate (Editorial Studio Split Showcase)             */
/* ========================================================================== */

const DEMO_STAFF_ACCOUNTS: Array<{
  role: StaffRoleProfile;
  title: string;
  scope: string;
  email: string;
  password: string;
  thumb: string;
  thumbAlt: string;
}> = [
  {
    role: "ADMIN",
    title: "Quản trị Điều hành",
    scope: "Toàn quyền 6 phân khu & Kiểm toán",
    email: "admin@hype2hand.test",
    password: "Admin@12345",
    thumb: OPS_VISUALS.adminCommand,
    thumbAlt: "Minh họa 3D trung tâm điều hành Admin",
  },
  {
    role: "SHOP_OPERATOR",
    title: "Vận hành Kho & Giao vận",
    scope: "Đơn hàng, Vận đơn & Tồn kho SKU",
    email: "operator@hype2hand.test",
    password: "Operator@12345",
    thumb: OPS_VISUALS.warehouseDispatch,
    thumbAlt: "Minh họa 3D kho Blindbox và vận đơn",
  },
  {
    role: "MODERATOR",
    title: "Kiểm duyệt & Chất lượng",
    scope: "Duyệt tin C2C, Đấu giá & Tạp chí",
    email: "moderator@hype2hand.test",
    password: "Moderator@12345",
    thumb: OPS_VISUALS.moderationAtelier,
    thumbAlt: "Minh họa 3D xưởng kiểm định 12 bước",
  },
];

export function AdminLoginGate({
  onSignedIn,
}: {
  onSignedIn: () => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState<StaffRoleProfile | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submitBtnRef = useRef<HTMLButtonElement>(null);

  const handleQuickFill = (account: (typeof DEMO_STAFF_ACCOUNTS)[number]) => {
    setEmail(account.email);
    setPassword(account.password);
    setSelectedDemo(account.role);
    setError("");
    submitBtnRef.current?.focus();
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError("Vui lòng nhập địa chỉ email nhân sự hợp lệ.");
      return;
    }
    if (password.length < 8) {
      setError("Mật khẩu nhân sự cần tối thiểu 8 ký tự.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const payload = await loginAccount({ email: cleanEmail, password });
      setStoredToken(payload.access_token);
      await onSignedIn();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không thể đăng nhập vào cổng vận hành."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col justify-center px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
      {/* Top Utility Bar */}
      <div className="mb-4 flex items-center justify-between gap-2 sm:mb-5 sm:gap-3">
        <Link
          href="/"
          className="h2h-btn inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-ink/15 bg-surface/80 px-2.5 text-xs font-medium text-ink backdrop-blur-md hover:border-rust/45 hover:text-rust sm:min-h-10 sm:gap-2 sm:px-3.5 sm:text-sm"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <span>Quay về cửa hàng</span>
        </Link>
        <ThemeAndLocaleControls compact />
      </div>

      {/* Editorial Studio Split Showcase */}
      <div className="overflow-hidden rounded-2xl border border-ink/15 bg-surface/88 shadow-[0_28px_70px_-24px_rgba(20,24,36,0.34)] backdrop-blur-xl sm:rounded-3xl">
        <div className="grid lg:grid-cols-[1.12fr_0.88fr]">
          {/* Left Panel: Obsidian Architectural 3D Studio Showcase + 3 Role Cards */}
          <div className="h2h-obsidian flex min-w-0 flex-col justify-between bg-[#151824] p-4 text-paper sm:p-8">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <BrandLockup inverted />
                <span
                  data-no-translate="true"
                  className="inline-flex items-center gap-1.5 rounded-full border border-paper/20 bg-paper/10 px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] text-live"
                >
                  <Lock size={12} aria-hidden="true" />
                  OPS CENTER
                </span>
              </div>

              {/* Architectural 16:9 Studio Diorama Frame */}
              <div className="relative mt-5 aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/12 bg-[#0F121C] shadow-lg">
                <Image
                  src={OPS_VISUALS.loginStudio}
                  alt="Mô hình kiến trúc 3D Trung tâm Vận hành Hype2Hand"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 560px"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#11141F]/90 via-[#11141F]/35 to-transparent"
                />
                <div className="absolute right-3 bottom-2.5 left-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full border border-white/15 bg-black/55 px-2.5 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-white/90 backdrop-blur-md">
                    H²H STUDIO ARCHIVE
                  </span>
                  <span className="rounded-full border border-emerald-400/35 bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-200 backdrop-blur-md">
                    RBAC · 3 VAI TRÒ
                  </span>
                </div>
              </div>
            </div>

            {/* 3 One-Click Role Demo Quick-Fill Cards with Miniature 3D Art */}
            <div className="mt-5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-mono text-[11px] font-bold tracking-[0.14em] text-live uppercase">
                  Truy cập nhanh 3 vai trò RBAC
                </p>
                <span className="text-[11px] text-paper/65">
                  Điền nhanh tài khoản đánh giá
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {DEMO_STAFF_ACCOUNTS.map((acct) => {
                  const isSelected = selectedDemo === acct.role;
                  const chipCls =
                    acct.role === "ADMIN"
                      ? "border-amber-400/35 bg-amber-500/18 text-amber-200"
                      : acct.role === "SHOP_OPERATOR"
                        ? "border-emerald-400/35 bg-emerald-500/18 text-emerald-200"
                        : "border-sky-400/35 bg-sky-500/18 text-sky-200";

                  return (
                    <button
                      key={acct.role}
                      type="button"
                      onClick={() => handleQuickFill(acct)}
                      className={`h2h-btn flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition-all ${
                        isSelected
                          ? "border-live bg-paper/15 shadow-sm ring-2 ring-live/30"
                          : "border-paper/15 bg-paper/8 hover:border-paper/30 hover:bg-paper/12"
                      }`}
                    >
                      <div className="relative size-11 shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#0E111B]">
                        <Image
                          src={acct.thumb}
                          alt={acct.thumbAlt}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      </div>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="text-sm font-semibold text-white">
                            {acct.title}
                          </span>
                          <span
                            data-no-translate="true"
                            className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${chipCls}`}
                          >
                            {acct.role}
                          </span>
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[11px] text-white/70">
                          {acct.email}
                        </span>
                        <span className="mt-0.5 block truncate text-[11px] text-white/55">
                          {acct.scope}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Panel: Calm Frosted Staff Sign-In Form */}
          <div className="flex min-w-0 flex-col justify-center p-4 sm:p-8 lg:p-10">
            <p className="font-mono text-[11px] font-bold tracking-[0.14em] text-rust uppercase">
              Xác thực phân quyền nội bộ
            </p>
            <h1 className="mt-2 font-display text-xl font-semibold tracking-tight text-ink sm:text-3xl">
              Cổng Điều hành Vận hành Hype2Hand
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Đăng nhập bằng tài khoản nhân sự được cấp quyền để điều phối đơn hàng 3 kênh, kiểm soát tồn kho Blindbox, thẩm định 12 bước và tra cứu nhật ký kiểm toán.
            </p>

            {selectedDemo && (
              <p
                role="status"
                className="mt-5 rounded-xl border border-verified/30 bg-verified-soft px-3.5 py-2.5 text-xs font-medium text-verified-ink"
              >
                Đã điền sẵn thông tin vai trò {selectedDemo}. Nhấn Đăng nhập cổng vận hành để truy cập.
              </p>
            )}

            <form className="mt-5 space-y-4" noValidate onSubmit={handleSubmit}>
              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-danger/30 bg-danger-soft px-3.5 py-2.5 text-sm font-medium text-danger"
                >
                  {error}
                </div>
              )}

              <div>
                <label
                  htmlFor="ops-login-email"
                  className="block text-sm font-medium text-ink"
                >
                  Email nhân sự
                </label>
                <input
                  id="ops-login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setSelectedDemo(null);
                  }}
                  placeholder="admin@hype2hand.test"
                  className="mt-1.5 block min-h-12 w-full rounded-xl border border-ink/20 bg-surface/95 px-3.5 font-mono text-sm text-ink placeholder:font-sans placeholder:text-muted/70"
                />
              </div>

              <div>
                <label
                  htmlFor="ops-login-password"
                  className="block text-sm font-medium text-ink"
                >
                  Mật khẩu
                </label>
                <div className="relative mt-1.5">
                  <input
                    id="ops-login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Nhập mật khẩu truy cập"
                    className="block min-h-12 w-full rounded-xl border border-ink/20 bg-surface/95 py-2 pr-12 pl-3.5 font-mono text-sm text-ink placeholder:font-sans placeholder:text-muted/70"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-muted hover:bg-sand hover:text-ink"
                  >
                    {showPassword ? (
                      <EyeOff size={17} aria-hidden="true" />
                    ) : (
                      <Eye size={17} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <button
                ref={submitBtnRef}
                type="submit"
                disabled={busy}
                className="h2h-btn inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-rust px-5 text-sm font-semibold text-white hover:bg-rust-hover disabled:cursor-not-allowed disabled:opacity-55"
              >
                <ShieldCheck size={17} aria-hidden="true" />
                <span>{busy ? "Đang xác thực quyền…" : "Đăng nhập cổng vận hành"}</span>
              </button>
            </form>

            <div className="mt-6 border-t border-ink/10 pt-4 text-xs text-muted">
              <p>
                Phiên làm việc được bảo vệ theo chuẩn phân quyền máy chủ RBAC và lưu vết kiểm toán bất biến.
              </p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

/* ========================================================================== */
/* Unauthorized Role Gate (Logged-in Buyer / Seller without Staff RBAC)       */
/* ========================================================================== */

export function AdminAccessDeniedGate({
  user,
  onLogout,
}: {
  user: AuthUser;
  onLogout: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center px-4 py-12">
      <div className="mb-4 flex justify-end">
        <ThemeAndLocaleControls />
      </div>
      <div className="h2h-glass-surface rounded-2xl border border-ink/12 p-5 shadow-xl sm:rounded-3xl sm:p-7">
        <BrandLockup />
        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-soft px-3 py-1 text-xs font-semibold text-danger">
          <Lock size={13} aria-hidden="true" />
          <span>Giới hạn truy cập RBAC</span>
        </div>
        <h1 className="mt-3 font-display text-xl font-semibold text-ink sm:text-2xl">
          Không đủ quyền vận hành nội bộ
        </h1>
        <p className="mt-2 break-words text-sm leading-relaxed text-muted">
          Tài khoản <strong className="text-ink">{user.display_name}</strong> (<span className="break-all">{user.email}</span>) hiện chỉ có vai trò người dùng phổ thông và chưa được cấp quyền ADMIN, SHOP_OPERATOR hoặc MODERATOR.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onLogout}
            className="h2h-btn inline-flex min-h-11 items-center gap-2 rounded-xl bg-rust px-4 text-sm font-semibold text-white hover:bg-rust-hover"
          >
            <LogOut size={15} aria-hidden="true" />
            <span>Đăng xuất để đổi tài khoản</span>
          </button>
          <Link
            href="/"
            className="h2h-btn inline-flex min-h-11 items-center gap-2 rounded-xl border border-ink/15 bg-surface px-4 text-sm font-semibold text-ink hover:bg-sand"
          >
            <Store size={15} aria-hidden="true" />
            <span>Về cửa hàng</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
