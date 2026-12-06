"""Small builders that create records through the API."""

from typing import Any

from fastapi.testclient import TestClient


def ok(response, status: int = 200) -> Any:
    assert response.status_code == status, response.text
    return response.json() if response.content else None


def org(client: TestClient, name: str = "Acme", **extra: Any) -> dict:
    return ok(client.post("/api/organizations", json={"name": name, **extra}), 201)


def contact(client: TestClient, name: str = "Ann Lee", **extra: Any) -> dict:
    return ok(client.post("/api/contacts", json={"name": name, **extra}), 201)


def deal(
    client: TestClient,
    org_id: int,
    name: str = "Acme renewal",
    stage: str = "new",
    value: float = 1000,
    **extra: Any,
) -> dict:
    body = {
        "name": name,
        "organization_id": org_id,
        "stage": stage,
        "value": value,
        **extra,
    }
    return ok(client.post("/api/deals", json=body), 201)


def activity(
    client: TestClient,
    description: str = "Called",
    type: str = "call",
    occurred_at: str = "2026-12-01T10:00:00Z",
    **extra: Any,
) -> dict:
    body = {
        "type": type,
        "description": description,
        "occurred_at": occurred_at,
        **extra,
    }
    return ok(client.post("/api/activities", json=body), 201)


def get_deal(client: TestClient, deal_id: int) -> dict:
    return ok(client.get(f"/api/deals/{deal_id}"))


def patch_deal(client: TestClient, deal_id: int, **changes: Any) -> dict:
    return ok(client.patch(f"/api/deals/{deal_id}", json=changes))


def move(
    client: TestClient, deal_id: int, stage: str, index: int, **extra: Any
) -> dict:
    return ok(
        client.post(
            f"/api/deals/{deal_id}/move", json={"stage": stage, "index": index, **extra}
        )
    )


def column(board: dict, stage: str) -> list[dict]:
    return next(c for c in board["columns"] if c["stage"] == stage)["deals"]


def stage_entries(client: TestClient, deal_id: int) -> list[str]:
    timeline = get_deal(client, deal_id)["timeline"]
    return [a["description"] for a in timeline if a["type"] == "stage_change"]
