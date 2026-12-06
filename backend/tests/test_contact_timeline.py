from fastapi.testclient import TestClient

from helpers import activity, contact, deal, move, ok, org


def test_timeline_includes_main_contact_deals_newest_first(client: TestClient) -> None:
    a = org(client)
    ann = contact(client, "Ann", organization_id=a["id"])
    bob = contact(client, "Bob", organization_id=a["id"])
    hers = deal(client, a["id"], "Hers", main_contact_id=ann["id"])
    his = deal(client, a["id"], "His", main_contact_id=bob["id"])
    activity(
        client,
        "Oldest, on Ann",
        contact_id=ann["id"],
        occurred_at="2026-11-01T09:00:00Z",
    )
    activity(
        client, "On her deal", deal_id=hers["id"], occurred_at="2026-11-15T09:00:00Z"
    )
    activity(
        client, "On his deal", deal_id=his["id"], occurred_at="2026-11-20T09:00:00Z"
    )
    activity(client, "On Bob", contact_id=bob["id"], occurred_at="2026-11-21T09:00:00Z")
    move(client, hers["id"], "qualified", 0)  # logged now, so newest

    timeline = ok(client.get(f"/api/contacts/{ann['id']}"))["timeline"]
    assert [t["description"] for t in timeline] == [
        "Moved from New to Qualified",
        "On her deal",
        "Oldest, on Ann",
    ]
    assert timeline[0]["deal_name"] == "Hers"
    assert timeline[1]["deal_name"] == "Hers"
