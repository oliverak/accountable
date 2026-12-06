from fastapi.testclient import TestClient

from helpers import contact, deal, ok, org


def test_create_uses_stage_probability_and_goes_to_end(client: TestClient) -> None:
    a = org(client)
    first = deal(client, a["id"], "One", stage="proposal")
    second = deal(client, a["id"], "Two", stage="proposal")
    other = deal(client, a["id"], "Three", stage="new")
    assert first["probability"] == 50 and first["position"] == 0
    assert second["position"] == 1
    assert other["position"] == 0 and other["probability"] == 10


def test_create_keeps_entered_probability(client: TestClient) -> None:
    a = org(client)
    assert deal(client, a["id"], stage="qualified", probability=40)["probability"] == 40


def test_create_closed_deal(client: TestClient) -> None:
    a = org(client)
    won = deal(client, a["id"], stage="won", probability=20, closed_reason="Good fit")
    assert won["probability"] == 100
    assert won["close_date"] == "2026-12-05"
    assert won["closed_reason"] == "Good fit"
    opened = deal(client, a["id"], "Open", closed_reason="ignored")
    assert opened["closed_reason"] is None


def test_money_and_expected_revenue(client: TestClient) -> None:
    a = org(client)
    created = deal(client, a["id"], stage="proposal", value=12500.55)
    assert created["value"] == 12500.55
    assert (
        created["expected_revenue"] == 6250.28
    )  # half of 1,250,055 cents, rounded half up


def test_list_and_detail_names(client: TestClient) -> None:
    a = org(client)
    c = contact(client, "Ann", organization_id=a["id"])
    created = deal(client, a["id"], main_contact_id=c["id"], close_date="2026-12-01")
    rows = ok(client.get("/api/deals"))
    assert rows[0]["organization_name"] == "Acme"
    assert rows[0]["main_contact_name"] == "Ann"
    assert rows[0]["is_late"] is True
    detail = ok(client.get(f"/api/deals/{created['id']}"))
    assert detail["timeline"] == []


def test_late_only_for_open_deals_before_today(client: TestClient) -> None:
    a = org(client)
    assert deal(client, a["id"], "Today", close_date="2026-12-05")["is_late"] is False
    assert deal(client, a["id"], "Past", close_date="2026-12-04")["is_late"] is True
    assert deal(client, a["id"], "None")["is_late"] is False
    assert (
        deal(client, a["id"], "Lost", stage="lost", close_date="2026-11-01")["is_late"]
        is False
    )


def test_update_fields(client: TestClient) -> None:
    a = org(client)
    b = org(client, "Beta")
    created = deal(client, a["id"])
    updated = ok(
        client.patch(
            f"/api/deals/{created['id']}",
            json={
                "name": "Bigger",
                "value": 9000,
                "organization_id": b["id"],
                "close_date": "2027-01-31",
            },
        )
    )
    assert updated["name"] == "Bigger"
    assert updated["value"] == 9000
    assert updated["organization_name"] == "Beta"
    assert updated["close_date"] == "2027-01-31"


def test_orphaned_deal_can_still_be_edited(client: TestClient) -> None:
    a = org(client)
    created = deal(client, a["id"])
    ok(client.delete(f"/api/organizations/{a['id']}"), 204)
    updated = ok(client.patch(f"/api/deals/{created['id']}", json={"value": 50}))
    assert updated["organization_id"] is None and updated["value"] == 50


def test_delete_reindexes_column(client: TestClient) -> None:
    a = org(client)
    first = deal(client, a["id"], "One")
    second = deal(client, a["id"], "Two")
    ok(client.delete(f"/api/deals/{first['id']}"), 204)
    assert ok(client.get(f"/api/deals/{second['id']}"))["position"] == 0
    assert client.get(f"/api/deals/{first['id']}").status_code == 404
