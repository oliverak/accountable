from fastapi.testclient import TestClient

from helpers import contact, deal, ok, org


def test_create_defaults_to_lead(client: TestClient) -> None:
    a = org(client)
    created = contact(
        client, "Ann", organization_id=a["id"], job_title="CFO", phone="+1 555"
    )
    assert created["status"] == "lead"
    assert created["organization_name"] == "Acme"


def test_list_and_status_filter(client: TestClient) -> None:
    contact(client, "Ann", status="lead")
    contact(client, "Bob", status="qualified")
    contact(client, "Cy", status="customer")
    assert len(ok(client.get("/api/contacts"))) == 3
    assert [c["name"] for c in ok(client.get("/api/contacts?status=customer"))] == [
        "Cy"
    ]
    assert client.get("/api/contacts?status=vip").status_code == 422


def test_detail(client: TestClient) -> None:
    a = org(client)
    c = contact(client, "Ann", organization_id=a["id"])
    deal(client, a["id"], "Renewal", main_contact_id=c["id"])
    detail = ok(client.get(f"/api/contacts/{c['id']}"))
    assert detail["organization"] == {"id": a["id"], "name": "Acme"}
    assert [d["name"] for d in detail["deals"]] == ["Renewal"]
    assert detail["timeline"] == []
    loner = contact(client, "Bo")
    assert ok(client.get(f"/api/contacts/{loner['id']}"))["organization"] is None


def test_update(client: TestClient) -> None:
    a = org(client)
    c = contact(client, "Ann")
    updated = ok(
        client.patch(
            f"/api/contacts/{c['id']}",
            json={"status": "qualified", "organization_id": a["id"]},
        )
    )
    assert updated["status"] == "qualified"
    assert updated["organization_name"] == "Acme"
    unlinked = ok(
        client.patch(f"/api/contacts/{c['id']}", json={"organization_id": None})
    )
    assert unlinked["organization_id"] is None
    assert unlinked["status"] == "qualified"


def test_rename_updates_activity_label(client: TestClient) -> None:
    c = contact(client, "Ann")
    ok(
        client.post(
            "/api/activities",
            json={
                "type": "note",
                "description": "x",
                "occurred_at": "2026-12-01T10:00:00Z",
                "contact_id": c["id"],
            },
        ),
        201,
    )
    ok(client.patch(f"/api/contacts/{c['id']}", json={"name": "Ann Lee"}))
    assert (
        ok(client.get(f"/api/contacts/{c['id']}"))["timeline"][0]["subject_label"]
        == "Ann Lee"
    )


def test_delete(client: TestClient) -> None:
    c = contact(client)
    ok(client.delete(f"/api/contacts/{c['id']}"), 204)
    assert client.get(f"/api/contacts/{c['id']}").status_code == 404
