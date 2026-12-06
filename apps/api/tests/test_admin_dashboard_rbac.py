from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401
from app.core.reservations import release_expired_reservations
from app.db.bootstrap import bootstrap_demo_database
from app.db.session import get_session
from app.main import app


def _login(client: TestClient, email: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


def _register_buyer(client: TestClient, email: str, name: str) -> dict[str, str]:
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": "BuyerPassword@123", "display_name": name},
    )
    assert res.status_code == 201, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.fixture()
def seeded_admin_env(tmp_path):
    engine = create_engine(
        f"sqlite+pysqlite:///{tmp_path / 'admin-rbac.db'}",
        connect_args={"check_same_thread": False},
    )
    first_boot = bootstrap_demo_database(engine)
    assert first_boot["seeded"] is True
    assert first_boot["ops_changes"] >= 18

    def override_session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_session] = override_session
    with TestClient(app) as client:
        admin_h = _login(client, "admin@hype2hand.test", "Admin@12345")
        op_h = _login(client, "operator@hype2hand.test", "Operator@12345")
        mod_h = _login(client, "moderator@hype2hand.test", "Moderator@12345")
        buyer_h = _register_buyer(client, "regular.buyer@example.test", "Khách Thường")
        yield client, engine, {"admin": admin_h, "operator": op_h, "moderator": mod_h, "buyer": buyer_h}
    app.dependency_overrides.clear()
    engine.dispose()


def test_bootstrap_operations_seeding_is_idempotent_and_safe(seeded_admin_env):
    client, engine, headers = seeded_admin_env

    # Second run skips because DB is already ready
    second_boot = bootstrap_demo_database(engine)
    assert second_boot == {"seeded": False, "already_ready": True}

    # Forced re-run is 100% idempotent (zero duplicate rows, stock not decremented twice)
    forced_boot = bootstrap_demo_database(engine, force=True)
    assert forced_boot["seeded"] is True
    assert forced_boot["ops_changes"] == 0

    # Reservation sweeper finds zero expired reservations on seeded ops orders
    with Session(engine) as db:
        swept = release_expired_reservations(db)
        assert swept["shop_orders_expired"] == 0
        assert swept["recommerce_orders_expired"] == 0
        assert swept["auction_orders_expired"] == 0

    # Pending & rejected seeded listings never leak onto public auction floor
    public_auctions = client.get("/api/v1/auctions", params={"limit": 100})
    assert public_auctions.status_code == 200
    public_titles = {item["title"] for item in public_auctions.json()["items"]}
    assert not any("Lô Kiểm Định" in title or "Hồ Sơ #R" in title for title in public_titles)

    # Low-stock SKU stays at 4 (not decremented again on forced re-seed)
    inv = client.get("/api/v1/admin/inventory", headers=headers["admin"]).json()
    sku_03 = next(item for item in inv["items"] if item["sku_code"] == "H2H-CUR-03-01")
    assert sku_03["on_hand_qty"] == 4
    assert sku_03["stock_status"] == "low"


def test_admin_overview_and_all_endpoints_accurate_data(seeded_admin_env):
    client, _engine, headers = seeded_admin_env
    admin_h = headers["admin"]

    # 1. Overview KPIs & Charts
    ov_res = client.get("/api/v1/admin/overview", headers=admin_h)
    assert ov_res.status_code == 200, ov_res.text
    ov = ov_res.json()
    assert ov["primary_role"] == "ADMIN"
    assert "ADMIN" in ov["role_scope"]

    kpis = ov["kpis"]
    assert kpis["blindbox_orders"] == 6
    assert kpis["blindbox_ready_to_dispatch"] == 5
    assert kpis["blindbox_gmv_minor"] > 0
    assert kpis["marketplace_orders"] == 300
    assert kpis["marketplace_gmv_minor"] > 0
    assert kpis["auction_rooms_total"] == 5
    assert kpis["auction_lots_total"] == 20
    assert kpis["combined_gmv_minor"] == (
        kpis["blindbox_gmv_minor"] + kpis["marketplace_gmv_minor"] + kpis["auction_gmv_minor"]
    )
    assert kpis["estimated_decree_117_tax_minor"] == round(kpis["c2c_gmv_minor"] * 0.015)
    assert kpis["blindbox_sku_count"] == 7
    assert kpis["blindbox_units_on_hand"] == 68
    assert kpis["low_stock_sku_count"] == 1
    assert kpis["listings_pending"] == 4
    assert kpis["listings_approved"] == 200
    assert kpis["listings_rejected"] == 2
    assert kpis["marketplace_items_active"] == 200
    assert kpis["marketplace_review_count"] == 300
    assert 4.0 <= kpis["marketplace_avg_rating"] <= 5.0
    assert 8.0 <= kpis["marketplace_avg_cond_score"] <= 9.5
    assert kpis["journal_posts"] == 5
    assert kpis["journal_likes"] == 25
    assert kpis["journal_views"] >= 25
    assert kpis["journal_comments"] == 10
    assert kpis["journal_subscribers"] == 5
    assert kpis["total_users"] >= 16
    assert kpis["total_audit_events"] == 8

    charts = ov["charts"]
    assert len(charts["revenue_by_channel"]) == 3
    assert len(charts["orders_by_status"]) >= 2
    assert len(charts["inventory_by_category"]) == 10
    assert sum(item["items"] for item in charts["inventory_by_category"]) == 200
    assert sum(item["count"] for item in charts["condition_distribution"]) == 200
    assert len(charts["sku_stock_levels"]) == 7
    assert len(ov["journal_summary"]) == 5

    # 2. Blindbox orders (admin & shop aliases)
    bb_orders = client.get("/api/v1/admin/orders", headers=admin_h)
    assert bb_orders.status_code == 200
    bb_body = bb_orders.json()
    assert bb_body["total"] == 6
    shipped_order = next(o for o in bb_body["items"] if o["order_number"] == "H2H-BB-2026-0006")
    assert shipped_order["status"] == "ready_to_ship"
    assert shipped_order["shipment"]["tracking_number"] == "GHN-H2H-260401"
    assert shipped_order["buyer_name"] == "Chi Mai"
    assert len(shipped_order["items"]) == 1

    filtered_bb = client.get("/api/v1/admin/orders", params={"status": "paid", "q": "Ngọc Lan"}, headers=admin_h)
    assert filtered_bb.status_code == 200
    assert filtered_bb.json()["total"] == 1
    assert filtered_bb.json()["items"][0]["order_number"] == "H2H-BB-2026-0001"

    # 3. Marketplace orders (300 seeded orders, filterable & searchable)
    mp_res = client.get("/api/v1/admin/marketplace-orders", params={"limit": 30, "offset": 0}, headers=admin_h)
    assert mp_res.status_code == 200
    mp = mp_res.json()
    assert mp["total"] == 300
    assert len(mp["items"]) == 30
    assert mp["items"][0]["buyer_name"]
    assert len(mp["items"][0]["items"]) >= 1
    assert mp["status_counts"]["completed"] == 300

    mp_search = client.get(
        "/api/v1/admin/marketplace-orders",
        params={"status": "completed", "q": "Ngọc Lan", "limit": 10},
        headers=admin_h,
    )
    assert mp_search.status_code == 200
    assert mp_search.json()["total"] > 0
    assert all(item["buyer_name"] == "Ngọc Lan" for item in mp_search.json()["items"])

    # 4. Listings moderation queue + review history
    all_listings = client.get("/api/v1/admin/listings", params={"status": "all", "limit": 20}, headers=admin_h)
    assert all_listings.status_code == 200
    al_body = all_listings.json()
    assert al_body["counts"] == {
        "all": 206,
        "pending": 4,
        "approved": 200,
        "rejected": 2,
        "changes_requested": 0,
    }
    # Pending items are prioritized first in "all" view
    assert [item["moderation_status"] for item in al_body["items"][:4]] == ["pending_review"] * 4

    pending_res = client.get("/api/v1/admin/listings", params={"status": "pending"}, headers=admin_h)
    assert pending_res.status_code == 200
    pending_items = pending_res.json()["items"]
    assert len(pending_items) == 4
    for item in pending_items:
        assert item["image_url"] and item["image_url"].startswith("/images/")
        assert item["seller_name"]
        assert item["condition_grade"]
        assert item["defects_disclosure"]
        assert item["asking_price_minor"] and item["asking_price_minor"] > 0

    rejected_res = client.get("/api/v1/admin/listings", params={"status": "rejected"}, headers=admin_h)
    assert rejected_res.status_code == 200
    rejected_items = rejected_res.json()["items"]
    assert len(rejected_items) == 2
    for item in rejected_items:
        assert item["moderation_reason"]
        assert item["reviewed_by_name"] == "Kiểm duyệt H²H"
        assert item["reviewed_at"] is not None

    # 5. Auctions overview
    au_res = client.get("/api/v1/admin/auctions/overview", headers=admin_h)
    assert au_res.status_code == 200
    au = au_res.json()
    assert au["summary"]["rooms_total"] == 5
    assert au["summary"]["lots_total"] == 20
    assert len(au["rooms"]) == 5
    assert len(au["lots"]) == 20
    for room in au["rooms"]:
        assert room["lot_count"] == 4
        assert room["entry_deposit_minor"] > 0
        assert room["active_lot"] is not None

    # 6. Audit events
    audit_res = client.get("/api/v1/admin/audit-events", params={"limit": 40}, headers=admin_h)
    assert audit_res.status_code == 200
    audit_body = audit_res.json()
    assert audit_body["total"] == 8
    assert len(audit_body["items"]) == 8
    assert all(ev["actor_name"] and ev["action_code"] and ev["reason"] for ev in audit_body["items"])

    # 7. Users directory & role filters
    users_res = client.get("/api/v1/admin/users", params={"limit": 50}, headers=admin_h)
    assert users_res.status_code == 200
    users_body = users_res.json()
    assert users_body["total"] >= 16
    assert users_body["role_counts"]["ADMIN"] == 1
    assert users_body["role_counts"]["SHOP_OPERATOR"] == 1
    assert users_body["role_counts"]["MODERATOR"] == 1

    mod_only = client.get("/api/v1/admin/users", params={"role": "MODERATOR"}, headers=admin_h)
    assert mod_only.status_code == 200
    assert mod_only.json()["total"] == 1
    assert mod_only.json()["items"][0]["email"] == "moderator@hype2hand.test"

    members_only = client.get("/api/v1/admin/users", params={"role": "MEMBER"}, headers=admin_h)
    assert members_only.status_code == 200
    assert members_only.json()["total"] == users_body["role_counts"]["MEMBER"]
    assert all(item["roles"] == [] for item in members_only.json()["items"])


def test_strict_rbac_isolation_across_all_roles(seeded_admin_env):
    client, _engine, headers = seeded_admin_env
    admin_h = headers["admin"]
    op_h = headers["operator"]
    mod_h = headers["moderator"]
    buyer_h = headers["buyer"]

    # Grab real IDs for mutation endpoint RBAC checks
    sku_id = client.get("/api/v1/admin/inventory", headers=admin_h).json()["items"][0]["sku_id"]
    order_id = next(
        o["id"]
        for o in client.get("/api/v1/admin/orders", headers=admin_h).json()["items"]
        if o["status"] == "paid"
    )
    listing_id = client.get("/api/v1/admin/listings", params={"status": "pending"}, headers=admin_h).json()["items"][0]["id"]

    # 1. Unauthenticated receives 401 everywhere
    for path in (
        "/api/v1/admin/overview",
        "/api/v1/admin/orders",
        "/api/v1/admin/inventory",
        "/api/v1/admin/marketplace-orders",
        "/api/v1/admin/listings",
        "/api/v1/admin/auctions/overview",
        "/api/v1/admin/audit-events",
        "/api/v1/admin/users",
    ):
        assert client.get(path).status_code == 401, f"Expected 401 unauthenticated for {path}"

    # 2. Regular buyer (non-staff) receives 403 everywhere
    for path in (
        "/api/v1/admin/overview",
        "/api/v1/admin/orders",
        "/api/v1/admin/inventory",
        "/api/v1/admin/marketplace-orders",
        "/api/v1/admin/listings",
        "/api/v1/admin/auctions/overview",
        "/api/v1/admin/audit-events",
        "/api/v1/admin/users",
    ):
        assert client.get(path, headers=buyer_h).status_code == 403, f"Expected 403 buyer for {path}"

    # 3. MODERATOR: allowed overview (sanitized), listings, auctions/overview; FORBIDDEN on shop/orders/inventory/users/audit/maintenance
    mod_ov = client.get("/api/v1/admin/overview", headers=mod_h)
    assert mod_ov.status_code == 200
    assert mod_ov.json()["primary_role"] == "MODERATOR"
    assert mod_ov.json()["kpis"]["total_users"] is None
    assert mod_ov.json()["kpis"]["total_audit_events"] is None
    assert mod_ov.json()["charts"]["sku_stock_levels"] == []

    assert client.get("/api/v1/admin/listings", headers=mod_h).status_code == 200
    assert client.get("/api/v1/admin/auctions/overview", headers=mod_h).status_code == 200
    assert client.get("/api/v1/moderation/listings", headers=mod_h).status_code == 200

    for forbidden_path in (
        "/api/v1/admin/orders",
        "/api/v1/admin/inventory",
        "/api/v1/admin/marketplace-orders",
        "/api/v1/admin/audit-events",
        "/api/v1/admin/users",
        "/api/v1/shop/orders",
        "/api/v1/shop/recommerce-orders",
        "/api/v1/shop/inventory",
    ):
        assert client.get(forbidden_path, headers=mod_h).status_code == 403, f"MODERATOR must get 403 on {forbidden_path}"

    assert client.post(
        f"/api/v1/shop/inventory/{sku_id}/adjust",
        headers=mod_h,
        json={"quantity_delta": 1, "reason": "Unauthorized mod adjust"},
    ).status_code == 403
    assert client.post(
        f"/api/v1/shop/orders/{order_id}/shipment",
        headers=mod_h,
        json={"carrier_code": "GHN", "tracking_number": "GHN-UNAUTH-01"},
    ).status_code == 403
    assert client.post(
        "/api/v1/admin/maintenance/release-expired-reservations",
        headers=mod_h,
    ).status_code == 403

    # 4. SHOP_OPERATOR: allowed overview (sanitized), orders, marketplace-orders, inventory, auctions/overview, maintenance;
    #    FORBIDDEN on listings, review, users, audit-events
    op_ov = client.get("/api/v1/admin/overview", headers=op_h)
    assert op_ov.status_code == 200
    assert op_ov.json()["primary_role"] == "SHOP_OPERATOR"
    assert op_ov.json()["kpis"]["total_users"] is None
    assert op_ov.json()["kpis"]["total_audit_events"] is None
    assert len(op_ov.json()["charts"]["sku_stock_levels"]) == 7

    assert client.get("/api/v1/admin/orders", headers=op_h).status_code == 200
    assert client.get("/api/v1/admin/inventory", headers=op_h).status_code == 200
    assert client.get("/api/v1/admin/marketplace-orders", headers=op_h).status_code == 200
    assert client.get("/api/v1/admin/auctions/overview", headers=op_h).status_code == 200
    assert client.post("/api/v1/admin/maintenance/release-expired-reservations", headers=op_h).status_code == 200

    for forbidden_path in (
        "/api/v1/admin/listings",
        "/api/v1/moderation/listings",
        "/api/v1/admin/audit-events",
        "/api/v1/admin/users",
    ):
        assert client.get(forbidden_path, headers=op_h).status_code == 403, f"SHOP_OPERATOR must get 403 on {forbidden_path}"

    assert client.post(
        f"/api/v1/moderation/listings/{listing_id}/review",
        headers=op_h,
        json={"decision": "approved", "reason": "Unauthorized operator review"},
    ).status_code == 403


def test_role_workflows_propagate_to_kpis_and_audit_log(seeded_admin_env):
    client, _engine, headers = seeded_admin_env
    admin_h = headers["admin"]
    op_h = headers["operator"]
    mod_h = headers["moderator"]

    # Moderator approves 1 listing and rejects 1 listing
    pending = client.get("/api/v1/admin/listings", params={"status": "pending"}, headers=mod_h).json()["items"]
    assert len(pending) == 4

    approve_res = client.post(
        f"/api/v1/moderation/listings/{pending[0]['id']}/review",
        headers=mod_h,
        json={"decision": "approved", "reason": "Đủ ảnh kiểm định 6 góc và mô tả rõ ràng"},
    )
    assert approve_res.status_code == 200

    reject_res = client.post(
        f"/api/v1/moderation/listings/{pending[1]['id']}/review",
        headers=mod_h,
        json={"decision": "rejected", "reason": "Cần ảnh cận cảnh vết xước mặt đáy"},
    )
    assert reject_res.status_code == 200

    updated_listings = client.get("/api/v1/admin/listings", params={"status": "all"}, headers=mod_h).json()
    assert updated_listings["counts"]["pending"] == 2
    assert updated_listings["counts"]["approved"] == 201
    assert updated_listings["counts"]["rejected"] == 3

    # Shop Operator dispatches a paid order and restocks low-stock SKU H2H-CUR-03-01
    bb_orders = client.get("/api/v1/admin/orders", params={"status": "paid"}, headers=op_h).json()["items"]
    ship_res = client.post(
        f"/api/v1/shop/orders/{bb_orders[0]['id']}/shipment",
        headers=op_h,
        json={"carrier_code": "GHTK", "tracking_number": "GHTK-H2H-9901"},
    )
    assert ship_res.status_code == 200
    assert ship_res.json()["status"] == "ready_to_ship"

    inv_items = client.get("/api/v1/admin/inventory", headers=op_h).json()["items"]
    low_sku = next(item for item in inv_items if item["sku_code"] == "H2H-CUR-03-01")
    restock_res = client.post(
        f"/api/v1/shop/inventory/{low_sku['sku_id']}/adjust",
        headers=op_h,
        json={"quantity_delta": 5, "reason": "Nhập bổ sung kho Blindbox Sưu tầm Độc bản"},
    )
    assert restock_res.status_code == 200
    assert restock_res.json()["on_hand_qty"] == 9

    # Overview and Audit log reflect all 4 live operational mutations
    ov = client.get("/api/v1/admin/overview", headers=admin_h).json()
    assert ov["kpis"]["listings_pending"] == 2
    assert ov["kpis"]["blindbox_ready_to_dispatch"] == 4
    assert ov["kpis"]["low_stock_sku_count"] == 0
    assert ov["kpis"]["total_audit_events"] == 12

    audit = client.get("/api/v1/admin/audit-events", params={"limit": 10}, headers=admin_h).json()
    recent_codes = {item["action_code"] for item in audit["items"][:4]}
    assert {"AUCTION_LISTING_REVIEW", "SHOP_SHIPMENT_CREATE", "SHOP_INVENTORY_ADJUST"} <= recent_codes


def test_admin_endpoints_are_n_plus_one_free(seeded_admin_env):
    client, engine, headers = seeded_admin_env
    admin_h = headers["admin"]
    query_count = 0

    def _count_queries(*_args):
        nonlocal query_count
        query_count += 1

    event.listen(engine, "before_cursor_execute", _count_queries)
    try:
        checks = [
            ("/api/v1/admin/overview", {}, 25),
            ("/api/v1/admin/orders", {"limit": 50}, 8),
            ("/api/v1/admin/inventory", {}, 5),
            ("/api/v1/admin/marketplace-orders", {"limit": 30}, 8),
            ("/api/v1/admin/listings", {"status": "all", "limit": 40}, 10),
            ("/api/v1/admin/auctions/overview", {}, 12),
            ("/api/v1/admin/audit-events", {"limit": 40}, 5),
            ("/api/v1/admin/users", {"limit": 50}, 12),
        ]
        for path, params, max_queries in checks:
            query_count = 0
            res = client.get(path, params=params, headers=admin_h)
            assert res.status_code == 200, f"{path}: {res.text}"
            assert query_count <= max_queries, f"Expected <= {max_queries} SQL queries for {path}, got {query_count}"
    finally:
        event.remove(engine, "before_cursor_execute", _count_queries)
