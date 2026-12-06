from __future__ import annotations

from datetime import datetime, timedelta, timezone
from uuid import UUID, uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event, select
from sqlalchemy.orm import Session

from app.core.cache import CacheAdapter
from app.core.reservations import release_expired_reservations
from app.db.base import Base
import app.db.models  # noqa: F401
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
    AuctionRoomLot,
    AuctionRoomParticipant,
    RecommerceOrder,
    RecommerceProduct,
)
from app.db.models.operations import AuditEvent, PaymentAttempt
from app.db.models.storefront import JournalPost
from app.db.session import get_session
from app.main import app


def _register_and_auth(client: TestClient, email: str, display_name: str, password: str = "secure123") -> tuple[str, dict[str, str]]:
    res = client.post("/api/v1/auth/register", json={
        "email": email,
        "password": password,
        "display_name": display_name,
    })
    assert res.status_code == 201, res.text
    data = res.json()
    return data["user_id"], {"Authorization": f"Bearer {data['access_token']}"}


def _assign_role(engine, user_id: str, code: str) -> None:
    with Session(engine) as db:
        role = db.execute(select(Role).where(Role.code == code)).scalar_one_or_none()
        if role is None:
            role = Role(code=code, name=f"Role {code}")
            db.add(role)
            db.flush()
        db.add(UserRole(user_id=UUID(user_id), role_id=role.id))
        db.commit()


@pytest.fixture()
def hardened_env(tmp_path):
    engine = create_engine(
        f"sqlite+pysqlite:///{tmp_path / 'hardening.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)

    now = datetime.now(timezone.utc)
    with Session(engine) as db:
        category = Category(name="Collectibles", slug="collectibles", is_active=True)
        brand = Brand(name="H2H Studio", slug="h2h-studio", is_active=True)
        seller_user = User(email_normalized="own-seller@example.test", display_name="Own Seller")
        db.add_all([category, brand, seller_user])
        db.flush()

        seller = SellerProfile(
            user_id=seller_user.id,
            seller_name="Own Seller Studio",
            onboarding_status="active",
        )
        db.add(seller)
        db.flush()

        bb_product = BlindboxProduct(
            brand_id=brand.id,
            category_id=category.id,
            title="Hardening Mystery Box",
            slug="hardening-mystery-box",
            description="Test blindbox product for regression checks.",
            status="active",
            published_at=now,
        )
        db.add(bb_product)
        db.flush()

        bb_sku = BlindboxSku(
            product_id=bb_product.id,
            sku_code="H2H-HARDEN-01",
            variant_label="Single",
            price_minor=200_000,
            currency_code="VND",
            status="active",
        )
        db.add(bb_sku)
        db.flush()

        db.add(ShopInventory(sku_id=bb_sku.id, on_hand_qty=5, reserved_qty=0, version=0))

        rc_product = RecommerceProduct(
            seller_profile_id=seller.id,
            category_id=category.id,
            title="Vintage Film Camera",
            slug="vintage-film-camera",
            description="Inspected vintage 35mm film camera.",
            condition_code="used_good",
            price_minor=300_000,
            stock_quantity=4,
            reserved_quantity=0,
            status="active",
            published_at=now,
        )
        db.add(rc_product)
        db.flush()

        post = JournalPost(
            slug="hardening-story",
            title="Hardening Story",
            body="Editorial story body for validation tests.",
            status="published",
            published_at=now,
        )
        db.add(post)
        db.commit()

        ids = {
            "category_id": str(category.id),
            "sku_id": str(bb_sku.id),
            "rc_product_id": str(rc_product.id),
            "post_id": str(post.id),
        }

    def override_session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_session] = override_session
    with TestClient(app) as client:
        yield client, engine, ids
    app.dependency_overrides.clear()
    engine.dispose()


def test_payment_bypass_blocked_for_wallet_orders(hardened_env):
    client, _, ids = hardened_env
    _, buyer_headers = _register_and_auth(client, "wallet-guard@example.test", "Wallet Guard")

    # 1. Blindbox wallet order cannot be settled via /simulate
    cart = client.post("/api/v1/blindboxes/carts").json()
    add = client.post(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items",
        params={"guest_token": cart["guest_token"]},
        json={"sku_id": ids["sku_id"], "quantity": 1},
    )
    assert add.status_code == 200
    checkout = client.post(
        "/api/v1/blindboxes/checkout",
        headers=buyer_headers,
        json={
            "cart_id": cart["cart_id"],
            "guest_token": cart["guest_token"],
            "shipping_address": {"recipient_name": "Guard", "address_line": "123 Street"},
            "payment_method": "wallet",
        },
    )
    assert checkout.status_code == 200, checkout.text
    attempt_id = checkout.json()["payment_attempt_id"]
    bypass = client.post(
        f"/api/v1/blindboxes/payment-attempts/{attempt_id}/simulate",
        headers=buyer_headers,
        json={"result": "success"},
    )
    assert bypass.status_code == 409

    # 2. Secondhand wallet order cannot be settled via /confirm
    cart2 = client.post("/api/v1/blindboxes/carts").json()
    add2 = client.post(
        "/api/v1/shopping/cart/items",
        json={
            "cart_id": cart2["cart_id"],
            "guest_token": cart2["guest_token"],
            "product_id": ids["rc_product_id"],
            "quantity": 1,
        },
    )
    assert add2.status_code == 201
    rc_checkout = client.post(
        "/api/v1/shopping/checkout",
        headers=buyer_headers,
        json={
            "cart_id": cart2["cart_id"],
            "guest_token": cart2["guest_token"],
            "shipping_address": {"recipient_name": "Guard", "address_line": "123 Street"},
            "payment_method": "wallet",
        },
    )
    assert rc_checkout.status_code == 201
    rc_bypass = client.post(
        f"/api/v1/shopping/orders/{rc_checkout.json()['order_id']}/confirm",
        headers=buyer_headers,
    )
    assert rc_bypass.status_code == 409


def test_expired_payment_window_blocked_and_reservation_sweeper_restores_stock(hardened_env):
    client, engine, ids = hardened_env
    buyer_id, buyer_headers = _register_and_auth(client, "expiry-buyer@example.test", "Expiry Buyer")
    op_id, op_headers = _register_and_auth(client, "expiry-op@example.test", "Shop Operator")
    _assign_role(engine, op_id, "SHOP_OPERATOR")

    client.post("/api/v1/wallet/topup", headers=buyer_headers, json={"amount_minor": 5_000_000})

    # Create a Blindbox wallet order + a Blindbox COD order
    def _create_bb_order(method: str) -> dict:
        cart = client.post("/api/v1/blindboxes/carts").json()
        assert client.post(
            f"/api/v1/blindboxes/carts/{cart['cart_id']}/items",
            params={"guest_token": cart["guest_token"]},
            json={"sku_id": ids["sku_id"], "quantity": 1},
        ).status_code == 200
        res = client.post(
            "/api/v1/blindboxes/checkout",
            headers=buyer_headers,
            json={
                "cart_id": cart["cart_id"],
                "guest_token": cart["guest_token"],
                "shipping_address": {"address_line": "Expiry St"},
                "payment_method": method,
            },
        )
        assert res.status_code == 200, res.text
        return res.json()

    bb_wallet = _create_bb_order("wallet")
    bb_cod = _create_bb_order("cod")

    # Create a Secondhand wallet order reserving 2 units
    rc_cart = client.post("/api/v1/blindboxes/carts").json()
    assert client.post(
        "/api/v1/shopping/cart/items",
        json={
            "cart_id": rc_cart["cart_id"],
            "guest_token": rc_cart["guest_token"],
            "product_id": ids["rc_product_id"],
            "quantity": 2,
        },
    ).status_code == 201
    rc_order = client.post(
        "/api/v1/shopping/checkout",
        headers=buyer_headers,
        json={
            "cart_id": rc_cart["cart_id"],
            "guest_token": rc_cart["guest_token"],
            "shipping_address": {"address_line": "Expiry St"},
            "payment_method": "wallet",
        },
    ).json()

    # Backdate payment_due_at and reservation expires_at
    past = datetime.now(timezone.utc) - timedelta(minutes=5)
    with Session(engine) as db:
        for order_id in (bb_wallet["order_id"], bb_cod["order_id"]):
            order = db.get(ShopOrder, UUID(order_id))
            order.payment_due_at = past
        for reservation in db.execute(select(InventoryReservation)).scalars().all():
            reservation.expires_at = past
        rc = db.get(RecommerceOrder, UUID(rc_order["order_id"]))
        rc.payment_due_at = past
        db.commit()

    # Payment attempts after deadline must fail with 409
    assert client.post(f"/api/v1/blindboxes/orders/{bb_wallet['order_id']}/pay-wallet", headers=buyer_headers).status_code == 409
    assert client.post(f"/api/v1/blindboxes/orders/{bb_cod['order_id']}/confirm-cod", headers=buyer_headers).status_code == 409
    assert client.post(f"/api/v1/shopping/orders/{rc_order['order_id']}/pay-wallet", headers=buyer_headers).status_code == 409

    # Maintenance endpoint requires staff role
    assert client.post("/api/v1/admin/maintenance/release-expired-reservations", headers=buyer_headers).status_code == 403

    # Trigger sweeper as SHOP_OPERATOR
    swept = client.post("/api/v1/admin/maintenance/release-expired-reservations", headers=op_headers)
    assert swept.status_code == 200, swept.text
    body = swept.json()
    assert body["shop_orders_expired"] == 2
    assert body["shop_units_released"] == 2
    assert body["recommerce_orders_expired"] == 1
    assert body["recommerce_units_released"] == 2

    # Verify inventory restored and orders/reservations marked expired
    with Session(engine) as db:
        inv = db.get(ShopInventory, UUID(ids["sku_id"]))
        assert inv.on_hand_qty == 5
        assert inv.reserved_qty == 0
        rc_prod = db.get(RecommerceProduct, UUID(ids["rc_product_id"]))
        assert rc_prod.stock_quantity == 4
        assert rc_prod.reserved_quantity == 0
        for resv in db.execute(select(InventoryReservation)).scalars().all():
            assert resv.status == "expired"
            assert resv.released_at is not None
        for attempt in db.execute(select(PaymentAttempt)).scalars().all():
            assert attempt.status == "expired"

    # Re-running sweeper is idempotent
    swept_again = client.post("/api/v1/admin/maintenance/release-expired-reservations", headers=op_headers).json()
    assert swept_again["shop_orders_expired"] == 0
    assert swept_again["recommerce_orders_expired"] == 0


def test_blindbox_patch_cart_item_rejects_over_stock(hardened_env):
    client, _, ids = hardened_env
    cart = client.post("/api/v1/blindboxes/carts").json()
    assert client.post(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items",
        params={"guest_token": cart["guest_token"]},
        json={"sku_id": ids["sku_id"], "quantity": 1},
    ).status_code == 200

    over = client.patch(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items/{ids['sku_id']}",
        params={"guest_token": cart["guest_token"], "quantity": 10},
    )
    assert over.status_code == 409

    ok = client.patch(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items/{ids['sku_id']}",
        params={"guest_token": cart["guest_token"], "quantity": 5},
    )
    assert ok.status_code == 200
    assert ok.json()["quantity"] == 5


def test_auction_self_bidding_blocked_and_winner_balance_settlement(hardened_env):
    client, engine, ids = hardened_env
    seller_id, seller_headers = _register_and_auth(client, "auction-owner@example.test", "Auction Owner")
    bidder_id, bidder_headers = _register_and_auth(client, "auction-winner@example.test", "Auction Winner")
    mod_id, mod_headers = _register_and_auth(client, "auction-mod@example.test", "Auction Mod")
    _assign_role(engine, mod_id, "MODERATOR")

    now = datetime.now(timezone.utc)
    with Session(engine) as db:
        seller_profile = SellerProfile(
            user_id=UUID(seller_id),
            seller_name="Owner Boutique",
            onboarding_status="active",
        )
        db.add(seller_profile)
        db.flush()
        listing = AuctionListing(
            seller_profile_id=seller_profile.id,
            category_id=UUID(ids["category_id"]),
            title="Rare Mechanical Watch",
            description="Serviced vintage mechanical watch with box.",
            condition_code="used_good",
            status="active",
            moderation_status="approved",
            approved_at=now,
        )
        db.add(listing)
        db.flush()
        session = AuctionSession(
            listing_id=listing.id,
            status="live",
            starting_bid_minor=500_000,
            minimum_increment_minor=50_000,
            currency_code="VND",
            starts_at=now - timedelta(minutes=10),
            ends_at=now + timedelta(minutes=10),
            bid_rule_version="v1",
            anti_sniping_window_seconds=0,
            anti_sniping_extension_seconds=0,
        )
        db.add(session)
        db.commit()
        session_id = str(session.id)

    # Seller cannot bid on their own listing
    self_bid = client.post(
        f"/api/v1/auctions/{session_id}/bids",
        headers=seller_headers,
        json={"amount_minor": 500_000},
    )
    assert self_bid.status_code == 403

    # Legitimate bidder wins
    valid_bid = client.post(
        f"/api/v1/auctions/{session_id}/bids",
        headers=bidder_headers,
        json={"amount_minor": 600_000, "idempotency_key": "win-bid-1"},
    )
    assert valid_bid.status_code == 201

    # End session & settle
    with Session(engine) as db:
        s = db.get(AuctionSession, UUID(session_id))
        s.ends_at = datetime.now(timezone.utc) - timedelta(seconds=5)
        db.commit()

    settled = client.post(f"/api/v1/auctions/{session_id}/settle", headers=mod_headers)
    assert settled.status_code == 200, settled.text
    order_id = settled.json()["auction_order_id"]

    # Buyer can list their won auction order
    my_orders = client.get("/api/v1/auctions/orders/me", headers=bidder_headers)
    assert my_orders.status_code == 200
    assert len(my_orders.json()["items"]) == 1
    assert my_orders.json()["items"][0]["remaining_due_minor"] == 600_000

    # Paying without enough wallet balance returns 409
    insufficient = client.post(f"/api/v1/auctions/orders/{order_id}/pay-wallet", headers=bidder_headers)
    assert insufficient.status_code == 409

    # Top up & pay via wallet
    client.post("/api/v1/wallet/topup", headers=bidder_headers, json={"amount_minor": 1_000_000})
    paid = client.post(f"/api/v1/auctions/orders/{order_id}/pay-wallet", headers=bidder_headers)
    assert paid.status_code == 200, paid.text
    assert paid.json()["order_status"] == "paid"
    assert paid.json()["amount_charged_minor"] == 600_000
    assert paid.json()["idempotent"] is False

    # Re-paying is idempotent and does not double-debit
    paid_again = client.post(f"/api/v1/auctions/orders/{order_id}/pay-wallet", headers=bidder_headers)
    assert paid_again.status_code == 200
    assert paid_again.json()["idempotent"] is True
    assert paid_again.json()["amount_charged_minor"] == 0
    assert client.get("/api/v1/wallet", headers=bidder_headers).json()["balance_minor"] == 400_000


def test_unpaid_room_winner_entry_deposit_is_withheld(hardened_env):
    client, engine, ids = hardened_env
    winner_id, winner_headers = _register_and_auth(client, "unpaid-winner@example.test", "Unpaid Winner")
    now = datetime.now(timezone.utc)

    with Session(engine) as db:
        seller = db.execute(select(SellerProfile)).scalars().first()
        listing = AuctionListing(
            seller_profile_id=seller.id,
            category_id=UUID(ids["category_id"]),
            title="Unpaid Room Lot",
            description="Lot used to verify unpaid winner cannot refund entry deposit.",
            condition_code="used_good",
            status="active",
            moderation_status="approved",
            approved_at=now,
        )
        db.add(listing)
        db.flush()
        session = AuctionSession(
            listing_id=listing.id,
            status="ended_with_winner",
            starting_bid_minor=200_000,
            minimum_increment_minor=10_000,
            currency_code="VND",
            starts_at=now - timedelta(hours=1),
            ends_at=now - timedelta(minutes=10),
        )
        db.add(session)
        db.flush()
        room = AuctionRoom(
            title="Completed Room With Unpaid Lot",
            status="completed",
            entry_deposit_minor=25_000,
            entry_deposit_rate_bps=500,
            lot_deposit_rate_bps=1000,
            countdown_seconds=10,
            callout_interval_seconds=5,
            current_position=1,
            starts_at=now - timedelta(hours=1),
            ends_at=now - timedelta(minutes=5),
        )
        db.add(room)
        db.flush()
        db.add(AuctionRoomLot(
            room_id=room.id,
            auction_session_id=session.id,
            position=1,
            status="awaiting_product_deposit",
            winner_user_id=UUID(winner_id),
            product_deposit_minor=20_000,
        ))
        db.add(AuctionRoomParticipant(
            room_id=room.id,
            user_id=UUID(winner_id),
            entry_deposit_minor=25_000,
            status="active",
            deposit_paid_at=now - timedelta(hours=1),
        ))
        db.commit()
        room_id = str(room.id)

    refund = client.post(f"/api/v1/auctions/rooms/{room_id}/entry-deposit/refund", headers=winner_headers)
    assert refund.status_code == 409


def test_workflows_audit_rejection_cod_shipment_and_recommerce_orders(hardened_env):
    client, engine, ids = hardened_env
    buyer_id, buyer_headers = _register_and_auth(client, "wf-buyer@example.test", "WF Buyer")
    staff_id, staff_headers = _register_and_auth(client, "wf-staff@example.test", "WF Staff")
    _assign_role(engine, staff_id, "ADMIN")

    # 1. Listing creation validates category exists
    with Session(engine) as db:
        db.add(SellerProfile(user_id=UUID(buyer_id), seller_name="WF Seller", onboarding_status="active"))
        db.commit()

    bad_cat = client.post(
        "/api/v1/seller/listings",
        headers=buyer_headers,
        json={
            "category_id": str(uuid4()),
            "title": "Valid Vintage Jacket",
            "description": "Clean vintage jacket in great condition.",
            "condition_code": "used_good",
        },
    )
    assert bad_cat.status_code == 404

    created_listing = client.post(
        "/api/v1/seller/listings",
        headers=buyer_headers,
        json={
            "category_id": ids["category_id"],
            "title": "Valid Vintage Jacket",
            "description": "Clean vintage jacket in great condition.",
            "condition_code": "used_good",
        },
    )
    assert created_listing.status_code == 200
    listing_id = created_listing.json()["listing_id"]

    # Reject listing -> status becomes rejected & audit before_data records pending_review
    rejected = client.post(
        f"/api/v1/moderation/listings/{listing_id}/review",
        headers=staff_headers,
        json={"decision": "rejected", "reason": "Missing verification photos"},
    )
    assert rejected.status_code == 200
    with Session(engine) as db:
        listing = db.get(AuctionListing, UUID(listing_id))
        assert listing.status == "rejected"
        assert listing.moderation_status == "rejected"
        audit = db.execute(
            select(AuditEvent).where(AuditEvent.entity_id == UUID(listing_id))
        ).scalar_one()
        assert audit.before_data == {"moderation_status": "pending_review"}
        assert audit.after_data == {"moderation_status": "rejected"}

    # 2. COD Blindbox order can be shipped & transitions to ready_to_ship
    cart = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        f"/api/v1/blindboxes/carts/{cart['cart_id']}/items",
        params={"guest_token": cart["guest_token"]},
        json={"sku_id": ids["sku_id"], "quantity": 1},
    )
    order = client.post(
        "/api/v1/blindboxes/checkout",
        headers=buyer_headers,
        json={
            "cart_id": cart["cart_id"],
            "guest_token": cart["guest_token"],
            "shipping_address": {"address_line": "COD Street"},
            "payment_method": "cod",
        },
    ).json()
    assert client.post(f"/api/v1/blindboxes/orders/{order['order_id']}/confirm-cod", headers=buyer_headers).status_code == 200

    blank_ship = client.post(
        f"/api/v1/shop/orders/{order['order_id']}/shipment",
        headers=staff_headers,
        json={"carrier_code": "  ", "tracking_number": "  "},
    )
    assert blank_ship.status_code == 422

    shipment = client.post(
        f"/api/v1/shop/orders/{order['order_id']}/shipment",
        headers=staff_headers,
        json={"carrier_code": "GHN", "tracking_number": "GHN-H2H-001"},
    )
    assert shipment.status_code == 200
    with Session(engine) as db:
        shop_order = db.get(ShopOrder, UUID(order["order_id"]))
        assert shop_order.status == "ready_to_ship"

    # 3. Secondhand order visibility for buyer & shop operator
    rc_cart = client.post("/api/v1/blindboxes/carts").json()
    client.post(
        "/api/v1/shopping/cart/items",
        json={
            "cart_id": rc_cart["cart_id"],
            "guest_token": rc_cart["guest_token"],
            "product_id": ids["rc_product_id"],
            "quantity": 1,
        },
    )
    rc_order = client.post(
        "/api/v1/shopping/checkout",
        headers=buyer_headers,
        json={
            "cart_id": rc_cart["cart_id"],
            "guest_token": rc_cart["guest_token"],
            "shipping_address": {"address_line": "RC Street"},
            "payment_method": "cod",
        },
    )
    assert rc_order.status_code == 201

    assert len(client.get("/api/v1/buyer/recommerce-orders", headers=buyer_headers).json()["items"]) == 1
    assert client.get("/api/v1/shop/recommerce-orders", headers=buyer_headers).status_code == 403
    assert len(client.get("/api/v1/shop/recommerce-orders", headers=staff_headers).json()["items"]) == 1


def test_whitespace_and_email_validation_hardening(hardened_env):
    client, _, ids = hardened_env

    # Whitespace display_name rejected
    assert client.post("/api/v1/auth/register", json={
        "email": "valid@example.test", "password": "secure123", "display_name": "    ",
    }).status_code == 422

    # Invalid emails rejected
    for bad_email in ("user@nodot", "bad email@example.test", "@example.test"):
        assert client.post("/api/v1/auth/register", json={
            "email": bad_email, "password": "secure123", "display_name": "Valid Name",
        }).status_code == 422

    _, headers = _register_and_auth(client, "clean-user@example.test", "Clean User")

    # Whitespace seller name rejected
    assert client.post("/api/v1/seller/onboarding", headers=headers, json={
        "seller_name": "   ",
    }).status_code == 422

    # Whitespace journal comment rejected
    assert client.post(f"/api/v1/journal/{ids['post_id']}/comments", headers=headers, json={
        "body": "      ",
    }).status_code == 422


def test_wallet_overdraft_protection_and_ledger_integrity(hardened_env):
    client, engine, _ = hardened_env
    user_id, headers = _register_and_auth(client, "ledger@example.test", "Ledger User")

    # Simulate concurrent first-time wallet creation race across two DB sessions
    from app.storefront.wallet import get_or_create_wallet
    with Session(engine) as s1, Session(engine) as s2:
        w1 = get_or_create_wallet(s1, UUID(user_id))
        s1.commit()
        w2 = get_or_create_wallet(s2, UUID(user_id))
        s2.commit()
        assert w1.id == w2.id

    assert client.post("/api/v1/wallet/topup", headers=headers, json={"amount_minor": 200_000}).status_code == 200
    assert client.post("/api/v1/wallet/withdraw", headers=headers, json={"amount_minor": 150_000}).status_code == 200
    assert client.post("/api/v1/wallet/withdraw", headers=headers, json={"amount_minor": 60_000}).status_code == 409

    wallet = client.get("/api/v1/wallet", headers=headers).json()
    assert wallet["balance_minor"] == 50_000

    txs = client.get("/api/v1/wallet/transactions", headers=headers).json()["items"]
    assert len(txs) == 2
    assert {tx["balance_after_minor"] for tx in txs} == {200_000, 50_000}


def test_cache_prefix_invalidation_fail_open_and_with_stub():
    adapter = CacheAdapter()
    adapter._redis = None
    assert adapter.delete_prefix("blindbox:catalog:") == 0

    class _FakeRedis:
        def __init__(self) -> None:
            self.store = {
                "blindbox:catalog:v3:20:0": "{}",
                "blindbox:catalog:v3:20:20": "{}",
                "other:key": "keep",
            }

        def scan_iter(self, match: str, count: int = 100):
            prefix = match.rstrip("*")
            for key in list(self.store):
                if key.startswith(prefix):
                    yield key

        def delete(self, *keys: str) -> int:
            removed = 0
            for key in keys:
                if key in self.store:
                    del self.store[key]
                    removed += 1
            return removed

    fake = _FakeRedis()
    adapter._redis = fake
    deleted = adapter.delete_prefix("blindbox:catalog:")
    assert deleted == 2
    assert list(fake.store.keys()) == ["other:key"]


def test_live_seeded_api_smoke_e2e(tmp_path):
    from scripts.seed_demo import (
        seed_auction_rooms,
        seed_auctions,
        seed_blindboxes,
        seed_journal,
        seed_journal_engagement,
        seed_shopping_products,
        seed_staff_accounts,
    )

    engine = create_engine(
        f"sqlite+pysqlite:///{tmp_path / 'smoke-seeded.db'}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)

    with Session(engine) as db:
        seed_blindboxes(db)
        seed_auctions(db)
        seed_shopping_products(db)
        seed_auction_rooms(db)
        seed_journal(db)
        seed_journal_engagement(db)
        seed_staff_accounts(db)
        db.commit()

    def override_session():
        with Session(engine) as db:
            yield db

    app.dependency_overrides[get_session] = override_session
    try:
        with TestClient(app) as client:
            query_count = 0

            def _count_queries(*_args):
                nonlocal query_count
                query_count += 1

            event.listen(engine, "before_cursor_execute", _count_queries)
            try:
                assert client.get("/health").status_code == 200
                assert client.get("/api/v1").status_code == 200

                query_count = 0
                bb = client.get("/api/v1/blindboxes")
                assert bb.status_code == 200
                assert len(bb.json()["items"]) == 5
                assert query_count <= 5, f"Expected bulk blindbox query <=5, got {query_count}"

                query_count = 0
                rc = client.get("/api/v1/shopping/products", params={"limit": 24})
                assert rc.status_code == 200
                assert rc.json()["total"] >= 200
                assert len(rc.json()["items"]) == 24
                assert query_count <= 10, f"Expected bulk shopping query <=10 for 24 items, got {query_count}"

                query_count = 0
                standalone_auctions = client.get("/api/v1/auctions", params={"limit": 20})
                assert standalone_auctions.status_code == 200
                assert len(standalone_auctions.json()["items"]) >= 1
                assert query_count <= 8, f"Expected bulk auctions query <=8 for 20 items, got {query_count}"

                query_count = 0
                rooms = client.get("/api/v1/auctions/rooms")
                assert rooms.status_code == 200
                assert len(rooms.json()["items"]) == 5
                assert query_count <= 4, f"Expected bulk rooms query <=4, got {query_count}"

                first_room_id = rooms.json()["items"][0]["room_id"]
                room_detail = client.get(f"/api/v1/auctions/rooms/{first_room_id}")
                assert room_detail.status_code == 200
                assert len(room_detail.json()["lots"]) >= 3

                journal = client.get("/api/v1/journal")
                assert journal.status_code == 200
                assert len(journal.json()["items"]) >= 1

                cats = client.get("/api/v1/categories")
                assert cats.status_code == 200
                assert len(cats.json()["items"]) == 10
            finally:
                event.remove(engine, "before_cursor_execute", _count_queries)

            # Verify reservation sweeper runs cleanly on full seeded database
            with Session(engine) as db:
                swept = release_expired_reservations(db)
                assert swept["shop_orders_expired"] == 0
                assert swept["recommerce_orders_expired"] == 0
                assert swept["auction_orders_expired"] == 0
    finally:
        app.dependency_overrides.clear()
        engine.dispose()
