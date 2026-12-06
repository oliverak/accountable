"""Deal stages, their defaults (rule C3), stage changes (C1 to C4) and column positions."""

from datetime import date
from typing import Any

import sqlalchemy as sa
from sqlalchemy.engine import Connection

from .. import config, db

STAGES = ["new", "qualified", "proposal", "negotiation", "won", "lost"]
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]
CLOSED_STAGES = ["won", "lost"]

STAGE_LABELS = {
    "new": "New",
    "qualified": "Qualified",
    "proposal": "Proposal",
    "negotiation": "Negotiation",
    "won": "Won",
    "lost": "Lost",
}

DEFAULT_PROBABILITY = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}


def stage_change_text(old: str, new: str) -> str:
    return f"Moved from {STAGE_LABELS[old]} to {STAGE_LABELS[new]}"


# ---------- stage changes and positions ----------


def change_stage(
    conn: Connection,
    deal: dict[str, Any],
    new_stage: str,
    *,
    label: str,
    main_contact_id: int | None,
    closed_reason: str | None = None,
    close_date: date | None = None,
    probability: int | None = None,
) -> dict[str, Any]:
    """The one place a deal's stage changes, for edits and drags alike.

    Returns the column values to write. Side effects: promotes the main contact to
    customer on Won (C1) and logs a stage_change activity (C4).
    `close_date` and `probability` are values the user changed in the same edit.
    """
    old_stage = deal["stage"]
    if new_stage == old_stage:
        return {}
    values: dict[str, Any] = {"stage": new_stage}

    if new_stage in CLOSED_STAGES:
        values["probability"] = DEFAULT_PROBABILITY[new_stage]
        values["close_date"] = close_date or config.today()
        values["closed_reason"] = closed_reason
        if new_stage == "won":
            make_customer(conn, main_contact_id)
    else:
        values["probability"] = (
            probability if probability is not None else DEFAULT_PROBABILITY[new_stage]
        )
        if old_stage in CLOSED_STAGES:
            values["closed_reason"] = None

    now = config.now()
    conn.execute(
        sa.insert(db.activities).values(
            type="stage_change",
            description=stage_change_text(old_stage, new_stage),
            occurred_at=now,
            deal_id=deal["id"],
            subject_label=label,
            follow_up_done=False,
            created_at=now,
            updated_at=now,
        )
    )
    return values


def make_customer(conn: Connection, contact_id: int | None) -> None:
    """C1: the main contact of a Won deal becomes a customer. No contact, no change."""
    if contact_id is None:
        return
    conn.execute(
        sa.update(db.contacts)
        .where(db.contacts.c.id == contact_id, db.contacts.c.status != "customer")
        .values(status="customer", updated_at=config.now())
    )


def column_ids(conn: Connection, stage: str, exclude: int | None = None) -> list[int]:
    d = db.deals
    query = sa.select(d.c.id).where(d.c.stage == stage).order_by(d.c.position, d.c.id)
    if exclude is not None:
        query = query.where(d.c.id != exclude)
    return list(conn.execute(query).scalars())


def write_positions(conn: Connection, ids: list[int]) -> None:
    for position, deal_id in enumerate(ids):
        conn.execute(
            sa.update(db.deals)
            .where(db.deals.c.id == deal_id)
            .values(position=position)
        )


def place(
    conn: Connection,
    deal_id: int,
    old_stage: str | None,
    new_stage: str,
    index: int | None,
) -> None:
    """Put a deal at `index` in its (new) column, or at the end, and reindex both columns to 0..n-1."""
    if old_stage is not None and old_stage != new_stage:
        write_positions(conn, column_ids(conn, old_stage, exclude=deal_id))
    target = column_ids(conn, new_stage, exclude=deal_id)
    target.insert(len(target) if index is None else min(index, len(target)), deal_id)
    write_positions(conn, target)


def end_position(conn: Connection, stage: str) -> int:
    d = db.deals
    return conn.execute(
        sa.select(sa.func.count()).where(d.c.stage == stage)
    ).scalar_one()
