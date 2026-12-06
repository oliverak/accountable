"""Rules C1 to C4, checked through both PATCH and move."""

from collections.abc import Callable

import pytest
from fastapi.testclient import TestClient

from helpers import contact, deal, get_deal, move, ok, org, patch_deal, stage_entries

ChangeStage = Callable[..., dict]


def via_patch(client: TestClient, deal_id: int, stage: str, **extra) -> dict:
    return patch_deal(client, deal_id, stage=stage, **extra)


def via_move(client: TestClient, deal_id: int, stage: str, **extra) -> dict:
    move(client, deal_id, stage, 0, **extra)
    return get_deal(client, deal_id)


both = pytest.mark.parametrize("change", [via_patch, via_move], ids=["patch", "move"])


def status(client: TestClient, contact_id: int) -> str:
    return ok(client.get(f"/api/contacts/{contact_id}"))["status"]


# ---------- C1 closing ----------


@both
def test_won_closes_and_promotes_contact(
    client: TestClient, change: ChangeStage
) -> None:
    a = org(client)
    c = contact(client, "Ann", organization_id=a["id"], status="lead")
    d = deal(
        client,
        a["id"],
        stage="proposal",
        main_contact_id=c["id"],
        close_date="2027-02-01",
    )
    result = change(client, d["id"], "won", closed_reason="Best fit")
    assert result["stage"] == "won"
    assert result["probability"] == 100
    assert result["close_date"] == "2026-12-05"
    assert result["closed_reason"] == "Best fit"
    assert status(client, c["id"]) == "customer"


@both
def test_lost_sets_probability_zero(client: TestClient, change: ChangeStage) -> None:
    a = org(client)
    c = contact(client, "Ann", status="qualified")
    d = deal(client, a["id"], stage="negotiation", main_contact_id=c["id"])
    result = change(client, d["id"], "lost", closed_reason="Budget frozen")
    assert result["probability"] == 0
    assert result["close_date"] == "2026-12-05"
    assert result["closed_reason"] == "Budget frozen"
    assert status(client, c["id"]) == "qualified"


@both
def test_won_without_contact_changes_no_contact(
    client: TestClient, change: ChangeStage
) -> None:
    a = org(client)
    c = contact(client, "Ann")
    d = deal(client, a["id"])
    result = change(client, d["id"], "won")
    assert result["closed_reason"] is None
    assert status(client, c["id"]) == "lead"


def test_closing_in_edit_keeps_a_close_date_changed_in_the_same_edit(
    client: TestClient,
) -> None:
    a = org(client)
    d = deal(client, a["id"], close_date="2027-01-10")
    result = patch_deal(client, d["id"], stage="won", close_date="2026-11-30")
    assert result["close_date"] == "2026-11-30"
    d2 = deal(client, a["id"], "Other", close_date="2027-01-10")
    same = patch_deal(client, d2["id"], stage="won", close_date="2027-01-10")
    assert same["close_date"] == "2026-12-05"


def test_won_uses_main_contact_set_in_the_same_edit(client: TestClient) -> None:
    a = org(client)
    c = contact(client, "Ann")
    d = deal(client, a["id"])
    patch_deal(client, d["id"], stage="won", main_contact_id=c["id"])
    assert status(client, c["id"]) == "customer"


# ---------- C2 reopening ----------


@both
def test_reopening(client: TestClient, change: ChangeStage) -> None:
    a = org(client)
    c = contact(client, "Ann")
    d = deal(client, a["id"], stage="proposal", main_contact_id=c["id"])
    change(client, d["id"], "won", closed_reason="Fit")
    result = change(client, d["id"], "negotiation")
    assert result["closed_reason"] is None
    assert result["probability"] == 75
    assert result["close_date"] == "2026-12-05"
    assert status(client, c["id"]) == "customer"


# ---------- C3 probability ----------


def test_manual_probability_kept_on_edit_and_reorder(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"], stage="qualified")
    deal(client, a["id"], "Other", stage="qualified")
    patch_deal(client, d["id"], probability=40)
    assert patch_deal(client, d["id"], name="Renamed")["probability"] == 40
    move(client, d["id"], "qualified", 1)
    assert get_deal(client, d["id"])["probability"] == 40


@both
def test_probability_resets_on_stage_change(
    client: TestClient, change: ChangeStage
) -> None:
    a = org(client)
    d = deal(client, a["id"], stage="qualified", probability=40)
    assert change(client, d["id"], "proposal")["probability"] == 50


def test_probability_changed_with_stage_in_same_edit_is_kept(
    client: TestClient,
) -> None:
    a = org(client)
    d = deal(client, a["id"], stage="qualified")
    assert (
        patch_deal(client, d["id"], stage="proposal", probability=60)["probability"]
        == 60
    )
    # Sending the old value back unchanged (as a form does) still resets it.
    assert (
        patch_deal(client, d["id"], stage="negotiation", probability=60)["probability"]
        == 75
    )


# ---------- C4 stage log ----------


@both
def test_one_entry_per_stage_change(client: TestClient, change: ChangeStage) -> None:
    a = org(client)
    d = deal(client, a["id"], stage="proposal")
    change(client, d["id"], "negotiation")
    change(client, d["id"], "won")
    assert stage_entries(client, d["id"]) == [
        "Moved from Negotiation to Won",
        "Moved from Proposal to Negotiation",
    ]
    entry = get_deal(client, d["id"])["timeline"][0]
    assert entry["deal_id"] == d["id"] and entry["subject_label"] == "Acme renewal"


def test_no_entry_for_reorder_reason_or_same_stage(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"], stage="won")
    deal(client, a["id"], "Other", stage="won")
    move(client, d["id"], "won", 1)
    patch_deal(client, d["id"], closed_reason="Added later")
    patch_deal(client, d["id"], stage="won", name="Same")
    assert stage_entries(client, d["id"]) == []
    assert get_deal(client, d["id"])["closed_reason"] == "Added later"


def test_close_then_save_reason_logs_one_entry(client: TestClient) -> None:
    """The pipeline flow: drop on Won, then the dialog saves only the reason."""
    a = org(client)
    d = deal(client, a["id"], stage="negotiation")
    move(client, d["id"], "won", 0)
    result = patch_deal(client, d["id"], closed_reason="Strong references")
    assert result["closed_reason"] == "Strong references"
    assert stage_entries(client, d["id"]) == ["Moved from Negotiation to Won"]


def test_reason_ignored_on_open_deal(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"])
    assert patch_deal(client, d["id"], closed_reason="x")["closed_reason"] is None


@both
def test_won_to_lost(client: TestClient, change: ChangeStage) -> None:
    a = org(client)
    c = contact(client, "Ann")
    d = deal(client, a["id"], main_contact_id=c["id"])
    change(client, d["id"], "won", closed_reason="Fit")
    result = change(client, d["id"], "lost", closed_reason="Cancelled")
    assert result["probability"] == 0 and result["closed_reason"] == "Cancelled"
    assert status(client, c["id"]) == "customer"


# ---------- review fixes (2026-12-05) ----------


def test_closed_deal_probability_cannot_be_edited(client: TestClient) -> None:
    a = org(client)
    won = deal(client, a["id"], stage="won")
    lost = deal(client, a["id"], "Lost one", stage="lost")
    assert patch_deal(client, won["id"], probability=40)["probability"] == 100
    assert patch_deal(client, lost["id"], probability=40)["probability"] == 0


def test_cleared_probability_returns_to_stage_default(client: TestClient) -> None:
    a = org(client)
    d = deal(client, a["id"], stage="proposal", probability=60)
    assert patch_deal(client, d["id"], probability=None)["probability"] == 50
    # Leaving probability out of the edit keeps the hand-set value.
    d = deal(client, a["id"], "Other", stage="proposal", probability=60)
    assert patch_deal(client, d["id"], name="Renamed")["probability"] == 60


def test_deal_created_as_won_promotes_contact(client: TestClient) -> None:
    a = org(client)
    c = contact(client, "Ann", status="lead")
    deal(client, a["id"], stage="won", main_contact_id=c["id"])
    assert status(client, c["id"]) == "customer"


def test_deal_created_as_lost_or_open_keeps_contact(client: TestClient) -> None:
    a = org(client)
    c = contact(client, "Ann", status="qualified")
    deal(client, a["id"], stage="lost", main_contact_id=c["id"])
    deal(client, a["id"], "Open", stage="proposal", main_contact_id=c["id"])
    assert status(client, c["id"]) == "qualified"


def test_new_main_contact_on_won_deal_becomes_customer(client: TestClient) -> None:
    a = org(client)
    first = contact(client, "Ann", status="customer")
    second = contact(client, "Ben", status="lead")
    d = deal(client, a["id"], stage="won", main_contact_id=first["id"])
    patch_deal(client, d["id"], main_contact_id=second["id"])
    assert status(client, second["id"]) == "customer"
