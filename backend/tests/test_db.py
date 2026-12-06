from datetime import UTC, datetime
from pathlib import Path

import sqlalchemy as sa
from fastapi.testclient import TestClient
from sqlalchemy.engine import Engine

from accountable import db
from accountable.main import create_app

NOW = datetime(2026, 12, 5, 9, 0, tzinfo=UTC)
STAMP = {"created_at": NOW, "updated_at": NOW}


def test_tables_are_created(engine: Engine) -> None:
    names = set(sa.inspect(engine).get_table_names())
    assert {"organizations", "contacts", "deals", "activities"} <= names


def test_indexes_exist(engine: Engine) -> None:
    inspector = sa.inspect(engine)
    deal_indexes = {tuple(i["column_names"]) for i in inspector.get_indexes("deals")}
    assert ("stage", "position") in deal_indexes
    assert ("organization_id",) in deal_indexes
    assert ("main_contact_id",) in deal_indexes
    activity_indexes = {
        tuple(i["column_names"]) for i in inspector.get_indexes("activities")
    }
    assert {
        ("occurred_at",),
        ("follow_up_date",),
        ("contact_id",),
        ("deal_id",),
    } <= activity_indexes


def test_foreign_keys_are_on(engine: Engine) -> None:
    with engine.connect() as conn:
        assert conn.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1


def _insert_graph(conn: sa.Connection) -> None:
    conn.execute(sa.insert(db.organizations), {"id": 1, "name": "Acme", **STAMP})
    conn.execute(
        sa.insert(db.contacts),
        {"id": 1, "name": "Ann", "organization_id": 1, "status": "lead", **STAMP},
    )
    conn.execute(
        sa.insert(db.deals),
        {
            "id": 1,
            "name": "Acme renewal",
            "organization_id": 1,
            "main_contact_id": 1,
            "stage": "new",
            "value_cents": 100_000,
            "probability": 10,
            "position": 0,
            **STAMP,
        },
    )
    conn.execute(
        sa.insert(db.activities),
        [
            {
                "id": 1,
                "type": "note",
                "description": "x",
                "occurred_at": NOW,
                "contact_id": 1,
                "deal_id": None,
                "subject_label": "Ann",
                **STAMP,
            },
            {
                "id": 2,
                "type": "call",
                "description": "y",
                "occurred_at": NOW,
                "contact_id": None,
                "deal_id": 1,
                "subject_label": "Acme renewal",
                **STAMP,
            },
        ],
    )


def test_deleting_an_organization_nulls_its_children(engine: Engine) -> None:
    with engine.begin() as conn:
        _insert_graph(conn)
        conn.execute(sa.delete(db.organizations).where(db.organizations.c.id == 1))
        assert conn.execute(sa.select(db.contacts.c.organization_id)).scalar() is None
        assert conn.execute(sa.select(db.deals.c.organization_id)).scalar() is None


def test_deleting_a_contact_nulls_deal_and_activity_links(engine: Engine) -> None:
    with engine.begin() as conn:
        _insert_graph(conn)
        conn.execute(sa.delete(db.contacts).where(db.contacts.c.id == 1))
        assert conn.execute(sa.select(db.deals.c.main_contact_id)).scalar() is None
        row = conn.execute(
            sa.select(db.activities).where(db.activities.c.id == 1)
        ).one()
        assert row.contact_id is None
        assert row.subject_label == "Ann"


def test_deleting_a_deal_nulls_activity_links(engine: Engine) -> None:
    with engine.begin() as conn:
        _insert_graph(conn)
        conn.execute(sa.delete(db.deals).where(db.deals.c.id == 1))
        row = conn.execute(
            sa.select(db.activities).where(db.activities.c.id == 2)
        ).one()
        assert row.deal_id is None


def test_timestamps_round_trip_as_utc(engine: Engine) -> None:
    with engine.begin() as conn:
        _insert_graph(conn)
        stored = conn.exec_driver_sql(
            "SELECT occurred_at FROM activities WHERE id = 1"
        ).scalar()
        loaded = conn.execute(sa.select(db.activities.c.occurred_at).limit(1)).scalar()
    assert stored == "2026-12-05T09:00:00Z"
    assert loaded == NOW


def test_new_database_file_is_seeded_on_start(tmp_path: Path) -> None:
    path = tmp_path / "fresh.db"
    with TestClient(create_app(path)) as client:
        assert client.get("/api/health").status_code == 200
        with client.app.state.engine.connect() as conn:
            assert (
                conn.execute(sa.select(sa.func.count()).select_from(db.deals)).scalar()
                == 40
            )


def test_existing_database_is_not_reseeded(client: TestClient) -> None:
    with client.app.state.engine.connect() as conn:
        assert (
            conn.execute(sa.select(sa.func.count()).select_from(db.deals)).scalar() == 0
        )
