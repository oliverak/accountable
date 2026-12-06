from fastapi.testclient import TestClient

from helpers import contact, deal, ok, org


def test_create_and_detail(client: TestClient) -> None:
    created = org(client, "Acme", website="acme.com", industry="Retail", notes="Big")
    assert created["website"] == "https://acme.com"
    assert created["contact_count"] == 0
    detail = ok(client.get(f"/api/organizations/{created['id']}"))
    assert detail["name"] == "Acme"
    assert detail["contacts"] == [] and detail["deals"] == []


def test_list_counts_and_open_value(client: TestClient) -> None:
    a = org(client, "Acme")
    org(client, "Beta")
    contact(client, "Ann", organization_id=a["id"])
    contact(client, "Bob", organization_id=a["id"])
    deal(client, a["id"], "One", value=1000.50)
    deal(client, a["id"], "Two", stage="proposal", value=2000)
    deal(client, a["id"], "Three", stage="won", value=5000)
    rows = {r["name"]: r for r in ok(client.get("/api/organizations"))}
    assert rows["Acme"]["contact_count"] == 2
    assert rows["Acme"]["open_deal_count"] == 2
    assert rows["Acme"]["open_value"] == 3000.50
    assert rows["Beta"]["open_value"] == 0


def test_detail_lists_linked_records(client: TestClient) -> None:
    a = org(client)
    contact(client, "Ann", organization_id=a["id"])
    deal(client, a["id"], "Renewal")
    detail = ok(client.get(f"/api/organizations/{a['id']}"))
    assert [c["name"] for c in detail["contacts"]] == ["Ann"]
    assert [d["name"] for d in detail["deals"]] == ["Renewal"]


def test_update_is_partial(client: TestClient) -> None:
    a = org(client, "Acme", industry="Retail")
    updated = ok(
        client.patch(
            f"/api/organizations/{a['id']}",
            json={"name": "Acme Ltd", "website": "acme.io"},
        )
    )
    assert updated["name"] == "Acme Ltd"
    assert updated["industry"] == "Retail"
    assert updated["website"] == "https://acme.io"
    cleared = ok(client.patch(f"/api/organizations/{a['id']}", json={"industry": ""}))
    assert cleared["industry"] is None


def test_delete_and_not_found(client: TestClient) -> None:
    a = org(client)
    ok(client.delete(f"/api/organizations/{a['id']}"), 204)
    assert client.get(f"/api/organizations/{a['id']}").status_code == 404
    assert (
        client.patch(f"/api/organizations/{a['id']}", json={"name": "X"}).status_code
        == 404
    )
    assert client.delete(f"/api/organizations/{a['id']}").status_code == 404
