"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import {
  FileClock,
  KeyRound,
  Search,
  ShieldCheck,
  Store,
  UsersRound,
  Wallet,
} from "lucide-react";
import { KpiStatCard, StatusPill } from "@/components/admin/AdminCharts";
import {
  AUDIT_ACTION_LABELS,
  ROLE_LABELS,
  formatShortDateTime,
} from "@/components/admin/adminLabels";
import { OPS_VISUALS } from "@/components/admin/adminVisuals";
import { GlassSelect, type GlassSelectOption } from "@/components/ui/GlassSelect";
import { formatMoney } from "@/lib/format";
import { useLocale } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";
import type {
  AdminAuditEventItem,
  AdminUserItem,
  AdminUserListResponse,
} from "@/lib/types";

interface GovernancePanelProps {
  usersResponse: AdminUserListResponse | null;
  auditEvents: AdminAuditEventItem[];
  auditTotal: number;
  roleFilter: string;
  userSearch: string;
  actionFilter: string;
  onChangeRoleFilter: (role: string) => void;
  onChangeUserSearch: (q: string) => void;
  onChangeActionFilter: (code: string) => void;
}

const ROLE_FILTER_OPTIONS: GlassSelectOption<string>[] = [
  { value: "ALL", label: "Tất cả vai trò" },
  { value: "STAFF", label: "Nhân sự nội bộ (RBAC)" },
  { value: "ADMIN", label: "Quản trị Điều hành (ADMIN)" },
  { value: "SHOP_OPERATOR", label: "Vận hành Kho (SHOP_OPERATOR)" },
  { value: "MODERATOR", label: "Kiểm duyệt viên (MODERATOR)" },
  { value: "MEMBER", label: "Thành viên phổ thông" },
];

const AUDIT_ACTION_OPTIONS: GlassSelectOption<string>[] = [
  { value: "all", label: "Tất cả hành động kiểm toán" },
  { value: "AUCTION_LISTING_REVIEW", label: "Kiểm duyệt tin C2C" },
  { value: "SHOP_INVENTORY_ADJUST", label: "Điều chỉnh tồn kho SKU" },
  { value: "SHOP_SHIPMENT_CREATE", label: "Tạo vận đơn Blindbox" },
  { value: "RESERVATION_SWEEP", label: "Giải phóng giữ chỗ quá hạn" },
  { value: "RBAC_POLICY_AUDIT", label: "Kiểm toán chính sách RBAC" },
];

function summarizeDiff(
  data: Record<string, unknown> | null | undefined
): string | null {
  if (!data || Object.keys(data).length === 0) return null;
  return Object.entries(data)
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(" · ");
}

export function GovernancePanel({
  usersResponse,
  auditEvents,
  auditTotal,
  roleFilter,
  userSearch,
  actionFilter,
  onChangeRoleFilter,
  onChangeUserSearch,
  onChangeActionFilter,
}: GovernancePanelProps) {
  const { locale } = useLocale();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [sectionView, setSectionView] = useState<"all" | "users" | "audit">("all");

  const users: AdminUserItem[] = useMemo(
    () => usersResponse?.items ?? [],
    [usersResponse]
  );
  const roleCounts = usersResponse?.role_counts;

  const staffTotal =
    (roleCounts?.ADMIN ?? 0) +
    (roleCounts?.SHOP_OPERATOR ?? 0) +
    (roleCounts?.MODERATOR ?? 0);

  const getRoleChipStyle = (roleCode: string): string => {
    if (roleCode === "ADMIN") {
      return "border-rust/30 bg-rust/12 text-rust";
    }
    if (roleCode === "SHOP_OPERATOR") {
      return "border-verified/30 bg-verified-soft text-verified-ink";
    }
    if (roleCode === "MODERATOR") {
      return isDark
        ? "border-sky-400/35 bg-sky-500/18 text-sky-200"
        : "border-sky-700/25 bg-sky-100 text-sky-900";
    }
    return "border-ink/15 bg-sand text-muted";
  };

  return (
    <div className="space-y-6">
      {/* Obsidian RBAC & Immutable Audit Vault Showcase Banner */}
      <section className="h2h-obsidian overflow-hidden rounded-2xl border border-ink/15 bg-[#161925] text-paper shadow-lg sm:rounded-3xl">
        <div className="grid lg:grid-cols-[1.35fr_0.85fr]">
          <div className="flex min-w-0 flex-col justify-between p-4 sm:p-7">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/35 bg-amber-500/20 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-amber-200">
                  <KeyRound size={13} aria-hidden="true" />
                  RBAC · ADMIN ONLY
                </span>
                <span className="rounded-full border border-paper/15 bg-paper/10 px-2.5 py-0.5 text-xs text-paper/90">
                  Tuân thủ Luật 91/2025/QH15
                </span>
              </div>

              <h2 className="mt-3 font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                Kho Phân quyền RBAC & Nhật ký Kiểm toán Bất biến
              </h2>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-paper/75">
                Cô lập chặt chẽ 3 vai trò nhân sự nội bộ ở tầng máy chủ, giám sát số dư ví Escrow và lưu vết chỉ ghi thêm mọi quyết định vận hành.
              </p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                {roleCounts?.all ?? users.length} tài khoản · {staffTotal} nhân sự
              </span>
              <span className="rounded-xl border border-paper/15 bg-paper/10 px-3 py-1.5 font-mono text-xs text-paper/95 tabular-nums">
                {auditTotal} bản ghi kiểm toán
              </span>
            </div>
          </div>

          <div className="relative min-h-[190px] overflow-hidden bg-[#0E111B] lg:min-h-[240px]">
            <Image
              src={OPS_VISUALS.governanceVault}
              alt="Núm khóa titan RBAC cùng 3 vòng phân quyền và khối nhật ký kiểm toán bất biến"
              fill
              sizes="(max-width: 1024px) 100vw, 440px"
              className="object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 hidden w-24 bg-gradient-to-r from-[#161925] via-[#161925]/55 to-transparent lg:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-[#161925] to-transparent lg:hidden"
            />
            <span
              data-no-translate="true"
              className="absolute right-3.5 bottom-3.5 rounded-full border border-amber-400/35 bg-black/60 px-3 py-1 font-mono text-[11px] font-semibold tracking-wide text-amber-200 backdrop-blur-md"
            >
              RBAC Vault · 91/2025
            </span>
          </div>
        </div>
      </section>

      {/* Governance KPI Strip */}
      <section
        aria-label="Tổng hợp phân quyền và kiểm toán"
        className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2 sm:gap-4 lg:grid-cols-4"
      >
        <KpiStatCard
          label="Tổng tài khoản hệ thống"
          value={roleCounts?.all ?? usersResponse?.total ?? 0}
          detail={`${roleCounts?.MEMBER ?? 0} thành viên phổ thông`}
          tone="default"
          icon={<UsersRound />}
        />
        <KpiStatCard
          label="Nhân sự RBAC nội bộ"
          value={staffTotal}
          badgeText="3 nhóm quyền"
          detail={`${roleCounts?.ADMIN ?? 0} Admin · ${roleCounts?.SHOP_OPERATOR ?? 0} Kho · ${roleCounts?.MODERATOR ?? 0} Duyệt`}
          tone="rust"
          icon={<KeyRound />}
        />
        <KpiStatCard
          label="Nhật ký kiểm toán bất biến"
          value={auditTotal}
          badgeText="Chỉ ghi thêm"
          detail="Lưu đầy đủ tác nhân & lý do"
          tone="verified"
          icon={<FileClock />}
        />
        <KpiStatCard
          label="Tuân thủ Luật 91/2025/QH15"
          value="RBAC 100%"
          badgeText="Cô lập API"
          detail="Chặn 403 chéo vai trò"
          tone="sky"
          icon={<ShieldCheck />}
        />
      </section>

      {/* View Switcher */}
      <div
        role="tablist"
        aria-label="Chế độ xem Quản trị nhân sự và kiểm toán"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-ink/12 bg-surface/88 p-3 shadow-2xs backdrop-blur-md"
      >
        {[
          { id: "all" as const, label: "Hiển thị đầy đủ" },
          {
            id: "users" as const,
            label: `Danh bạ RBAC (${roleCounts?.all ?? users.length})`,
          },
          { id: "audit" as const, label: `Nhật ký Kiểm toán (${auditTotal})` },
        ].map((tab) => {
          const active = sectionView === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSectionView(tab.id)}
              className={`h2h-btn min-h-10 rounded-xl px-4 text-xs font-semibold sm:text-sm ${
                active
                  ? "bg-ink text-paper shadow-xs"
                  : "border border-ink/12 bg-paper/75 text-ink hover:bg-sand"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: RBAC USER DIRECTORY (z-20) */}
      {(sectionView === "all" || sectionView === "users") && (
        <section className="relative z-20 min-w-0 max-w-full rounded-2xl border border-ink/12 bg-surface/88 shadow-2xs backdrop-blur-md">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/10 p-3.5 sm:gap-3 sm:p-4">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-ink">
                Danh bạ Tài khoản & Phân quyền RBAC ({usersResponse?.total ?? users.length})
              </h2>
              <p className="text-xs text-muted">
                Theo dõi vai trò nhân sự, trạng thái tài khoản, số dư Ví H²H và vé đấu giá
              </p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <div className="relative w-full min-w-0 sm:w-52">
                <Search
                  size={15}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
                />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => onChangeUserSearch(e.target.value)}
                  placeholder="Tìm tên hoặc email…"
                  aria-label="Tìm người dùng trong danh bạ RBAC"
                  className="min-h-10 w-full rounded-xl border border-ink/15 bg-paper/85 py-2 pr-3 pl-9 text-sm text-ink"
                />
              </div>

              <GlassSelect
                value={roleFilter}
                options={ROLE_FILTER_OPTIONS}
                onChange={onChangeRoleFilter}
                ariaLabel="Lọc người dùng theo vai trò RBAC"
                align="left"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="border-b border-ink/10 bg-sand/70 text-xs font-semibold text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Tài khoản</th>
                  <th className="px-4 py-3">Vai trò RBAC</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Ví H²H & Escrow</th>
                  <th className="px-4 py-3 text-right">Vé phiên</th>
                  <th className="px-4 py-3 text-right">Ngày tham gia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/10">
                {users.map((acct) => (
                  <tr key={acct.id} className="transition-colors hover:bg-sand/45">
                    <td className="px-4 py-3 align-middle">
                      <p className="font-semibold text-ink">{acct.display_name}</p>
                      <p className="font-mono text-xs text-muted">{acct.email}</p>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {acct.roles.length > 0 ? (
                          acct.roles.map((r) => (
                            <span
                              key={r}
                              className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold ${getRoleChipStyle(r)}`}
                            >
                              {r}
                            </span>
                          ))
                        ) : (
                          <span className="rounded-md border border-ink/12 bg-sand px-2 py-0.5 text-xs font-medium text-muted">
                            {ROLE_LABELS.MEMBER}
                          </span>
                        )}
                        {acct.is_seller && (
                          <span className="inline-flex items-center gap-1 rounded-md border border-ink/15 bg-paper px-2 py-0.5 text-[11px] font-medium text-ink">
                            <Store size={11} aria-hidden="true" className="text-rust" />
                            Người bán C2C
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-middle">
                      <StatusPill
                        status={acct.account_status}
                        label={
                          acct.account_status === "active"
                            ? "Đang hoạt động"
                            : acct.account_status
                        }
                      />
                    </td>
                    <td className="px-4 py-3 text-right align-middle">
                      <p className="inline-flex items-center justify-end gap-1 font-mono font-semibold text-ink tabular-nums">
                        <Wallet size={13} aria-hidden="true" className="text-rust" />
                        {formatMoney(acct.wallet_balance_minor)}
                      </p>
                      {acct.wallet_escrow_minor > 0 && (
                        <p className="font-mono text-[11px] text-muted tabular-nums">
                          Escrow {formatMoney(acct.wallet_escrow_minor)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right align-middle font-mono font-semibold text-ink tabular-nums">
                      {acct.available_session_passes}
                    </td>
                    <td className="px-4 py-3 text-right align-middle font-mono text-xs text-muted tabular-nums">
                      {formatShortDateTime(acct.created_at, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {users.length === 0 && (
              <p className="p-6 text-center text-sm text-muted">
                Không tìm thấy tài khoản nào khớp bộ lọc RBAC.
              </p>
            )}
          </div>
        </section>
      )}

      {/* SECTION 2: IMMUTABLE AUDIT EVENTS TIMELINE (z-10) */}
      {(sectionView === "all" || sectionView === "audit") && (
        <section className="relative z-10 min-w-0 max-w-full rounded-2xl border border-ink/12 bg-surface/88 p-4 shadow-2xs backdrop-blur-md sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-ink/10 pb-4 sm:gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-ink">
                Nhật ký Kiểm toán Bất biến ({auditTotal} bản ghi)
              </h2>
              <p className="text-xs text-muted">
                Truy vết theo thời gian thực mọi thao tác duyệt tin, điều chỉnh tồn kho và tạo vận đơn
              </p>
            </div>

            <GlassSelect
              value={actionFilter}
              options={AUDIT_ACTION_OPTIONS}
              onChange={onChangeActionFilter}
              ariaLabel="Lọc nhật ký theo mã hành động"
              align="left"
            />
          </div>

          <ol className="mt-4 space-y-3">
            {auditEvents.map((ev) => {
              const beforeSummary = summarizeDiff(ev.before_data);
              const afterSummary = summarizeDiff(ev.after_data);
              return (
                <li
                  key={ev.id}
                  className="min-w-0 rounded-xl border border-ink/10 bg-paper/75 p-3.5 sm:p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="rounded-lg border border-rust/25 bg-rust/12 px-2.5 py-0.5 text-xs font-semibold text-rust">
                        {AUDIT_ACTION_LABELS[ev.action_code] ?? ev.action_code}
                      </span>
                      <span
                        data-no-translate="true"
                        className="rounded-md bg-sand px-2 py-0.5 font-mono text-[11px] font-medium text-muted"
                      >
                        {ev.entity_type}
                        {ev.entity_id ? ` · ${ev.entity_id.slice(0, 8)}` : ""}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-muted tabular-nums">
                      {formatShortDateTime(ev.occurred_at, locale)}
                    </span>
                  </div>

                  <p className="mt-2 break-words text-sm text-ink">
                    <strong className="font-semibold">{ev.actor_name}</strong>
                    {ev.actor_email && (
                      <span className="ml-1.5 break-all font-mono text-xs text-muted">
                        ({ev.actor_email})
                      </span>
                    )}
                    {ev.reason && (
                      <span className="text-ink/90"> — {ev.reason}</span>
                    )}
                  </p>

                  {(beforeSummary || afterSummary) && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                      {beforeSummary && (
                        <span className="max-w-full break-words rounded-md border border-ink/12 bg-sand px-2 py-0.5 text-muted">
                          Trước: {beforeSummary}
                        </span>
                      )}
                      {afterSummary && (
                        <span className="max-w-full break-words rounded-md border border-verified/25 bg-verified-soft px-2 py-0.5 text-verified-ink">
                          Sau: {afterSummary}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
            {auditEvents.length === 0 && (
              <li className="py-6 text-center text-sm text-muted">
                Chưa có bản ghi kiểm toán nào khớp bộ lọc.
              </li>
            )}
          </ol>
        </section>
      )}
    </div>
  );
}
