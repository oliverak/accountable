import pytest
from fastapi.testclient import TestClient

from helpers import activity, contact, deal, ok, org


@pytest.fixture
def graph(client: TestClient) -> dict:
    a = org(client, "Acme")
    ann = contact(client, "Ann", organization_id=a["id"])
    bob = contact(client, "Bob", organization_id=a["id"])
    big = deal(client, a["id"], "Big", main_contact_id=ann["id"])
    small = deal(client, a["id"], "Small", main_contact_id=ann["id"])
    activity(client, "On Ann", contact_id=ann["id"])
    activity(client, "On Bob", contact_id=bob["id"])
    activity(client, "On Big 1", deal_id=big["id"])
    activity(client, "On Big 2", deal_id=big["id"])
    activity(client, "On Small", deal_id=small["id"])
    return {"org": a, "ann": ann, "bob": bob, "big": big, "small": small}


def test_organization_impact(client: TestClient, graph: dict) -> None:
    impact = ok(client.get(f"/api/organizations/{graph['org']['id']}/delete-impact"))
    assert impact == {"name": "Acme", "contacts": 2, "deals": 2, "activities": 5}


def test_contact_impact(client: TestClient, graph: dict) -> None:
    impact = ok(client.get(f"/api/contacts/{graph['ann']['id']}/delete-impact"))
    assert impact == {"name": "Ann", "contacts": 0, "deals": 2, "activities": 1}


def test_deal_impact(client: TestClient, graph: dict) -> None:
    impact = ok(client.get(f"/api/deals/{graph['big']['id']}/delete-impact"))
    assert impact == {"name": "Big", "contacts": 0, "deals": 0, "activities": 2}


def test_impact_not_found(client: TestClient) -> None:
    for kind in ("organizations", "contacts", "deals"):
        assert client.get(f"/api/{kind}/99/delete-impact").status_code == 404


def test_delete_organization_unlinks(client: TestClient, graph: dict) -> None:
    ok(client.delete(f"/api/organizations/{graph['org']['id']}"), 204)
    for c in ok(client.get("/api/contacts")):
        assert c["organization_id"] is None
    deals = ok(client.get("/api/deals"))
    assert len(deals) == 2
    assert all(
        d["organization_id"] is None and d["organization_name"] is None for d in deals
    )
    assert all(d["main_contact_id"] == graph["ann"]["id"] for d in deals)


def test_delete_contact_unlinks(client: TestClient, graph: dict) -> None:
    ok(client.delete(f"/api/contacts/{graph['ann']['id']}"), 204)
    deals = ok(client.get("/api/deals"))
    assert len(deals) == 2 and all(d["main_contact_id"] is None for d in deals)
    recent = ok(client.get("/api/dashboard"))["recent_activity"]
    kept = next(a for a in recent if a["description"] == "On Ann")
    assert kept["contact_id"] is None and kept["contact_name"] is None
    assert kept["subject_label"] == "Ann"


def test_delete_deal_unlinks(client: TestClient, graph: dict) -> None:
    ok(client.delete(f"/api/deals/{graph['big']['id']}"), 204)
    recent = ok(client.get("/api/dashboard"))["recent_activity"]
    kept = [a for a in recent if a["description"].startswith("On Big")]
    assert len(kept) == 2
    assert all(a["deal_id"] is None and a["subject_label"] == "Big" for a in kept)
    assert ok(client.get(f"/api/contacts/{graph['ann']['id']}"))["status"] == "lead"
