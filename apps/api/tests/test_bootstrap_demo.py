from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.db.bootstrap import bootstrap_demo_database
from app.db.models.blindbox import BlindboxProduct, CollectorCardSet, CollectorCardTemplate
from app.db.models.identity import Role, User
from app.db.models.marketplace import AuctionRoom, RecommerceProduct
from app.db.models.storefront import JournalPost


def test_bootstrap_demo_database_seeds_fresh_db_and_skips_second_run(tmp_path):
    engine = create_engine(
        f"sqlite+pysqlite:///{tmp_path / 'fresh-bootstrap.db'}",
        connect_args={"check_same_thread": False},
    )
    try:
        first = bootstrap_demo_database(engine)
        assert first["seeded"] is True
        assert first["already_ready"] is False

        with Session(engine) as db:
            assert len(db.execute(select(BlindboxProduct).where(BlindboxProduct.status == "active")).scalars().all()) == 5
            assert len(db.execute(select(AuctionRoom)).scalars().all()) == 5
            assert len(db.execute(select(RecommerceProduct)).scalars().all()) == 200
            assert len(db.execute(select(JournalPost)).scalars().all()) == 5
            assert len(db.execute(select(Role)).scalars().all()) >= 3
            assert len(db.execute(select(CollectorCardSet)).scalars().all()) == 1
            assert len(db.execute(select(CollectorCardTemplate)).scalars().all()) == 64
            emails = set(db.execute(select(User.email_normalized)).scalars().all())
            assert {
                "admin@hype2hand.test",
                "operator@hype2hand.test",
                "moderator@hype2hand.test",
            } <= emails

        second = bootstrap_demo_database(engine)
        assert second == {"seeded": False, "already_ready": True}
    finally:
        engine.dispose()
