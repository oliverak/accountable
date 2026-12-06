import pytest
from fastapi.testclient import TestClient

from helpers import contact, deal, org


def errors(response) -> dict:
    assert response.status_code == 422, response.text
    body = response.json()
    assert body["detail"]
    return body["errors"]


# ---------- V1: required fields ----------


@pytest.mark.parametrize("name", [None, "", "   "])
def test_organization_name_required(client: TestClient, name) -> None:
    assert errors(client.post("/api/organizations", json={"name": name})) == {
        "name": "Enter a name"
    }
    assert "name" in errors(client.post("/api/organizations", json={}))


def test_contact_name_required(client: TestClient) -> None:
    assert errors(client.post("/api/contacts", json={"email": "a@b.com"})) == {
        "name": "Enter a name"
    }


def test_deal_required_fields(client: TestClient) -> None:
    assert errors(client.post("/api/deals", json={})) == {
        "name": "Enter a name",
        "organization_id": "Choose an organization",
        "stage": "Choose a stage",
        "value": "Enter a value",
    }


def test_activity_required_fields(client: TestClient) -> None:
    found = errors(client.post("/api/activities", json={"contact_id": 1}))
    assert set(found) == {"type", "description", "occurred_at"}


def test_activity_needs_one_subject(client: TestClient) -> None:
    body = {"type": "note", "description": "x", "occurred_at": "2026-12-01T10:00:00Z"}
    assert "form" in errors(client.post("/api/activities", json=body))
    a = org(client)
    c = contact(client)
    d = deal(client, a["id"])
    both = {**body, "contact_id": c["id"], "deal_id": d["id"]}
    assert "form" in errors(client.post("/api/activities", json=both))


def test_update_cannot_blank_required_fields(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"])
    assert errors(client.patch(f"/api/organizations/{a['id']}", json={"name": ""})) == {
        "name": "Enter a name"
    }
    found = errors(
        client.patch(
            f"/api/deals/{d['id']}", json={"organization_id": None, "value": None}
        )
    )
    assert set(found) == {"organization_id", "value"}


def test_unknown_links_are_field_errors(client: TestClient) -> None:
    assert errors(
        client.post("/api/contacts", json={"name": "A", "organization_id": 99})
    ) == {"organization_id": "Organization not found"}
    a = org(client)
    found = errors(
        client.post(
            "/api/deals",
            json={
                "name": "D",
                "organization_id": a["id"],
                "stage": "new",
                "value": 1,
                "main_contact_id": 99,
            },
        )
    )
    assert found == {"main_contact_id": "Contact not found"}


# ---------- V2: formats and ranges ----------


@pytest.mark.parametrize("email", ["ann", "ann@", "ann@acme", "ann @acme.com"])
def test_bad_email(client: TestClient, email: str) -> None:
    assert errors(
        client.post("/api/contacts", json={"name": "Ann", "email": email})
    ) == {"email": "Enter a valid email address"}


def test_good_email_and_blank_email(client: TestClient) -> None:
    assert contact(client, email="Ann.Lee@Acme.com")["email"] == "Ann.Lee@acme.com"
    assert contact(client, "Bo", email="")["email"] is None


@pytest.mark.parametrize(
    "website", ["acme", "ftp://acme.com", "http://", "acme .com", "https://.com"]
)
def test_bad_website(client: TestClient, website: str) -> None:
    assert errors(
        client.post("/api/organizations", json={"name": "A", "website": website})
    ) == {"website": "Enter a valid website, such as acme.com"}


@pytest.mark.parametrize(
    ("given", "saved"),
    [
        ("acme.com", "https://acme.com"),
        ("http://acme.com", "http://acme.com"),
        ("https://www.acme.co.uk/about", "https://www.acme.co.uk/about"),
        ("  acme.com  ", "https://acme.com"),
        ("", None),
    ],
)
def test_website_saved(client: TestClient, given: str, saved: str | None) -> None:
    assert org(client, website=given)["website"] == saved


@pytest.mark.parametrize("value", [-1, 1.234, "abc", True])
def test_bad_value(client: TestClient, value) -> None:
    a = org(client)
    body = {"name": "D", "organization_id": a["id"], "stage": "new", "value": value}
    assert errors(client.post("/api/deals", json=body)) == {
        "value": "Enter an amount of 0 or more, with at most 2 decimals"
    }


@pytest.mark.parametrize("value", [0, 12.5, 12.34, "99.10", 120000])
def test_good_value(client: TestClient, value) -> None:
    a = org(client)
    assert deal(client, a["id"], value=value)["value"] == float(value)


@pytest.mark.parametrize("probability", [-1, 101, 12.5, "x"])
def test_bad_probability(client: TestClient, probability) -> None:
    a = org(client)
    body = {
        "name": "D",
        "organization_id": a["id"],
        "stage": "new",
        "value": 1,
        "probability": probability,
    }
    assert errors(client.post("/api/deals", json=body)) == {
        "probability": "Enter a whole number from 0 to 100"
    }


def test_bad_choices(client: TestClient) -> None:
    assert errors(
        client.post("/api/contacts", json={"name": "A", "status": "vip"})
    ) == {"status": "Choose a status"}
    a = org(client)
    found = errors(
        client.post(
            "/api/deals",
            json={"name": "D", "organization_id": a["id"], "stage": "x", "value": 1},
        )
    )
    assert found == {"stage": "Choose a stage"}
    body = {
        "type": "stage_change",
        "description": "x",
        "occurred_at": "2026-12-01T10:00:00Z",
        "contact_id": 1,
    }
    assert errors(client.post("/api/activities", json=body)) == {
        "type": "Choose note, call or email"
    }


def test_unreadable_body(client: TestClient) -> None:
    response = client.post(
        "/api/organizations",
        content=b"{not json",
        headers={"content-type": "application/json"},
    )
    assert errors(response) == {"form": "The request could not be read"}
