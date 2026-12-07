"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import {
  AdminAccessDeniedGate,
  AdminLoginGate,
  AdminShell,
  getAllowedWorkspaces,
  resolveStaffRoleProfile,
  type AdminWorkspaceId,
} from "@/components/admin/AdminShell";

const PanelLoadingFallback = () => (
  <div className="space-y-4" aria-busy="true">
    <div className="h2h-skeleton h-32 w-full rounded-2xl" />
    <div className="h2h-skeleton h-64 w-full rounded-2xl" />
  </div>
);

const OverviewPanel = dynamic(
  () => import("@/components/admin/OverviewPanel").then((m) => m.OverviewPanel),
  { loading: PanelLoadingFallback }
);
const OrdersFulfillmentPanel = dynamic(
  () =>
    import("@/components/admin/OrdersFulfillmentPanel").then(
      (m) => m.OrdersFulfillmentPanel
    ),
  { loading: PanelLoadingFallback }
);
const ModerationPanel = dynamic(
  () =>
    import("@/components/admin/ModerationPanel").then((m) => m.ModerationPanel),
  { loading: PanelLoadingFallback }
);
const InventoryPanel = dynamic(
  () => import("@/components/admin/InventoryPanel").then((m) => m.InventoryPanel),
  { loading: PanelLoadingFallback }
);
const AuctionOpsPanel = dynamic(
  () =>
    import("@/components/admin/AuctionOpsPanel").then((m) => m.AuctionOpsPanel),
  { loading: PanelLoadingFallback }
);
const GovernancePanel = dynamic(
  () =>
    import("@/components/admin/GovernancePanel").then((m) => m.GovernancePanel),
  { loading: PanelLoadingFallback }
);
import {
  adjustShopInventory,
  createShopShipment,
  getAdminAuctionsOverview,
  getAdminOverview,
  listAdminAuditEvents,
  listAdminInventory,
  listAdminListings,
  listAdminMarketplaceOrders,
  listAdminOrders,
  listAdminUsers,
  releaseExpiredReservations,
  reviewModerationListing,
} from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type {
  AdminAuctionsOverviewResponse,
  AdminAuditEventItem,
  AdminInventoryResponse,
  AdminListingListResponse,
  AdminMarketplaceOrderListResponse,
  AdminOverviewResponse,
  AdminShopOrderListResponse,
  AdminUserListResponse,
  ModerationDecision,
} from "@/lib/types";

const MARKETPLACE_PAGE_SIZE = 20;

export default function AdminPage() {
  const { token, user, ready, logout, refreshUser } = useAuth();

  const roleProfile = useMemo(
    () => (user ? resolveStaffRoleProfile(user.roles) : null),
    [user]
  );

  const isAdmin = roleProfile === "ADMIN";
  const canShop = roleProfile === "ADMIN" || roleProfile === "SHOP_OPERATOR";
  const canModerate = roleProfile === "ADMIN" || roleProfile === "MODERATOR";

  const [activeWorkspace, setActiveWorkspace] =
    useState<AdminWorkspaceId>("overview");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState<Date | null>(null);

  // Core role-scoped data state
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [auctions, setAuctions] = useState<AdminAuctionsOverviewResponse | null>(
    null
  );
  const [shopOrders, setShopOrders] = useState<AdminShopOrderListResponse | null>(
    null
  );
  const [inventory, setInventory] = useState<AdminInventoryResponse | null>(null);
  const [marketplaceOrders, setMarketplaceOrders] =
    useState<AdminMarketplaceOrderListResponse | null>(null);
  const [listingsData, setListingsData] =
    useState<AdminListingListResponse | null>(null);
  const [usersData, setUsersData] = useState<AdminUserListResponse | null>(null);
  const [auditEvents, setAuditEvents] = useState<AdminAuditEventItem[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);

  // Server-filterable workspace parameters
  const [mpStatus, setMpStatus] = useState("all");
  const [mpSearch, setMpSearch] = useState("");
  const [mpPage, setMpPage] = useState(1);

  const [modStatus, setModStatus] = useState("pending");
  const [modSearch, setModSearch] = useState("");

  const [userRoleFilter, setUserRoleFilter] = useState("ALL");
  const [userSearch, setUserSearch] = useState("");
  const [auditActionFilter, setAuditActionFilter] = useState("all");

  // Keep activeWorkspace strictly inside the user's RBAC-allowed set & reset filters on logout/role swap
  const userId = user?.user_id ?? "";
  useEffect(() => {
    setMpStatus("all");
    setMpSearch("");
    setMpPage(1);
    setModStatus("pending");
    setModSearch("");
    setUserRoleFilter("ALL");
    setUserSearch("");
    setAuditActionFilter("all");
    setError("");
    setNotice("");
    setActiveWorkspace("overview");
  }, [userId]);

  useEffect(() => {
    if (!roleProfile) {
      setActiveWorkspace("overview");
      setOverview(null);
      setAuctions(null);
      setShopOrders(null);
      setInventory(null);
      setMarketplaceOrders(null);
      setListingsData(null);
      setUsersData(null);
      setAuditEvents([]);
      setAuditTotal(0);
      setMpStatus("all");
      setMpSearch("");
      setMpPage(1);
      setModStatus("pending");
      setModSearch("");
      setUserRoleFilter("ALL");
      setUserSearch("");
      setAuditActionFilter("all");
      setError("");
      setNotice("");
      return;
    }
    const allowed = getAllowedWorkspaces(roleProfile);
    if (!allowed.includes(activeWorkspace)) {
      setActiveWorkspace("overview");
    }
  }, [roleProfile, activeWorkspace]);

  // Strictly RBAC-scoped loaders (ZERO forbidden cross-role HTTP calls!)
  const fetchOverviewAndCore = useCallback(async () => {
    if (!token || !roleProfile) return;
    const tasks: Promise<void>[] = [
      getAdminOverview(token).then((res) => setOverview(res)),
      getAdminAuctionsOverview(token).then((res) => setAuctions(res)),
    ];
    if (canShop) {
      tasks.push(
        listAdminOrders(token, { limit: 100 }).then((res) => setShopOrders(res)),
        listAdminInventory(token).then((res) => setInventory(res))
      );
    }
    await Promise.all(tasks);
  }, [token, roleProfile, canShop]);

  const fetchMarketplaceSlice = useCallback(async () => {
    if (!token || !canShop) return;
    const res = await listAdminMarketplaceOrders(token, {
      status: mpStatus === "all" ? undefined : mpStatus,
      q: mpSearch.trim() || undefined,
      limit: MARKETPLACE_PAGE_SIZE,
      offset: (mpPage - 1) * MARKETPLACE_PAGE_SIZE,
    });
    setMarketplaceOrders(res);
  }, [token, canShop, mpStatus, mpSearch, mpPage]);

  const fetchModerationSlice = useCallback(async () => {
    if (!token || !canModerate) return;
    const res = await listAdminListings(token, {
      status: modStatus,
      q: modSearch.trim() || undefined,
      limit: 40,
    });
    setListingsData(res);
  }, [token, canModerate, modStatus, modSearch]);

  const fetchUsersSlice = useCallback(async () => {
    if (!token || !isAdmin) return;
    const res = await listAdminUsers(token, {
      role: userRoleFilter === "ALL" ? undefined : userRoleFilter,
      q: userSearch.trim() || undefined,
      limit: 60,
    });
    setUsersData(res);
  }, [token, isAdmin, userRoleFilter, userSearch]);

  const fetchAuditSlice = useCallback(async () => {
    if (!token || !isAdmin) return;
    const res = await listAdminAuditEvents(token, {
      limit: 40,
      action_code: auditActionFilter === "all" ? undefined : auditActionFilter,
    });
    setAuditEvents(res.items);
    setAuditTotal(res.total);
  }, [token, isAdmin, auditActionFilter]);

  const fetchCoreData = useCallback(async () => {
    if (!token || !roleProfile) return;
    setLoading(true);
    setError("");
    try {
      const tasks: Promise<void>[] = [fetchOverviewAndCore()];
      if (canShop) tasks.push(fetchMarketplaceSlice());
      if (canModerate) tasks.push(fetchModerationSlice());
      if (isAdmin) tasks.push(fetchUsersSlice(), fetchAuditSlice());
      await Promise.all(tasks);
      setLastSyncedAt(new Date());
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không tải được dữ liệu bảng điều khiển vận hành."
      );
    } finally {
      setLoading(false);
    }
  }, [
    token,
    roleProfile,
    canShop,
    canModerate,
    isAdmin,
    fetchOverviewAndCore,
    fetchMarketplaceSlice,
    fetchModerationSlice,
    fetchUsersSlice,
    fetchAuditSlice,
  ]);

  // Initial load on role/session mount
  useEffect(() => {
    if (!token || !roleProfile) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchOverviewAndCore()
      .then(() => {
        if (!cancelled) setLastSyncedAt(new Date());
      })
      .catch((cause) => {
        if (!cancelled) {
          setError(
            cause instanceof Error
              ? cause.message
              : "Không tải được dữ liệu bảng điều khiển vận hành."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, roleProfile, fetchOverviewAndCore]);

  // Targeted filter/search effects (RBAC-guarded, zero cross-role requests)
  useEffect(() => {
    if (!token || !canShop) return;
    const timer = window.setTimeout(() => {
      fetchMarketplaceSlice().catch((cause) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Không tải được danh sách đơn Sàn đồ cũ."
        );
      });
    }, mpSearch ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [token, canShop, mpSearch, fetchMarketplaceSlice]);

  useEffect(() => {
    if (!token || !canModerate) return;
    const timer = window.setTimeout(() => {
      fetchModerationSlice().catch((cause) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Không tải được hàng đợi kiểm duyệt C2C."
        );
      });
    }, modSearch ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [token, canModerate, modSearch, fetchModerationSlice]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    const timer = window.setTimeout(() => {
      fetchUsersSlice().catch((cause) => {
        setError(
          cause instanceof Error
            ? cause.message
            : "Không tải được danh bạ tài khoản RBAC."
        );
      });
    }, userSearch ? 180 : 0);
    return () => window.clearTimeout(timer);
  }, [token, isAdmin, userSearch, fetchUsersSlice]);

  useEffect(() => {
    if (!token || !isAdmin) return;
    fetchAuditSlice().catch((cause) => {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không tải được nhật ký kiểm toán."
      );
    });
  }, [token, isAdmin, fetchAuditSlice]);

  // Action Handlers (Strictly RBAC-gated)
  const handleDispatchShipment = async ({
    orderId,
    carrierCode,
    trackingNumber,
  }: {
    orderId: string;
    carrierCode: string;
    trackingNumber: string;
  }): Promise<boolean> => {
    if (!token || !canShop) return false;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await createShopShipment(token, orderId, {
        carrier_code: carrierCode,
        tracking_number: trackingNumber,
      });
      setNotice(
        `Đã tạo vận đơn ${result.tracking_number} (${carrierCode}) thành công.`
      );
      await fetchCoreData();
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không thể tạo vận đơn."
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleReleaseExpiredReservations = async () => {
    if (!token || !canShop) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await releaseExpiredReservations(token);
      const released = res.released_reservations ?? res.released_units ?? 0;
      setNotice(
        `Đã rà soát và giải phóng ${released} giữ chỗ quá hạn thành công.`
      );
      await fetchCoreData();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không thể chạy tác vụ giải phóng giữ chỗ."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleAdjustSku = async ({
    skuId,
    delta,
    reason,
  }: {
    skuId: string;
    delta: number;
    reason: string;
  }): Promise<boolean> => {
    if (!token || !canShop) return false;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await adjustShopInventory(token, skuId, {
        quantity_delta: delta,
        reason,
      });
      setNotice(
        `Đã cập nhật tồn kho: trên kho ${result.on_hand_qty}, khả dụng ${result.available_qty}.`
      );
      await fetchCoreData();
      return true;
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Không thể cập nhật tồn kho SKU."
      );
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleReviewListing = async (
    listingId: string,
    decision: ModerationDecision,
    reason: string
  ) => {
    if (!token || !canModerate) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await reviewModerationListing(token, listingId, { decision, reason });
      const labels: Record<ModerationDecision, string> = {
        approved: "Đã duyệt mở bán tin đăng và ghi nhận AuditEvent.",
        changes_requested: "Đã gửi yêu cầu bổ sung thông tin đến người bán.",
        rejected: "Đã từ chối tin đăng và ghi nhận lý do kiểm toán.",
      };
      setNotice(labels[decision]);
      await fetchCoreData();
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Không thể cập nhật quyết định kiểm duyệt."
      );
    } finally {
      setBusy(false);
    }
  };

  const sidebarBadges = useMemo<Partial<Record<AdminWorkspaceId, number>>>(() => {
    if (!overview) return {};
    return {
      orders: overview.kpis.blindbox_ready_to_dispatch,
      moderation: overview.kpis.listings_pending,
      inventory: overview.kpis.low_stock_sku_count,
      auctions: overview.kpis.auction_rooms_live,
      governance: overview.kpis.total_audit_events ?? undefined,
    };
  }, [overview]);

  const skuImages = useMemo<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const sku of inventory?.items ?? []) {
      if (sku.image_url) {
        map[sku.sku_id] = sku.image_url;
      }
    }
    return map;
  }, [inventory]);

  const pendingListingsPreview = useMemo(
    () =>
      (listingsData?.items ?? []).filter(
        (item) => item.moderation_status === "pending_review"
      ),
    [listingsData]
  );

  // 1. Hydrating auth state
  if (!ready) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-4xl items-center justify-center px-5">
        <div className="h2h-glass-surface rounded-2xl border border-ink/12 px-6 py-5 text-sm font-medium text-muted shadow-md">
          Đang xác thực phiên vận hành Hype2Hand…
        </div>
      </main>
    );
  }

  // 2. Unauthenticated -> Executive Staff Sign-In Gate with 3 Role Quick-Fill Cards
  if (!token || !user) {
    return (
      <AdminLoginGate
        onSignedIn={async () => {
          await refreshUser();
        }}
      />
    );
  }

  // 3. Authenticated without staff role -> Clean Access Denied Gate
  if (!roleProfile) {
    return (
      <AdminAccessDeniedGate
        user={user}
        onLogout={() => {
          void logout();
        }}
      />
    );
  }

  // 4. Full Role-Tailored Enterprise Operations Console
  return (
    <AdminShell
      roleProfile={roleProfile}
      user={user}
      activeWorkspace={activeWorkspace}
      onSelectWorkspace={(ws) => {
        setError("");
        setNotice("");
        setActiveWorkspace(ws);
      }}
      badges={sidebarBadges}
      loading={loading}
      lastSyncedAt={lastSyncedAt}
      onRefresh={() => {
        void fetchCoreData();
      }}
      onLogout={() => {
        void logout();
      }}
    >
      {/* Inline Dismissible Feedback Banners */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-medium text-danger"
        >
          <span>{error}</span>
          <button
            type="button"
            aria-label="Đóng thông báo lỗi"
            onClick={() => setError("")}
            className="shrink-0 rounded-md p-1 hover:bg-danger/10"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-verified/30 bg-verified-soft px-4 py-3 text-sm font-medium text-verified-ink"
        >
          <span>{notice}</span>
          <button
            type="button"
            aria-label="Đóng thông báo"
            onClick={() => setNotice("")}
            className="shrink-0 rounded-md p-1 hover:bg-verified/15"
          >
            <X size={15} aria-hidden="true" />
          </button>
        </div>
      )}

      {activeWorkspace === "overview" && (
        <OverviewPanel
          roleProfile={roleProfile}
          overview={overview}
          loading={loading}
          skuImages={skuImages}
          pendingListings={pendingListingsPreview}
          onNavigate={setActiveWorkspace}
        />
      )}

      {activeWorkspace === "orders" && canShop && (
        <OrdersFulfillmentPanel
          blindboxOrders={shopOrders?.items ?? []}
          blindboxTotal={shopOrders?.total ?? 0}
          skuImages={skuImages}
          marketplaceOrders={marketplaceOrders?.items ?? []}
          marketplaceTotal={marketplaceOrders?.total ?? 0}
          marketplacePage={mpPage}
          marketplacePageSize={MARKETPLACE_PAGE_SIZE}
          marketplaceStatus={mpStatus}
          marketplaceSearch={mpSearch}
          busy={busy}
          onChangeMarketplaceStatus={(next) => {
            setMpStatus(next);
            setMpPage(1);
          }}
          onChangeMarketplaceSearch={(next) => {
            setMpSearch(next);
            setMpPage(1);
          }}
          onChangeMarketplacePage={setMpPage}
          onDispatchShipment={handleDispatchShipment}
          onReleaseExpiredReservations={handleReleaseExpiredReservations}
        />
      )}

      {activeWorkspace === "moderation" && canModerate && (
        <ModerationPanel
          listings={listingsData?.items ?? []}
          counts={
            listingsData?.counts ?? {
              all: 0,
              pending: overview?.kpis.listings_pending ?? 0,
              approved: overview?.kpis.listings_approved ?? 0,
              rejected: overview?.kpis.listings_rejected ?? 0,
              changes_requested: overview?.kpis.listings_changes_requested ?? 0,
            }
          }
          statusFilter={modStatus}
          searchQuery={modSearch}
          busy={busy}
          onChangeStatusFilter={setModStatus}
          onChangeSearchQuery={setModSearch}
          onReviewListing={handleReviewListing}
        />
      )}

      {activeWorkspace === "inventory" && canShop && (
        <InventoryPanel
          inventory={inventory}
          categories={overview?.charts.inventory_by_category ?? []}
          busy={busy}
          onAdjustSku={handleAdjustSku}
        />
      )}

      {activeWorkspace === "auctions" && (
        <AuctionOpsPanel
          roleProfile={roleProfile}
          auctions={auctions}
          journalSummary={overview?.journal_summary ?? []}
        />
      )}

      {activeWorkspace === "governance" && isAdmin && (
        <GovernancePanel
          usersResponse={usersData}
          auditEvents={auditEvents}
          auditTotal={auditTotal}
          roleFilter={userRoleFilter}
          userSearch={userSearch}
          actionFilter={auditActionFilter}
          onChangeRoleFilter={setUserRoleFilter}
          onChangeUserSearch={setUserSearch}
          onChangeActionFilter={setAuditActionFilter}
        />
      )}
    </AdminShell>
  );
}
