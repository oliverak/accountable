import pytest
from fastapi.testclient import TestClient

from helpers import activity, contact, deal, ok, org


@pytest.fixture
def data(client: TestClient) -> dict:
    a = org(client)
    ids = {}
    # Closed deals. The window is Jan to Dec 2026; the comparison is 2025.
    for name, stage, value, close in [
        ("W-dec", "won", 1000, "2026-12-02"),
        ("W-mar", "won", 2000, "2026-03-15"),
        ("W-prev-dec", "won", 500, "2025-12-31"),
        ("W-prev-jan", "won", 300, "2025-01-01"),
        ("W-old", "won", 700, "2024-12-31"),
        ("L-dec", "lost", 400, "2026-12-01"),
        ("L-prev", "lost", 100, "2025-06-01"),
    ]:
        ids[name] = deal(
            client, a["id"], name, stage=stage, value=value, close_date=close
        )["id"]
    deal(client, a["id"], "New", stage="new", value=1000)
    deal(client, a["id"], "Qual", stage="qualified", value=2000, probability=40)
    deal(client, a["id"], "Prop", stage="proposal", value=3000, close_date="2026-12-01")
    deal(
        client, a["id"], "Neg", stage="negotiation", value=4000, close_date="2026-12-20"
    )
    return ids


def test_revenue_and_win_rate(client: TestClient, data: dict) -> None:
    revenue = ok(client.get("/api/dashboard"))["revenue"]
    assert revenue["won_value"] == 3000
    assert revenue["won_count"] == 2
    assert revenue["lost_count"] == 1
    assert revenue["win_rate"] == pytest.approx(2 / 3)
    assert revenue["previous"] == {
        "won_value": 800,
        "won_count": 2,
        "lost_count": 1,
        "win_rate": pytest.approx(2 / 3),
    }


def test_monthly_series(client: TestClient, data: dict) -> None:
    months = ok(client.get("/api/dashboard"))["months"]
    assert [m["month"] for m in months] == [f"2026-{n:02d}" for n in range(1, 13)]
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-12"] == {
        "month": "2026-12",
        "revenue_won": 1000,
        "deals_won": 1,
        "deals_lost": 1,
    }
    assert by_month["2026-03"]["revenue_won"] == 2000
    assert sum(m["revenue_won"] for m in months) == 3000


def test_open_pipeline_and_expected_revenue(client: TestClient, data: dict) -> None:
    open_ = ok(client.get("/api/dashboard"))["open"]
    assert open_["value"] == 10000
    assert open_["count"] == 4
    assert open_["late_count"] == 1
    assert open_["expected_revenue"] == 100 + 800 + 1500 + 3000  # open deals only
    assert [
        (s["stage"], s["value"], s["expected_revenue"]) for s in open_["by_stage"]
    ] == [
        ("new", 1000, 100),
        ("qualified", 2000, 800),
        ("proposal", 3000, 1500),
        ("negotiation", 4000, 3000),
    ]
    assert [d["name"] for d in open_["closing_soon"]] == ["Neg"]


def test_funnel_counts_stage_or_later_without_lost(
    client: TestClient, data: dict
) -> None:
    funnel = ok(client.get("/api/dashboard"))["funnel"]
    won_total = 1000 + 2000 + 500 + 300 + 700
    assert [(f["stage"], f["value"]) for f in funnel] == [
        ("new", 10000 + won_total),
        ("qualified", 9000 + won_total),
        ("proposal", 7000 + won_total),
        ("negotiation", 4000 + won_total),
        ("won", won_total),
    ]
    assert funnel[0]["share_of_previous"] is None
    assert funnel[1]["share_of_previous"] == pytest.approx(13500 / 14500)


def test_follow_ups_overdue_first(client: TestClient) -> None:
    c = contact(client, "Ann")
    upcoming = activity(
        client, "Upcoming", contact_id=c["id"], follow_up_date="2026-12-10"
    )
    overdue = activity(
        client, "Overdue", contact_id=c["id"], follow_up_date="2026-11-28"
    )
    today = activity(client, "Today", contact_id=c["id"], follow_up_date="2026-12-05")
    done = activity(client, "Done", contact_id=c["id"], follow_up_date="2026-11-01")
    ok(client.patch(f"/api/activities/{done['id']}", json={"follow_up_done": True}))
    activity(client, "No follow-up", contact_id=c["id"])
    follow_ups = ok(client.get("/api/dashboard"))["follow_ups"]
    assert [(f["id"], f["due_state"], f["due_in_days"]) for f in follow_ups] == [
        (overdue["id"], "overdue", -7),
        (today["id"], "today", 0),
        (upcoming["id"], "upcoming", 5),
    ]
    assert follow_ups[0]["contact_name"] == "Ann"


def test_recent_activity_ten_newest_including_unlinked(client: TestClient) -> None:
    c = contact(client, "Ann")
    gone = contact(client, "Gone")
    for day in range(1, 12):
        activity(
            client,
            f"Day {day}",
            contact_id=c["id"],
            occurred_at=f"2026-11-{day:02d}T09:00:00Z",
        )
    activity(
        client, "Latest", contact_id=gone["id"], occurred_at="2026-12-04T09:00:00Z"
    )
    ok(client.delete(f"/api/contacts/{gone['id']}"), 204)
    recent = ok(client.get("/api/dashboard"))["recent_activity"]
    assert len(recent) == 10
    assert recent[0]["description"] == "Latest"
    assert recent[0]["contact_id"] is None and recent[0]["subject_label"] == "Gone"
    assert [r["description"] for r in recent[1:]] == [
        f"Day {d}" for d in range(11, 2, -1)
    ]


def test_empty_database_gives_zeros(client: TestClient) -> None:
    body = ok(client.get("/api/dashboard"))
    assert body["today"] == "2026-12-05"
    assert body["revenue"]["won_value"] == 0 and body["revenue"]["win_rate"] is None
    assert len(body["months"]) == 12 and all(
        m["revenue_won"] == 0 for m in body["months"]
    )
    assert body["open"]["value"] == 0 and body["open"]["closing_soon"] == []
    assert all(f["value"] == 0 for f in body["funnel"])
    assert body["follow_ups"] == [] and body["recent_activity"] == []


def test_seeded_dashboard_loads(seeded_engine, db_path) -> None:
    from accountable.main import create_app

    with TestClient(create_app(db_path)) as seeded:
        body = ok(seeded.get("/api/dashboard"))
    assert body["revenue"]["won_count"] == 12
    assert body["open"]["count"] == 22 and body["open"]["late_count"] == 4
    assert [f["due_state"] for f in body["follow_ups"]].count("overdue") == 4
    assert len(body["recent_activity"]) == 10
