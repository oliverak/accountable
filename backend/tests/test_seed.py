from collections import Counter
from datetime import date, timedelta
from pathlib import Path

import sqlalchemy as sa
from sqlalchemy.engine import Engine

from accountable import db
from accountable.seed import main as seed_main
from accountable.seed import seed
from accountable.services.stages import OPEN_STAGES, STAGES

TODAY = date(2026, 12, 5)


def _rows(engine: Engine, table: sa.Table) -> list[dict]:
    with engine.connect() as conn:
        return [
            dict(r._mapping)
            for r in conn.execute(sa.select(table).order_by(table.c.id))
        ]


def test_counts(seeded_engine: Engine) -> None:
    assert len(_rows(seeded_engine, db.organizations)) == 15
    assert len(_rows(seeded_engine, db.contacts)) == 40
    assert len(_rows(seeded_engine, db.deals)) == 40
    assert 100 <= len(_rows(seeded_engine, db.activities)) <= 140


def test_organizations_cover_six_industries(seeded_engine: Engine) -> None:
    orgs = _rows(seeded_engine, db.organizations)
    assert len({o["industry"] for o in orgs}) >= 6
    assert all(o["website"].startswith("https://") for o in orgs)


def test_contact_statuses_and_unaffiliated(seeded_engine: Engine) -> None:
    contacts = _rows(seeded_engine, db.contacts)
    statuses = Counter(c["status"] for c in contacts)
    assert statuses == {"lead": 15, "qualified": 10, "customer": 15}
    assert 3 <= sum(c["organization_id"] is None for c in contacts) <= 4


def test_every_stage_present_with_spec_counts(seeded_engine: Engine) -> None:
    deals = _rows(seeded_engine, db.deals)
    stages = Counter(d["stage"] for d in deals)
    assert set(stages) == set(STAGES)
    assert stages["won"] == 12
    assert stages["lost"] == 6
    assert sum(stages[s] for s in OPEN_STAGES) == 22
    assert all(200_000 <= d["value_cents"] <= 12_000_000 for d in deals)


def test_positions_are_contiguous_per_stage(seeded_engine: Engine) -> None:
    deals = _rows(seeded_engine, db.deals)
    for stage in STAGES:
        positions = sorted(d["position"] for d in deals if d["stage"] == stage)
        assert positions == list(range(len(positions)))


def test_probabilities_match_stage_defaults(seeded_engine: Engine) -> None:
    defaults = {
        "new": 10,
        "qualified": 25,
        "proposal": 50,
        "negotiation": 75,
        "won": 100,
        "lost": 0,
    }
    for deal in _rows(seeded_engine, db.deals):
        assert deal["probability"] == defaults[deal["stage"]]


def test_closed_deals_spread_over_past_12_months(seeded_engine: Engine) -> None:
    closed = [
        d for d in _rows(seeded_engine, db.deals) if d["stage"] in ("won", "lost")
    ]
    year_ago = TODAY - timedelta(days=365)
    assert all(year_ago < d["close_date"] <= TODAY for d in closed)
    won_months = {
        (d["close_date"].year, d["close_date"].month)
        for d in closed
        if d["stage"] == "won"
    }
    assert len(won_months) >= 10
    assert sum(d["closed_reason"] is not None for d in closed) > len(closed) / 2


def test_open_deals_close_within_3_months_and_4_are_late(seeded_engine: Engine) -> None:
    open_deals = [
        d for d in _rows(seeded_engine, db.deals) if d["stage"] in OPEN_STAGES
    ]
    late = [d for d in open_deals if d["close_date"] < TODAY]
    assert len(late) == 4
    assert all(d["close_date"] <= TODAY + timedelta(days=92) for d in open_deals)
    assert all(d["closed_reason"] is None for d in open_deals)


def test_won_deals_have_customer_contacts(seeded_engine: Engine) -> None:
    contacts = {c["id"]: c for c in _rows(seeded_engine, db.contacts)}
    for deal in _rows(seeded_engine, db.deals):
        if deal["stage"] == "won":
            assert deal["main_contact_id"] is not None
            assert contacts[deal["main_contact_id"]]["status"] == "customer"


def test_every_deal_has_an_organization(seeded_engine: Engine) -> None:
    assert all(d["organization_id"] is not None for d in _rows(seeded_engine, db.deals))


def test_activity_mix_and_links(seeded_engine: Engine) -> None:
    activities = _rows(seeded_engine, db.activities)
    types = Counter(a["type"] for a in activities)
    assert set(types) == {"note", "call", "email", "stage_change"}
    for a in activities:
        assert (a["contact_id"] is not None) or (a["deal_id"] is not None)
        assert a["subject_label"]
        assert a["occurred_at"].date() <= TODAY + timedelta(days=1)
    oldest = min(a["occurred_at"] for a in activities if a["type"] != "stage_change")
    assert oldest.date() >= TODAY - timedelta(days=366)


def test_stage_changes_match_deal_history(seeded_engine: Engine) -> None:
    deals = {d["id"]: d for d in _rows(seeded_engine, db.deals)}
    changes = [
        a for a in _rows(seeded_engine, db.activities) if a["type"] == "stage_change"
    ]
    labels = {"New", "Qualified", "Proposal", "Negotiation", "Won", "Lost"}
    by_deal: dict[int, list[dict]] = {}
    for change in changes:
        by_deal.setdefault(change["deal_id"], []).append(change)
        assert change["description"].startswith("Moved from ")
        old, new = change["description"].removeprefix("Moved from ").split(" to ")
        assert {old, new} <= labels
    for deal_id, entries in by_deal.items():
        latest = max(entries, key=lambda e: (e["occurred_at"], e["id"]))
        assert latest["description"].endswith(f" to {deals[deal_id]['stage'].title()}")
    for deal in deals.values():
        if deal["stage"] in ("won", "lost"):
            assert deal["id"] in by_deal


def test_follow_ups(seeded_engine: Engine) -> None:
    follow_ups = [a for a in _rows(seeded_engine, db.activities) if a["follow_up_date"]]
    open_ = [a for a in follow_ups if not a["follow_up_done"]]
    assert len(open_) == 10
    assert sum(a["follow_up_date"] < TODAY for a in open_) == 4
    assert sum(a["follow_up_date"] == TODAY for a in open_) == 2
    assert sum(a["follow_up_date"] > TODAY for a in open_) == 4
    assert any(a["follow_up_done"] for a in follow_ups)


def test_same_output_on_every_run(engine: Engine) -> None:
    seed(engine)
    first = {t.name: _rows(engine, t) for t in db.metadata.sorted_tables}
    seed(engine)
    second = {t.name: _rows(engine, t) for t in db.metadata.sorted_tables}
    assert first == second


def test_empty_option(seeded_engine: Engine) -> None:
    seed(seeded_engine, empty=True)
    for table in db.metadata.sorted_tables:
        assert _rows(seeded_engine, table) == []


def test_command_line_uses_accountable_db(tmp_path: Path, monkeypatch) -> None:
    path = tmp_path / "cli.db"
    monkeypatch.setenv("ACCOUNTABLE_DB", str(path))
    seed_main([])
    engine = db.make_engine(path)
    assert len(_rows(engine, db.deals)) == 40
    engine.dispose()
    seed_main(["--empty"])
    engine = db.make_engine(path)
    assert _rows(engine, db.deals) == []
    engine.dispose()
