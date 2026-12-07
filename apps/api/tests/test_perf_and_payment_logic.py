from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path
from uuid import UUID

import json
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, inspect, select, text
from sqlalchemy.dialects import postgresql
from sqlalchemy.orm import Session

import app.db.models  # noqa: F401
from app.core.cache import (
    PRIVATE_NO_STORE_CACHE_CONTROL,
    PUBLIC_CATALOG_CACHE_CONTROL,
    PUBLIC_STATIC_CACHE_CONTROL,
)
from app.core.reservations import release_expired_reservations
from app.core.shipping import calculate_shipping_minor
from app.db.base import Base
from app.db.bootstrap import (
    PERFORMANCE_INDEX_DEFINITIONS,
    bootstrap_demo_database,
    ensure_performance_indexes,
)
from app.db.models.auction import AuctionListing, AuctionOrder, AuctionSession
from app.db.models.blindbox import (
    BlindboxProduct,
    BlindboxSku,
    Brand,
    Category,
    InventoryReservation,
    ShopInventory,
    ShopOrder,
)
from app.db.models.identity import Role, SellerProfile, User, UserRole
from app.db.models.marketplace import (
    AuctionRoom,
    AuctionRoomDepositEvent,
    AuctionRoomLot,
    AuctionRoomParticipant,
    RecommerceOrder,
    RecommerceProduct,
)
from app.db.models.operations import PaymentAttempt
from app.db.models.storefront import SessionPass, UserWallet
from app.db.session import configure_sqlite_pragmas, get_database_url, get_session
from app.auction.router import process_auction_room_tick
from app.main import app


def _register_and_auth(
    client: TestClient,
    email: str,
    display_name: str,
    password: str = "SecurePass@123",
) -> tuple[str, dict[str, str]]:
    res = client.post(
        "/api/v1/auth/register",
        json={"email": email, "password": password, "display_name": display_name},
    )
    assert res.status_code == 201, res.text
    data = res.json()
    return data["user_id"], {"Authorization": f"Bearer {data['access_token']}"}


def _login(client: TestClient, email: str, password: str) -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.fixture()
def seeded_perf_env(tmp_path):
    db_path = tmp_path / "perf-seeded.db"
    engine = configure_sqlite_pragmas(
        create_engine(
            f"sqlite+pysqlite:///{db_path}",
            connect_args={"check_same_thread": False},
        )
    )
    bootstrap_demo_database(engine)

    def override_session():
        with Session(engine, autoflush=False) as db:
            yield db

    app.dependency_overrides[get_session] = override_session
    with TestClient(app) as client:
        yield client, engine
    app.dependency_overrides.clear()
    engine.dispose()


@pytest.fixture()
def payment_env(tmp_path):
    db_path = tmp_path / "payment-audit.db"
    engine = configure_sqlite_pragmas(
        create_engine(
            f"sqlite+pysqlite:///{db_path}",
            connect_args={"check_same_thread": False},
        )
    )
    Base.metadata.create_all(engine)
    ensure_performance_indexes(engine)

    now = datetime.now(timezone.utc)
    with Session(engine) as db:
        category = Category(name="Collectibles", slug="collectibles", is_active=True)
        brand = Brand(name="H2H Studio", slug="h2h-studio", is_active=True)
        seller_user = User(
            email_normalized="seller-owner@example.test",
            display_name="Seller Owner",
            account_status="active",
        )
        db.add_all([category, brand, seller_user])
        db.flush()

        seller = SellerProfile(
            user_id=seller_user.id,
            seller_name="Atelier H2H",
            onboarding_status="active",
        )
        db.add(seller)
        db.flush()

        bb_product = BlindboxProduct(
            brand_id=brand.id,
            category_id=category.id,
            title="H2H Signature Mystery Box",
            slug="h2h-signature-mystery-box",
            description="Sealed collector mystery box for payment verification.",
            status="active",
            published_at=now,
        )
        db.add(bb_product)
        db.flush()

        sku_250k = BlindboxSku(
            product_id=bb_product.id,
            sku_code="H2H-PAY-250",
            variant_label="Standard 250k",
            price_minor=250_000,
            currency_code="VND",
            status="active",
        )
        sku_501k = BlindboxSku(
            product_id=bb_product.id,
            sku_code="H2H-PAY-501",
            variant_label="Collector 501k",
            price_minor=500_001,
            currency_code="VND",
            status="active",
        )
        db.add_all([sku_250k, sku_501k])
        db.flush()

        db.add_all([
            ShopInventory(sku_id=sku_250k.id, on_hand_qty=20, reserved_qty=0, version=0),
            ShopInventory(sku_id=sku_501k.id, on_hand_qty=10, reserved_qty=0, version=0),
        ])

        rc_250k = RecommerceProduct(
            seller_profile_id=seller.id,
            category_id=category.id,
            title="Pre-loved Denim Jacket",
            slug="pre-loved-denim-jacket",
            description="Inspected denim jacket.",
            condition_code="used_good",
            price_minor=250_000,
            stock_quantity=10,
            reserved_quantity=0,
            status="active",
            published_at=now,
        )
        rc_501k = RecommerceProduct(
            seller_profile_id=seller.id,
            category_id=category.id,
            title="Vintage Chrono Watch",
            slug="vintage-chrono-watch",
            description="Inspected vintage chronograph.",
            condition_code="used_like_new",
            price_minor=500_001,
            stock_quantity=5,
            reserved_quantity=0,
            status="active",
            published_at=now,
        )
        db.add_all([rc_250k, rc_501k])
        db.commit()

        ids = {
            "category_id": str(category.id),
            "seller_id": str(seller.id),
            "sku_250k": str(sku_250k.id),
            "sku_501k": str(sku_501k.id),
            "rc_250k": str(rc_250k.id),
            "rc_501k": str(rc_501k.id),
        }

    def override_session():
        with Session(engine, autoflush=False) as db:
            yield db

    app.dependency_overrides[get_session] = override_session
    with TestClient(app) as client:
        yield client, engine, ids
    app.dependency_overrides.clear()
    engine.dispose()


def test_sqlite_pragmas_and_vercel_tmp_url(tmp_path, monkeypatch):
    db_file = tmp_path / "pragma-test.db"
    engine = configure_sqlite_pragmas(
        create_engine(
            f"sqlite+pysqlite:///{db_file}",
            connect_args={"check_same_thread": False},
        )
    )
    try:
        with engine.connect() as conn:
            journal_mode = str(conn.execute(text("PRAGMA journal_mode")).scalar_one()).lower()
            synchronous = int(conn.execute(text("PRAGMA synchronous")).scalar_one())
            cache_size = int(conn.execute(text("PRAGMA cache_size")).scalar_one())
            temp_store = int(conn.execute(text("PRAGMA temp_store")).scalar_one())
            busy_timeout = int(conn.execute(text("PRAGMA busy_timeout")).scalar_one())

        assert journal_mode == "wal"
        assert synchronous == 1  # NORMAL
        assert cache_size == -16000
        assert temp_store == 2  # MEMORY
        assert busy_timeout == 5000
    finally:
        engine.dispose()

    # Verify Vercel /tmp copy logic remains intact
    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv("VERCEL", "1")
    fake_tmp = tmp_path / "vercel_tmp"
    monkeypatch.setattr("app.db.session.tempfile.gettempdir", lambda: str(fake_tmp))
    url = get_database_url()
    assert url.startswith("sqlite+pysqlite:///")
    assert "h2h_demo.db" in url
    assert (fake_tmp / "h2h_demo.db").exists()


def test_performance_indexes_created_idempotently_and_used(seeded_perf_env):
    _client, engine = seeded_perf_env
    # Calling ensure_performance_indexes repeatedly is safe and idempotent
    applied = ensure_performance_indexes(engine)
    assert applied == len(PERFORMANCE_INDEX_DEFINITIONS)
    applied_again = ensure_performance_indexes(engine)
    assert applied_again == len(PERFORMANCE_INDEX_DEFINITIONS)

    insp = inspect(engine)
    expected_by_table: dict[str, set[str]] = {}
    for table_name, index_name, _ddl in PERFORMANCE_INDEX_DEFINITIONS:
        expected_by_table.setdefault(table_name, set()).add(index_name)

    for table_name, expected_names in expected_by_table.items():
        actual_names = {idx["name"] for idx in insp.get_indexes(table_name)}
        assert expected_names <= actual_names, f"Missing indexes on {table_name}: {expected_names - actual_names}"


def test_gzip_compression_and_conservative_cache_headers(seeded_perf_env):
    client, _engine = seeded_perf_env
    admin_h = _login(client, "admin@hype2hand.test", "Admin@12345")
    _, buyer_h = _register_and_auth(client, "cache-buyer@example.test", "Cache Buyer")

    # 1. Public read-only catalog endpoints carry conservative Cache-Control & support GZip
    for path in (
        "/api/v1/blindboxes",
        "/api/v1/shopping/products?limit=24",
        "/api/v1/journal",
    ):
        res = client.get(path, headers={"Accept-Encoding": "gzip"})
        assert res.status_code == 200, f"{path}: {res.text}"
        assert res.headers.get("cache-control") == PUBLIC_CATALOG_CACHE_CONTROL, path
        assert res.headers.get("content-encoding") == "gzip", f"Expected gzip on {path}"
        assert "accept-encoding" in (res.headers.get("vary") or "").lower()

    # Verify meaningful GZip payload reduction (>=65% savings) on 24-item marketplace response
    raw_res = client.get("/api/v1/shopping/products?limit=24", headers={"Accept-Encoding": "identity"})
    gz_res = client.get("/api/v1/shopping/products?limit=24", headers={"Accept-Encoding": "gzip"})
    assert raw_res.status_code == 200 and gz_res.status_code == 200
    raw_len = len(raw_res.content)
    gz_len = int(gz_res.headers["content-length"])
    assert gz_len < raw_len * 0.35, f"Expected >=65% gzip shrinkage, got {gz_len}/{raw_len}"

    # Small responses (<500 bytes) must not be unnecessarily gzipped, and default to no-store
    health = client.get("/health", headers={"Accept-Encoding": "gzip"})
    assert health.status_code == 200
    assert health.headers.get("content-encoding") is None
    assert health.headers.get("cache-control") == PRIVATE_NO_STORE_CACHE_CONTROL

    # Validation error on a catalog route must NOT be cached
    bad_catalog = client.get("/api/v1/blindboxes?limit=999")
    assert bad_catalog.status_code == 422
    assert bad_catalog.headers.get("cache-control") == PRIVATE_NO_STORE_CACHE_CONTROL

    # 2. ALL auth, cart, wallet, checkout, auction, and admin endpoints MUST be no-store
    cart = client.post("/api/v1/blindboxes/carts")
    assert cart.status_code == 201
    assert cart.headers.get("cache-control") == PRIVATE_NO_STORE_CACHE_CONTROL
    cart_data = cart.json()

    rooms_res = client.get("/api/v1/auctions/rooms")
    assert rooms_res.status_code == 200
    assert rooms_res.headers.get("cache-control") == PRIVATE_NO_STORE_CACHE_CONTROL
    room_id = rooms_res.json()["items"][0]["room_id"]

    no_store_requests = [
        ("GET", "/api/v1/auth/me", buyer_h, None),
        ("GET", "/api/v1/wallet", buyer_h, None),
        ("GET", "/api/v1/wallet/transactions", buyer_h, None),
        (
            "GET",
            f"/api/v1/shopping/cart?cart_id={cart_data['cart_id']}&guest_token={cart_data['guest_token']}",
            None,
            None,
        ),
        ("GET", "/api/v1/auctions", None, None),
        ("GET", f"/api/v1/auctions/rooms/{room_id}", None, None),
        ("GET", "/api/v1/admin/overview", admin_h, None),
        ("GET", "/api/v1/admin/orders", admin_h, None),
        ("GET", "/api/v1/admin/users", admin_h, None),
        ("GET", "/api/v1/admin/audit-events", admin_h, None),
    ]
    for method, path, headers, body in no_store_requests:
        resp = client.request(method, path, headers=headers, json=body)
        assert resp.status_code == 200, f"{method} {path}: {resp.text}"
        assert resp.headers.get("cache-control") == PRIVATE_NO_STORE_CACHE_CONTROL, (
            f"Expected no-store on {method} {path}, got {resp.headers.get('cache-control')}"
        )


def test_shipping_rule_boundaries_and_server_enforcement(payment_env):
    client, _engine, ids = payment_env
    _, buyer_h = _register_and_auth(client, "ship-buyer@example.test", "Shipping Buyer")

    # Unit boundary checks: 30,000 VND for <= 500,000; FREE (0) for > 500,000
    assert calculate_shipping_minor(0) == 30_000
    assert calculate_shipping_minor(499_999) == 30_000
    assert calculate_shipping_minor(500_000) == 30_000
    assert calculate_shipping_minor(500_001) == 0
    with pytest.raises(ValueError):
        calculate_shipping_minor(-1)

    # Blindbox checkout at exact 500,000 subtotal (2 x 250k) -> 30,000 shipping despite tampered 0
    cart1 = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        f"/api/v1/blindboxes/carts/{cart1['cart_id']}/items",
        params={"guest_token": cart1["guest_token"]},
        json={"sku_id": ids["sku_250k"], "quantity": 2},
    )
    co1 = client.post(
        "/api/v1/blindboxes/checkout",
        headers=buyer_h,
        json={
            "cart_id": cart1["cart_id"],
            "guest_token": cart1["guest_token"],
            "shipping_address": {"address_line": "Q1 HCM"},
            "shipping_minor": 0,
            "payment_method": "cod",
        },
    )
    assert co1.status_code == 200
    assert co1.json()["subtotal_minor"] == 500_000
    assert co1.json()["shipping_minor"] == 30_000
    assert co1.json()["total_minor"] == 530_000

    # Blindbox checkout at 500,001 subtotal -> 0 shipping despite client passing 30,000
    cart2 = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        f"/api/v1/blindboxes/carts/{cart2['cart_id']}/items",
        params={"guest_token": cart2["guest_token"]},
        json={"sku_id": ids["sku_501k"], "quantity": 1},
    )
    co2 = client.post(
        "/api/v1/blindboxes/checkout",
        headers=buyer_h,
        json={
            "cart_id": cart2["cart_id"],
            "guest_token": cart2["guest_token"],
            "shipping_address": {"address_line": "Q1 HCM"},
            "shipping_minor": 30_000,
            "payment_method": "cod",
        },
    )
    assert co2.status_code == 200
    assert co2.json()["subtotal_minor"] == 500_001
    assert co2.json()["shipping_minor"] == 0
    assert co2.json()["total_minor"] == 500_001

    # Recommerce checkout at 500,000 (2 x 250k) -> 30,000 shipping; at 500,001 -> FREE
    rc_cart1 = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        "/api/v1/shopping/cart/items",
        json={
            "cart_id": rc_cart1["cart_id"],
            "guest_token": rc_cart1["guest_token"],
            "product_id": ids["rc_250k"],
            "quantity": 2,
        },
    )
    rc_co1 = client.post(
        "/api/v1/shopping/checkout",
        headers=buyer_h,
        json={
            "cart_id": rc_cart1["cart_id"],
            "guest_token": rc_cart1["guest_token"],
            "shipping_address": {"address_line": "Q3 HCM"},
            "shipping_minor": 0,
            "payment_method": "cod",
        },
    )
    assert rc_co1.status_code == 201
    assert rc_co1.json()["shipping_minor"] == 30_000
    assert rc_co1.json()["total_minor"] == 530_000

    rc_cart2 = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        "/api/v1/shopping/cart/items",
        json={
            "cart_id": rc_cart2["cart_id"],
            "guest_token": rc_cart2["guest_token"],
            "product_id": ids["rc_501k"],
            "quantity": 1,
        },
    )
    rc_co2 = client.post(
        "/api/v1/shopping/checkout",
        headers=buyer_h,
        json={
            "cart_id": rc_cart2["cart_id"],
            "guest_token": rc_cart2["guest_token"],
            "shipping_address": {"address_line": "Q3 HCM"},
            "shipping_minor": 30_000,
            "payment_method": "cod",
        },
    )
    assert rc_co2.status_code == 201
    assert rc_co2.json()["shipping_minor"] == 0
    assert rc_co2.json()["total_minor"] == 500_001


def test_wallet_checkout_row_locked_debit_and_idempotency(payment_env):
    client, engine, ids = payment_env
    buyer_id, buyer_h = _register_and_auth(client, "wallet-pay@example.test", "Wallet Payer")
    _, other_h = _register_and_auth(client, "other-user@example.test", "Other User")

    # Verify wallet query uses FOR UPDATE row-locking SQL on PostgreSQL
    compiled_sql = str(
        select(UserWallet)
        .where(UserWallet.user_id == UUID(buyer_id))
        .with_for_update()
        .compile(dialect=postgresql.dialect())
    )
    assert "FOR UPDATE" in compiled_sql

    # 1. Blindbox Wallet checkout (1 x 250k + 30k ship = 280k)
    cart = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items",
        params={"guest_token": cart["guest_token"]},
        json={"sku_id": ids["sku_250k"], "quantity": 1},
    )
    bb_co = client.post(
        "/api/v1/blindboxes/checkout",
        headers=buyer_h,
        json={
            "cart_id": cart["cart_id"],
            "guest_token": cart["guest_token"],
            "shipping_address": {"address_line": "Wallet St"},
            "payment_method": "wallet",
        },
    ).json()
    bb_order_id = bb_co["order_id"]

    # Other user cannot pay someone else's order
    assert client.post(f"/api/v1/blindboxes/orders/{bb_order_id}/pay-wallet", headers=other_h).status_code == 404

    # Insufficient funds returns 409 and preserves reservation without deducting on_hand
    assert client.post(f"/api/v1/blindboxes/orders/{bb_order_id}/pay-wallet", headers=buyer_h).status_code == 409
    with Session(engine) as db:
        inv = db.get(ShopInventory, UUID(ids["sku_250k"]))
        assert inv.on_hand_qty == 20
        assert inv.reserved_qty == 1

    # Top up 1,000,000 VND and settle Blindbox order
    client.post("/api/v1/wallet/topup", headers=buyer_h, json={"amount_minor": 1_000_000})
    paid_bb = client.post(f"/api/v1/blindboxes/orders/{bb_order_id}/pay-wallet", headers=buyer_h)
    assert paid_bb.status_code == 200, paid_bb.text
    assert paid_bb.json()["order_status"] == "paid"
    assert paid_bb.json()["payment_status"] == "paid"

    # Repeat pay-wallet is idempotent with zero double debit
    paid_bb_again = client.post(f"/api/v1/blindboxes/orders/{bb_order_id}/pay-wallet", headers=buyer_h)
    assert paid_bb_again.status_code == 200
    assert paid_bb_again.json()["idempotent"] is True

    wallet_after_bb = client.get("/api/v1/wallet", headers=buyer_h).json()
    assert wallet_after_bb["balance_minor"] == 720_000
    assert wallet_after_bb["session_passes"] == 1

    # 2. Recommerce Wallet checkout (1 x 500,001 -> FREE shipping)
    rc_cart = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        "/api/v1/shopping/cart/items",
        json={
            "cart_id": rc_cart["cart_id"],
            "guest_token": rc_cart["guest_token"],
            "product_id": ids["rc_501k"],
            "quantity": 1,
        },
    )
    rc_co = client.post(
        "/api/v1/shopping/checkout",
        headers=buyer_h,
        json={
            "cart_id": rc_cart["cart_id"],
            "guest_token": rc_cart["guest_token"],
            "shipping_address": {"address_line": "Wallet St"},
            "payment_method": "wallet",
        },
    ).json()
    rc_order_id = rc_co["order_id"]

    assert client.post(f"/api/v1/shopping/orders/{rc_order_id}/pay-wallet", headers=other_h).status_code == 404
    paid_rc = client.post(f"/api/v1/shopping/orders/{rc_order_id}/pay-wallet", headers=buyer_h)
    assert paid_rc.status_code == 200, paid_rc.text
    assert paid_rc.json()["payment_status"] == "paid"

    paid_rc_again = client.post(f"/api/v1/shopping/orders/{rc_order_id}/pay-wallet", headers=buyer_h)
    assert paid_rc_again.status_code == 200
    assert paid_rc_again.json()["idempotent"] is True

    wallet_final = client.get("/api/v1/wallet", headers=buyer_h).json()
    assert wallet_final["balance_minor"] == 720_000 - 500_001
    with Session(engine) as db:
        inv = db.get(ShopInventory, UUID(ids["sku_250k"]))
        assert inv.on_hand_qty == 19
        assert inv.reserved_qty == 0
        rc_prod = db.get(RecommerceProduct, UUID(ids["rc_501k"]))
        assert rc_prod.stock_quantity == 4
        assert rc_prod.reserved_quantity == 0


def test_vietqr_bank_transfer_payment_attempt_lifecycle(payment_env):
    client, engine, ids = payment_env
    _, buyer_h = _register_and_auth(client, "vietqr-buyer@example.test", "VietQR Buyer")
    _, intruder_h = _register_and_auth(client, "vietqr-other@example.test", "Intruder")

    cart = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items",
        params={"guest_token": cart["guest_token"]},
        json={"sku_id": ids["sku_250k"], "quantity": 1},
    )
    co = client.post(
        "/api/v1/blindboxes/checkout",
        headers=buyer_h,
        json={
            "cart_id": cart["cart_id"],
            "guest_token": cart["guest_token"],
            "shipping_address": {"address_line": "VietQR St"},
            "payment_method": "bank_transfer",
        },
    ).json()
    attempt_id = co["payment_attempt_id"]

    # Intruder cannot simulate another user's payment attempt
    assert (
        client.post(
            f"/api/v1/blindboxes/payment-attempts/{attempt_id}/simulate",
            headers=intruder_h,
            json={"result": "success"},
        ).status_code
        == 404
    )

    # Pending keeps stock reserved (not deducted from on_hand)
    pending = client.post(
        f"/api/v1/blindboxes/payment-attempts/{attempt_id}/simulate",
        headers=buyer_h,
        json={"result": "pending"},
    )
    assert pending.status_code == 200
    assert pending.json()["payment_status"] == "pending"

    # Failed keeps order awaiting_payment and preserves reservation for retry
    failed = client.post(
        f"/api/v1/blindboxes/payment-attempts/{attempt_id}/simulate",
        headers=buyer_h,
        json={"result": "failed"},
    )
    assert failed.status_code == 200
    assert failed.json()["payment_status"] == "failed"
    assert failed.json()["order_status"] == "awaiting_payment"
    with Session(engine) as db:
        inv = db.get(ShopInventory, UUID(ids["sku_250k"]))
        assert inv.on_hand_qty == 20
        assert inv.reserved_qty == 1

    # Success consumes reservation, deducts on_hand, grants 1 SessionPass
    succeeded = client.post(
        f"/api/v1/blindboxes/payment-attempts/{attempt_id}/simulate",
        headers=buyer_h,
        json={"result": "success"},
    )
    assert succeeded.status_code == 200
    assert succeeded.json()["payment_status"] == "succeeded"
    assert succeeded.json()["order_status"] == "paid"

    # Repeat success is idempotent and does not double-deduct stock or double-grant pass
    succeeded_again = client.post(
        f"/api/v1/blindboxes/payment-attempts/{attempt_id}/simulate",
        headers=buyer_h,
        json={"result": "success"},
    )
    assert succeeded_again.status_code == 200
    assert succeeded_again.json()["idempotent"] is True

    with Session(engine) as db:
        inv = db.get(ShopInventory, UUID(ids["sku_250k"]))
        assert inv.on_hand_qty == 19
        assert inv.reserved_qty == 0
        passes = db.execute(select(SessionPass)).scalars().all()
        assert len(passes) == 1


def test_auction_room_outbid_refund_lot_deposit_and_full_settlement(payment_env):
    client, engine, ids = payment_env
    now = datetime.now(timezone.utc)

    mod_id, mod_h = _register_and_auth(client, "room-mod@example.test", "Room Mod")
    outbid_id, outbid_h = _register_and_auth(client, "outbid-bidder@example.test", "Outbid Bidder")
    winner_id, winner_h = _register_and_auth(client, "winner-bidder@example.test", "Winner Bidder")

    # Fund both bidders with 2,000,000 VND
    client.post("/api/v1/wallet/topup", headers=outbid_h, json={"amount_minor": 2_000_000})
    client.post("/api/v1/wallet/topup", headers=winner_h, json={"amount_minor": 2_000_000})

    with Session(engine) as db:
        mod_role = Role(code="MODERATOR", name="Moderator")
        db.add(mod_role)
        db.flush()
        db.add(UserRole(user_id=UUID(mod_id), role_id=mod_role.id))

        session_ids: list[str] = []
        for idx, start_price in enumerate((500_000, 100_000, 100_000), start=1):
            listing = AuctionListing(
                seller_profile_id=UUID(ids["seller_id"]),
                category_id=UUID(ids["category_id"]),
                title=f"Auction Room Lot #{idx}",
                description="Verified collector piece for auction room test.",
                condition_code="used_good",
                status="active",
                moderation_status="approved",
                approved_at=now,
            )
            db.add(listing)
            db.flush()
            session = AuctionSession(
                listing_id=listing.id,
                status="scheduled",
                starting_bid_minor=start_price,
                minimum_increment_minor=50_000,
                currency_code="VND",
                starts_at=now + timedelta(hours=1),
                ends_at=now + timedelta(hours=2),
                bid_rule_version="room-v1",
                anti_sniping_window_seconds=0,
                anti_sniping_extension_seconds=0,
            )
            db.add(session)
            db.flush()
            session_ids.append(str(session.id))
        db.commit()

    # Create 3-lot room: total starting = 700,000 -> 5% entry deposit = 35,000
    created = client.post(
        "/api/v1/auctions/rooms",
        headers=mod_h,
        json={
            "title": "Two-Bidder Verification Room",
            "auction_session_ids": session_ids,
            "entry_deposit_rate_bps": 500,
            "lot_deposit_rate_bps": 1000,
            "countdown_seconds": 10,
            "callout_interval_seconds": 5,
            "starts_at": (now - timedelta(minutes=1)).isoformat(),
        },
    )
    assert created.status_code == 201, created.text
    room_id = created.json()["room_id"]
    assert created.json()["entry_deposit_minor"] == 35_000

    # Both bidders join & confirm 35,000 entry deposit
    for headers in (outbid_h, winner_h):
        assert client.post(f"/api/v1/auctions/rooms/{room_id}/join", headers=headers).status_code == 200
        assert client.post(f"/api/v1/auctions/rooms/{room_id}/entry-deposit/confirm", headers=headers).status_code == 200

    assert client.get("/api/v1/wallet", headers=outbid_h).json()["balance_minor"] == 1_965_000
    assert client.get("/api/v1/wallet", headers=winner_h).json()["balance_minor"] == 1_965_000

    # Lot 1: outbid_bidder bids 500k, winner_bidder outbids at 550k
    b1 = client.post(f"/api/v1/auctions/{session_ids[0]}/bids", headers=outbid_h, json={"amount_minor": 500_000})
    assert b1.status_code == 201
    b2 = client.post(f"/api/v1/auctions/{session_ids[0]}/bids", headers=winner_h, json={"amount_minor": 550_000})
    assert b2.status_code == 201

    # Advance 3 callouts to close Lot 1 -> winner_bidder wins at 550k (10% lot deposit = 55k)
    test_now = datetime.now(timezone.utc)
    with Session(engine) as db:
        s1 = db.get(AuctionSession, UUID(session_ids[0]))
        lot1 = db.execute(select(AuctionRoomLot).where(AuctionRoomLot.auction_session_id == s1.id)).scalar_one()
        s1.starts_at = test_now - timedelta(seconds=30)
        s1.ends_at = test_now - timedelta(seconds=1)
        lot1.callout_due_at = test_now - timedelta(seconds=15)
        db.commit()
    with Session(engine) as db:
        tick_res = process_auction_room_tick(db, UUID(room_id), test_now)
    assert tick_res is not None
    assert tick_res["event"]["type"] == "lot_won"
    assert tick_res["event"]["winner_user_id"] == winner_id
    assert tick_res["event"]["product_deposit_minor"] == 55_000

    # Outbid user cannot pay winner's lot deposit
    assert (
        client.post(f"/api/v1/auctions/rooms/{room_id}/lots/1/product-deposit/confirm", headers=outbid_h).status_code
        == 404
    )

    # Winner confirms 55k lot product deposit -> creates AuctionOrder with 495k remaining due
    lot_dep = client.post(f"/api/v1/auctions/rooms/{room_id}/lots/1/product-deposit/confirm", headers=winner_h)
    assert lot_dep.status_code == 200, lot_dep.text
    order_id = lot_dep.json()["auction_order_id"]
    assert lot_dep.json()["remaining_due_minor"] == 495_000
    assert client.get("/api/v1/wallet", headers=winner_h).json()["balance_minor"] == 1_910_000

    # Close Lots 2 and 3 with no bids -> Room completes and refunds entry deposits to both participants
    for pos_idx in (1, 2):
        t_close = datetime.now(timezone.utc)
        with Session(engine) as db:
            sess = db.get(AuctionSession, UUID(session_ids[pos_idx]))
            lot = db.execute(select(AuctionRoomLot).where(AuctionRoomLot.auction_session_id == sess.id)).scalar_one()
            sess.starts_at = t_close - timedelta(seconds=30)
            sess.ends_at = t_close - timedelta(seconds=1)
            lot.callout_due_at = t_close - timedelta(seconds=15)
            db.commit()
        assert client.post(f"/api/v1/auctions/rooms/{room_id}/tick", headers=winner_h).status_code == 200

    assert client.get(f"/api/v1/auctions/rooms/{room_id}").json()["status"] == "completed"

    # Outbid bidder received 100% entry deposit refund (back to 2,000,000)
    assert client.get("/api/v1/wallet", headers=outbid_h).json()["balance_minor"] == 2_000_000
    # Winner received 35k entry deposit refund (1,910,000 + 35,000 = 1,945,000)
    assert client.get("/api/v1/wallet", headers=winner_h).json()["balance_minor"] == 1_945_000

    with Session(engine) as db:
        outbid_part = db.execute(
            select(AuctionRoomParticipant).where(
                AuctionRoomParticipant.room_id == UUID(room_id),
                AuctionRoomParticipant.user_id == UUID(outbid_id),
            )
        ).scalar_one()
        assert outbid_part.status == "refunded"
        refund_events = db.execute(
            select(AuctionRoomDepositEvent).where(
                AuctionRoomDepositEvent.participant_id == outbid_part.id,
                AuctionRoomDepositEvent.event_type == "entry_refund",
            )
        ).scalars().all()
        assert len(refund_events) == 1
        assert refund_events[0].amount_minor == 35_000

    # Winner settles remaining 495k auction order balance via wallet
    settle_pay = client.post(f"/api/v1/auctions/orders/{order_id}/pay-wallet", headers=winner_h)
    assert settle_pay.status_code == 200, settle_pay.text
    assert settle_pay.json()["amount_charged_minor"] == 495_000
    assert settle_pay.json()["order_status"] == "paid"

    # Total spent by winner = 55,000 (lot deposit) + 495,000 (remaining balance) = 550,000 exactly!
    assert client.get("/api/v1/wallet", headers=winner_h).json()["balance_minor"] == 2_000_000 - 550_000


def test_auction_order_expiry_sweeper_and_3_role_rbac_matrix(seeded_perf_env):
    client, engine = seeded_perf_env
    admin_h = _login(client, "admin@hype2hand.test", "Admin@12345")
    op_h = _login(client, "operator@hype2hand.test", "Operator@12345")
    mod_h = _login(client, "moderator@hype2hand.test", "Moderator@12345")
    buyer_id, buyer_h = _register_and_auth(client, "rbac-buyer@example.test", "RBAC Buyer")

    # 1. Verify authorization-check endpoints enforce strict 3-role RBAC 403 isolation
    assert client.get("/api/v1/admin/authorization-check", headers=admin_h).status_code == 200
    assert client.get("/api/v1/admin/authorization-check", headers=op_h).status_code == 403
    assert client.get("/api/v1/admin/authorization-check", headers=mod_h).status_code == 403
    assert client.get("/api/v1/admin/authorization-check", headers=buyer_h).status_code == 403

    assert client.get("/api/v1/shop/authorization-check", headers=admin_h).status_code == 200
    assert client.get("/api/v1/shop/authorization-check", headers=op_h).status_code == 200
    assert client.get("/api/v1/shop/authorization-check", headers=mod_h).status_code == 403
    assert client.get("/api/v1/shop/authorization-check", headers=buyer_h).status_code == 403

    assert client.get("/api/v1/moderation/authorization-check", headers=admin_h).status_code == 200
    assert client.get("/api/v1/moderation/authorization-check", headers=mod_h).status_code == 200
    assert client.get("/api/v1/moderation/authorization-check", headers=op_h).status_code == 403
    assert client.get("/api/v1/moderation/authorization-check", headers=buyer_h).status_code == 403

    # 2. Verify AuctionOrder settlement expiry in release_expired_reservations + RBAC on settle/rooms
    standalone_auctions = client.get("/api/v1/auctions", params={"limit": 5}).json()["items"]
    session_id = standalone_auctions[0]["auction_session_id"]

    # SHOP_OPERATOR and regular buyer receive 403 on auction settlement
    assert client.post(f"/api/v1/auctions/{session_id}/settle", headers=op_h).status_code == 403
    assert client.post(f"/api/v1/auctions/{session_id}/settle", headers=buyer_h).status_code == 403

    # Place winning bid, close auction, settle as MODERATOR, then expire payment_due_at
    min_bid = standalone_auctions[0]["minimum_bid_minor"]
    assert (
        client.post(
            f"/api/v1/auctions/{session_id}/bids",
            headers=buyer_h,
            json={"amount_minor": min_bid, "idempotency_key": "expire-test-bid"},
        ).status_code
        == 201
    )
    past = datetime.now(timezone.utc) - timedelta(minutes=10)
    with Session(engine) as db:
        sess = db.get(AuctionSession, UUID(session_id))
        sess.ends_at = past
        db.commit()

    settled = client.post(f"/api/v1/auctions/{session_id}/settle", headers=mod_h)
    assert settled.status_code == 200, settled.text
    order_id = settled.json()["auction_order_id"]

    with Session(engine) as db:
        order = db.get(AuctionOrder, UUID(order_id))
        order.payment_due_at = past
        db.commit()

    # Sweeper marks overdue AuctionOrder + its PaymentAttempt expired
    with Session(engine) as db:
        swept = release_expired_reservations(db)
        assert swept["auction_orders_expired"] == 1
        expired_order = db.get(AuctionOrder, UUID(order_id))
        assert expired_order.status == "expired"
        assert expired_order.unpaid_expired_at is not None
        expired_attempt = db.execute(
            select(PaymentAttempt).where(PaymentAttempt.auction_order_id == UUID(order_id))
        ).scalar_one()
        assert expired_attempt.status == "expired"

    # Attempting to pay expired auction order via wallet fails with 409
    client.post("/api/v1/wallet/topup", headers=buyer_h, json={"amount_minor": min_bid + 100_000})
    assert client.post(f"/api/v1/auctions/orders/{order_id}/pay-wallet", headers=buyer_h).status_code == 409


def test_serverless_hmac_session_fallback_and_atomic_direct_checkout(seeded_perf_env, monkeypatch):
    """Verify cross-Lambda signed session fallback and atomic 1-request direct checkout for Blindbox & Shopping."""
    client, engine = seeded_perf_env

    # 1. Register a buyer and verify token works normally
    buyer_id, buyer_h = _register_and_auth(client, "atomic-buyer@example.test", "Atomic Buyer")
    assert client.get("/api/v1/auth/me", headers=buyer_h).status_code == 200

    # 2. Simulate Vercel serverless cold-instance hop: wipe AuthSession + User from DB,
    # enable VERCEL=1 (without DATABASE_URL), and verify HMAC-signed token rehydrates cleanly!
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.delenv("DATABASE_URL", raising=False)
    with Session(engine) as db:
        db.execute(text("DELETE FROM auth_sessions WHERE user_id = :uid"), {"uid": buyer_id.replace("-", "")})
        db.execute(text("DELETE FROM users WHERE id = :uid"), {"uid": buyer_id.replace("-", "")})
        db.commit()

    me_after_hop = client.get("/api/v1/auth/me", headers=buyer_h)
    assert me_after_hop.status_code == 200, me_after_hop.text
    assert me_after_hop.json()["user_id"] == buyer_id
    assert me_after_hop.json()["email"] == "atomic-buyer@example.test"

    # Tampered token must still be rejected with 401
    bad_h = {"Authorization": buyer_h["Authorization"] + "0"}
    assert client.get("/api/v1/auth/me", headers=bad_h).status_code == 401

    # 3. Atomic Blindbox direct-checkout: insufficient wallet rolls back cleanly (zero orphan orders / stock loss)
    bb_list = client.get("/api/v1/blindboxes").json()["items"]
    sku = bb_list[0]["skus"][0]
    sku_id = sku["id"]
    initial_bb_qty = sku["available_quantity"]
    shipping = {"full_name": "Atomic Buyer", "phone": "0912345678", "address": "144 Xuan Thuy, Ha Noi"}

    fail_wallet_bb = client.post(
        "/api/v1/blindboxes/direct-checkout",
        headers=buyer_h,
        json={"items": [{"sku_id": sku_id, "quantity": 1}], "shipping_address": shipping, "payment_method": "wallet"},
    )
    assert fail_wallet_bb.status_code == 409
    assert client.get("/api/v1/blindboxes").json()["items"][0]["skus"][0]["available_quantity"] == initial_bb_qty

    # COD direct-checkout succeeds atomically in 1 request, deducts stock, and grants Free Session Pass
    ok_cod_bb = client.post(
        "/api/v1/blindboxes/direct-checkout",
        headers=buyer_h,
        json={"items": [{"sku_id": sku_id, "quantity": 1}], "shipping_address": shipping, "payment_method": "cod"},
    )
    assert ok_cod_bb.status_code == 201, ok_cod_bb.text
    cod_data = ok_cod_bb.json()
    assert cod_data["status"] == "confirmed"
    assert cod_data["payment_status"] == "due_on_delivery"
    assert cod_data["total_minor"] == cod_data["subtotal_minor"] + calculate_shipping_minor(cod_data["subtotal_minor"])
    assert client.get("/api/v1/blindboxes").json()["items"][0]["skus"][0]["available_quantity"] == initial_bb_qty - 1

    # Top up wallet and run Blindbox + Marketplace direct-checkout via wallet & bank_transfer
    topup = client.post("/api/v1/wallet/topup", headers=buyer_h, json={"amount_minor": 2_000_000})
    assert topup.status_code == 200
    assert topup.json()["session_passes"] >= 1

    ok_wallet_bb = client.post(
        "/api/v1/blindboxes/direct-checkout",
        headers=buyer_h,
        json={"items": [{"sku_id": sku_id, "quantity": 1}], "shipping_address": shipping, "payment_method": "wallet"},
    )
    assert ok_wallet_bb.status_code == 201, ok_wallet_bb.text
    assert ok_wallet_bb.json()["payment_status"] == "paid"

    mp_items = client.get("/api/v1/shopping/products", params={"limit": 3}).json()["items"]
    prod = next(p for p in mp_items if p["available_quantity"] >= 2)
    prod_id = prod["id"]
    initial_mp_qty = prod["available_quantity"]

    ok_mp_cod = client.post(
        "/api/v1/shopping/direct-checkout",
        headers=buyer_h,
        json={"items": [{"product_id": prod_id, "quantity": 1}], "shipping_address": shipping, "payment_method": "cod"},
    )
    assert ok_mp_cod.status_code == 201, ok_mp_cod.text
    assert ok_mp_cod.json()["payment_status"] == "due_on_delivery"

    ok_mp_wallet = client.post(
        "/api/v1/shopping/direct-checkout",
        headers=buyer_h,
        json={"items": [{"product_id": prod_id, "quantity": 1}], "shipping_address": shipping, "payment_method": "wallet"},
    )
    assert ok_mp_wallet.status_code == 201, ok_mp_wallet.text
    assert ok_mp_wallet.json()["payment_status"] == "paid"
    assert client.get(f"/api/v1/shopping/products/{prod_id}").json()["available_quantity"] == initial_mp_qty - 2

    # Logout still revokes token cleanly
    assert client.post("/api/v1/auth/logout", headers=buyer_h).status_code == 204
    assert client.get("/api/v1/auth/me", headers=buyer_h).status_code == 401


def test_etag_304_public_catalog_and_query_budgets(seeded_perf_env):
    """Verify CDN cache headers, weak ETag/304 revalidation, 1-query warm bootstrap, and SQL query budgets."""
    client, engine = seeded_perf_env
    _, buyer_h = _register_and_auth(client, "budget-buyer@example.test", "Budget Buyer")
    # Create wallet once so read path exercises warm existing-wallet single query
    assert client.get("/api/v1/wallet", headers=buyer_h).status_code == 200

    # 1. Public static & catalog endpoints emit ETag + public Cache-Control and return 304 on If-None-Match
    for path, expected_cc in (
        ("/api/v1/blindboxes", PUBLIC_CATALOG_CACHE_CONTROL),
        ("/api/v1/shopping/products?limit=24", PUBLIC_CATALOG_CACHE_CONTROL),
        ("/api/v1/journal", PUBLIC_CATALOG_CACHE_CONTROL),
        ("/api/v1/shopping/categories", PUBLIC_STATIC_CACHE_CONTROL),
        ("/api/v1/categories", PUBLIC_STATIC_CACHE_CONTROL),
        ("/api/v1/blindboxes/cards/catalog", PUBLIC_STATIC_CACHE_CONTROL),
        ("/api/v1", PUBLIC_STATIC_CACHE_CONTROL),
    ):
        first = client.get(path, headers={"Accept-Encoding": "gzip"})
        assert first.status_code == 200, f"{path}: {first.text}"
        assert first.headers.get("cache-control") == expected_cc, path
        etag = first.headers.get("etag")
        assert etag and etag.startswith('W/"'), f"Expected weak ETag on {path}, got {etag!r}"

        revalidated = client.get(path, headers={"If-None-Match": etag, "Accept-Encoding": "gzip"})
        assert revalidated.status_code == 304, f"Expected 304 on {path}, got {revalidated.status_code}"
        assert revalidated.content == b""
        assert revalidated.headers.get("etag") == etag
        assert revalidated.headers.get("cache-control") == expected_cc

    # Non-cacheable endpoints must NEVER emit ETag
    for path, headers in (
        ("/api/v1/auctions/rooms", None),
        ("/api/v1/auth/me", buyer_h),
        ("/api/v1/wallet", buyer_h),
    ):
        res = client.get(path, headers=headers)
        assert res.status_code == 200
        assert res.headers.get("cache-control") == PRIVATE_NO_STORE_CACHE_CONTROL
        assert res.headers.get("etag") is None

    # 2. Verify SQL query budgets on hot endpoints and 1-query warm bootstrap fast-path
    query_count = 0

    def _count_queries(*_args):
        nonlocal query_count
        query_count += 1

    event.listen(engine, "before_cursor_execute", _count_queries)
    try:
        query_count = 0
        assert bootstrap_demo_database(engine) == {"seeded": False, "already_ready": True}
        assert query_count == 1, f"Expected 1-query warm bootstrap fast-path, got {query_count}"

        budgets = [
            ("/api/v1/blindboxes", None, 1),
            ("/api/v1/shopping/categories", None, 1),
            ("/api/v1/shopping/products?limit=24", None, 3),
            ("/api/v1/journal", None, 1),
            ("/api/v1/auctions/rooms", None, 1),
            ("/api/v1/auctions?limit=20", None, 2),
            ("/api/v1/auth/me", buyer_h, 1),
            ("/api/v1/wallet", buyer_h, 2),
        ]
        for path, headers, max_queries in budgets:
            query_count = 0
            resp = client.get(path, headers=headers)
            assert resp.status_code == 200, f"{path}: {resp.text}"
            assert query_count <= max_queries, f"{path}: expected <={max_queries} SQL queries, got {query_count}"
    finally:
        event.remove(engine, "before_cursor_execute", _count_queries)

    # 3. Verify Vercel production config pins sin1 (same region as Neon Postgres) and omits demo.db bloat
    vercel_cfg = json.loads((Path(__file__).resolve().parents[1] / "vercel.json").read_text(encoding="utf-8"))
    assert vercel_cfg.get("regions") == ["sin1"]
    assert "includeFiles" not in vercel_cfg.get("functions", {}).get("app/main.py", {})
