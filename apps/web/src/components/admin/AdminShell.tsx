"use client";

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
  Icon: typeof Crown;
}

const ROLE_SPECS: Record<StaffRoleProfile, RoleIdentitySpec> = {
  ADMIN: {
    code: "ADMIN",
    title: "Quản trị Điều hành",
    scopeSummary: "Toàn quyền 6 phân khu điều hành",
    Icon: Crown,
  },
  SHOP_OPERATOR: {
    code: "SHOP_OPERATOR",
    title: "Vận hành Kho & Giao vận",
    scopeSummary: "Đơn hàng · Vận đơn · Kho SKU",
    Icon: PackageCheck,
  },
  MODERATOR: {
    code: "MODERATOR",
    title: "Kiểm duyệt & Chất lượng",
    scopeSummary: "Duyệt tin C2C · Đấu giá · Tạp chí",
    Icon: ClipboardCheck,
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "H2";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ThemeAndLocaleControls({ compact = false }: { compact?: boolean }) {
  const { locale, setLocale, t } = useLocale();
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="flex items-center gap-1.5">
      <div
        role="group"
        data-no-translate="true"
        aria-label={t(
          "Chọn ngôn ngữ Tiếng Việt hoặc Tiếng Anh",
          "Switch language between Vietnamese and English"
        )}
        className="inline-flex h-10 items-center rounded-full border border-ink/15 bg-surface/85 p-0.5 text-xs font-semibold shadow-xs backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => setLocale("vi")}
          aria-pressed={locale === "vi"}
          className={`h2h-btn inline-flex h-8 items-center rounded-full font-mono text-[11px] font-bold tracking-wide ${
            compact ? "px-2" : "px-2.5"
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
          className={`h2h-btn inline-flex h-8 items-center rounded-full font-mono text-[11px] font-bold tracking-wide ${
            compact ? "px-2" : "px-2.5"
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
        className={`h2h-btn grid size-10 shrink-0 place-items-center rounded-full border shadow-xs backdrop-blur-md ${
          theme === "dark"
            ? "border-indigo-300/35 bg-indigo-500/20 text-sky-200 hover:border-sky-300/60 hover:bg-indigo-500/30"
            : "border-ink/15 bg-surface/85 text-ink hover:border-rust/45 hover:bg-sand"
        }`}
      >
        {theme === "dark" ? (
          <Sun size={17} aria-hidden="true" className="text-amber-300" />
        ) : (
          <MoonStar size={17} aria-hidden="true" className="text-indigo-600" />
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

  const avatarAccentClass =
    roleProfile === "ADMIN"
      ? "bg-rust text-white"
      : roleProfile === "SHOP_OPERATOR"
        ? "bg-verified text-paper"
        : theme === "dark"
          ? "bg-sky-500 text-slate-950"
          : "bg-sky-700 text-white";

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

      {/* Role Identity Card */}
      <div className="border-b border-ink/10 px-4 py-3.5">
        <div className="rounded-xl border border-ink/12 bg-paper/75 p-3 shadow-2xs">
          <div className="flex items-center gap-2.5">
            <div
              aria-hidden="true"
              className={`grid size-10 shrink-0 place-items-center rounded-xl font-mono text-xs font-bold shadow-xs ${avatarAccentClass}`}
            >
              {getInitials(user.display_name)}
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
          <div className="mx-auto flex min-h-16 max-w-[1440px] items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                aria-label="Mở menu điều hướng quản trị"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen(true)}
                className="h2h-btn grid size-10 shrink-0 place-items-center rounded-xl border border-ink/15 bg-paper/85 text-ink hover:bg-sand lg:hidden"
              >
                <Menu size={18} aria-hidden="true" />
              </button>

              <Link
                href="/"
                aria-label="Hype2Hand"
                className="shrink-0 lg:hidden"
              >
                <BrandMark size="sm" />
              </Link>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="truncate font-display text-base font-semibold tracking-tight text-ink sm:text-xl">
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

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                aria-label="Làm mới dữ liệu"
                className="h2h-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-ink/15 bg-paper/85 px-2.5 text-xs font-semibold text-ink hover:border-rust/40 hover:bg-sand disabled:opacity-55 sm:px-3.5 sm:text-sm"
              >
                <RefreshCw
                  size={15}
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
                className="h2h-btn inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-danger/25 bg-danger-soft/75 px-2.5 text-xs font-semibold text-danger hover:bg-danger-soft sm:px-3.5 sm:text-sm"
              >
                <LogOut size={15} aria-hidden="true" />
                <span className="hidden md:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
        </header>

        {/* Workspace Content Area */}
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-3 py-5 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

/* ========================================================================== */
/* Executive Staff Sign-In Gate (Unauthenticated State)                       */
/* ========================================================================== */

const DEMO_STAFF_ACCOUNTS: Array<{
  role: StaffRoleProfile;
  title: string;
  scope: string;
  email: string;
  password: string;
  Icon: typeof Crown;
}> = [
  {
    role: "ADMIN",
    title: "Quản trị Điều hành",
    scope: "Toàn quyền 6 phân khu & Kiểm toán",
    email: "admin@hype2hand.test",
    password: "Admin@12345",
    Icon: Crown,
  },
  {
    role: "SHOP_OPERATOR",
    title: "Vận hành Kho & Giao vận",
    scope: "Đơn hàng, Vận đơn & Tồn kho SKU",
    email: "operator@hype2hand.test",
    password: "Operator@12345",
    Icon: PackageCheck,
  },
  {
    role: "MODERATOR",
    title: "Kiểm duyệt & Chất lượng",
    scope: "Duyệt tin C2C, Đấu giá & Tạp chí",
    email: "moderator@hype2hand.test",
    password: "Moderator@12345",
    Icon: ClipboardCheck,
  },
];

export function AdminLoginGate({
  onSignedIn,
}: {
  onSignedIn: () => Promise<void>;
}) {
  const { theme } = useTheme();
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
    <main className="mx-auto flex min-h-dvh max-w-5xl flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Utility Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="h2h-btn inline-flex min-h-10 items-center gap-2 rounded-xl border border-ink/15 bg-surface/80 px-3.5 text-sm font-medium text-ink backdrop-blur-md hover:border-rust/45 hover:text-rust"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Quay về cửa hàng</span>
        </Link>
        <ThemeAndLocaleControls />
      </div>

      {/* Main Executive Frosted Glass Card */}
      <div className="h2h-glass-surface overflow-hidden rounded-3xl border border-ink/12 shadow-[0_24px_60px_-24px_rgba(32,36,52,0.28)]">
        <div className="grid lg:grid-cols-[1.08fr_0.92fr]">
          {/* Left Panel: Brand + Login Form */}
          <div className="p-6 sm:p-8 lg:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <BrandLockup />
              <span
                data-no-translate="true"
                className="inline-flex items-center gap-1.5 rounded-full border border-rust/25 bg-rust/12 px-3 py-1 font-mono text-[11px] font-bold tracking-[0.14em] text-rust"
              >
                <Lock size={12} aria-hidden="true" />
                OPS CENTER
              </span>
            </div>

            <h1 className="mt-6 font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
              Cổng Điều hành Vận hành Hype2Hand
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Đăng nhập bằng tài khoản phân quyền RBAC để quản trị đơn hàng 3 kênh, tồn kho Blindbox, kiểm duyệt tin đăng 12 bước và nhật ký kiểm toán.
            </p>

            <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit}>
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
          </div>

          {/* Right Panel: 3 One-Click Role Demo Quick-Fill Cards */}
          <div className="border-t border-ink/10 bg-sand/65 p-6 sm:p-8 lg:border-t-0 lg:border-l lg:p-10">
            <p className="font-mono text-[11px] font-bold tracking-[0.14em] text-rust uppercase">
              Truy cập nhanh 3 vai trò RBAC
            </p>
            <h2 className="mt-1.5 font-display text-lg font-semibold text-ink">
              Điền nhanh tài khoản đánh giá
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Chọn một vai trò bên dưới để tự động điền thông tin đăng nhập và trải nghiệm giao diện vận hành phân tách quyền hạn thực tế.
            </p>

            <div className="mt-5 space-y-3">
              {DEMO_STAFF_ACCOUNTS.map((acct) => {
                const Icon = acct.Icon;
                const isSelected = selectedDemo === acct.role;
                const badgeCls =
                  acct.role === "ADMIN"
                    ? "bg-rust/15 text-rust"
                    : acct.role === "SHOP_OPERATOR"
                      ? "bg-verified-soft text-verified-ink"
                      : theme === "dark"
                        ? "bg-sky-500/20 text-sky-200"
                        : "bg-sky-100 text-sky-900";

                return (
                  <button
                    key={acct.role}
                    type="button"
                    onClick={() => handleQuickFill(acct)}
                    className={`h2h-btn flex w-full items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? "border-rust bg-surface shadow-sm ring-2 ring-rust/20"
                        : "border-ink/12 bg-surface/85 hover:border-rust/45 hover:bg-surface"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid size-10 shrink-0 place-items-center rounded-xl ${badgeCls}`}
                    >
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-sm font-semibold text-ink">
                          {acct.title}
                        </span>
                        <span
                          data-no-translate="true"
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${badgeCls}`}
                        >
                          {acct.role}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate font-mono text-xs text-muted">
                        {acct.email}
                      </span>
                      <span className="mt-1 block text-xs text-muted">
                        {acct.scope}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {selectedDemo && (
              <p
                role="status"
                className="mt-4 rounded-xl border border-verified/30 bg-verified-soft px-3.5 py-2.5 text-xs font-medium text-verified-ink"
              >
                Đã điền sẵn thông tin vai trò {selectedDemo}. Nhấn Đăng nhập cổng vận hành để truy cập.
              </p>
            )}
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
      <div className="h2h-glass-surface rounded-3xl border border-ink/12 p-7 shadow-xl">
        <BrandLockup />
        <div className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-danger/30 bg-danger-soft px-3 py-1 text-xs font-semibold text-danger">
          <Lock size={13} aria-hidden="true" />
          <span>Giới hạn truy cập RBAC</span>
        </div>
        <h1 className="mt-3 font-display text-2xl font-semibold text-ink">
          Không đủ quyền vận hành nội bộ
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Tài khoản <strong className="text-ink">{user.display_name}</strong> ({user.email}) hiện chỉ có vai trò người dùng phổ thông và chưa được cấp quyền ADMIN, SHOP_OPERATOR hoặc MODERATOR.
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
