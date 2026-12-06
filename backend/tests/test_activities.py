from fastapi.testclient import TestClient

from helpers import activity, contact, deal, get_deal, move, ok, org


def test_create_on_contact(client: TestClient) -> None:
    c = contact(client, "Ann")
    created = activity(
        client, "Intro call", contact_id=c["id"], follow_up_date="2026-12-10"
    )
    assert created["contact_name"] == "Ann"
    assert created["subject_label"] == "Ann"
    assert created["deal_id"] is None
    assert created["follow_up_date"] == "2026-12-10"
    assert created["follow_up_done"] is False
    assert created["occurred_at"].startswith("2026-12-01T10:00:00")


def test_create_on_deal(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"], "Renewal")
    created = activity(client, "Sent proposal", type="email", deal_id=d["id"])
    assert created["deal_name"] == "Renewal" and created["subject_label"] == "Renewal"
    assert get_deal(client, d["id"])["timeline"][0]["id"] == created["id"]


def test_link_must_exist(client: TestClient) -> None:
    body = {"type": "note", "description": "x", "occurred_at": "2026-12-01T10:00:00Z"}
    response = client.post("/api/activities", json={**body, "contact_id": 9})
    assert response.status_code == 422 and response.json()["errors"] == {
        "contact_id": "Contact not found"
    }
    response = client.post("/api/activities", json={**body, "deal_id": 9})
    assert response.json()["errors"] == {"deal_id": "Deal not found"}


def test_local_time_without_offset_is_accepted(client: TestClient) -> None:
    c = contact(client)
    created = activity(client, occurred_at="2026-12-01T10:00", contact_id=c["id"])
    assert created["occurred_at"]


def test_edit_and_delete(client: TestClient) -> None:
    c = contact(client)
    created = activity(client, contact_id=c["id"])
    updated = ok(
        client.patch(
            f"/api/activities/{created['id']}",
            json={
                "type": "note",
                "description": "Changed",
                "follow_up_date": "2026-12-20",
            },
        )
    )
    assert updated["type"] == "note"
    assert updated["description"] == "Changed"
    assert updated["follow_up_date"] == "2026-12-20"
    assert (
        client.patch(
            f"/api/activities/{created['id']}", json={"description": ""}
        ).status_code
        == 422
    )
    ok(client.delete(f"/api/activities/{created['id']}"), 204)
    assert ok(client.get(f"/api/contacts/{c['id']}"))["timeline"] == []
    assert client.delete(f"/api/activities/{created['id']}").status_code == 404


def test_follow_up_mark_done(client: TestClient) -> None:
    c = contact(client)
    created = activity(client, contact_id=c["id"], follow_up_date="2026-12-03")
    assert [f["id"] for f in ok(client.get("/api/dashboard"))["follow_ups"]] == [
        created["id"]
    ]
    done = ok(
        client.patch(f"/api/activities/{created['id']}", json={"follow_up_done": True})
    )
    assert done["follow_up_done"] is True
    assert ok(client.get("/api/dashboard"))["follow_ups"] == []


def test_stage_change_entries_are_protected(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"])
    move(client, d["id"], "qualified", 0)
    entry = get_deal(client, d["id"])["timeline"][0]
    assert entry["type"] == "stage_change"
    assert (
        client.patch(
            f"/api/activities/{entry['id']}", json={"description": "x"}
        ).status_code
        == 400
    )
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 400
    body = {
        "type": "stage_change",
        "description": "x",
        "occurred_at": "2026-12-01T10:00:00Z",
        "deal_id": d["id"],
    }
    assert client.post("/api/activities", json=body).status_code == 422
