"""Shared queries that turn rows into API dictionaries."""

from datetime import date
from typing import Any

import sqlalchemy as sa
from fastapi import HTTPException
from sqlalchemy.engine import Connection

from .. import config, db
from .money import expected_cents, to_dollars
from .stages import OPEN_STAGES, STAGES


class FieldError(Exception):
    """A validation error on named fields, returned as 422 like Pydantic errors."""

    def __init__(self, errors: dict[str, str]) -> None:
        super().__init__(errors)
        self.errors = errors


def get_row(
    conn: Connection, table: sa.Table, record_id: int, what: str
) -> dict[str, Any]:
    row = (
        conn.execute(sa.select(table).where(table.c.id == record_id)).mappings().first()
    )
    if row is None:
        raise HTTPException(status_code=404, detail=f"{what} not found")
    return dict(row)


def require_exists(
    conn: Connection, table: sa.Table, record_id: int | None, field: str, message: str
) -> None:
    if record_id is None:
        return
    found = conn.execute(sa.select(table.c.id).where(table.c.id == record_id)).first()
    if found is None:
        raise FieldError({field: message})


# ---------- organizations ----------


def organizations(conn: Connection, where: Any = None) -> list[dict[str, Any]]:
    o, c, d = db.organizations, db.contacts, db.deals
    contact_count = (
        sa.select(sa.func.count())
        .where(c.c.organization_id == o.c.id)
        .scalar_subquery()
    )
    open_deals = d.c.organization_id == o.c.id, d.c.stage.in_(OPEN_STAGES)
    open_count = sa.select(sa.func.count()).where(*open_deals).scalar_subquery()
    open_value = (
        sa.select(sa.func.coalesce(sa.func.sum(d.c.value_cents), 0))
        .where(*open_deals)
        .scalar_subquery()
    )
    query = sa.select(
        o,
        contact_count.label("contact_count"),
        open_count.label("open_deal_count"),
        open_value.label("open_value_cents"),
    ).order_by(sa.func.lower(o.c.name), o.c.id)
    if where is not None:
        query = query.where(where)
    result = []
    for row in conn.execute(query).mappings():
        item = dict(row)
        item["open_value"] = to_dollars(item.pop("open_value_cents"))
        result.append(item)
    return result


# ---------- contacts ----------


def contacts(conn: Connection, where: Any = None) -> list[dict[str, Any]]:
    c, o = db.contacts, db.organizations
    query = (
        sa.select(c, o.c.name.label("organization_name"))
        .select_from(c.outerjoin(o, c.c.organization_id == o.c.id))
        .order_by(sa.func.lower(c.c.name), c.c.id)
    )
    if where is not None:
        query = query.where(where)
    return [dict(row) for row in conn.execute(query).mappings()]


# ---------- deals ----------


def deal_item(row: dict[str, Any], today: date) -> dict[str, Any]:
    item = dict(row)
    value_cents = item.pop("value_cents")
    item["value"] = to_dollars(value_cents)
    item["expected_revenue"] = to_dollars(
        expected_cents(value_cents, item["probability"])
    )
    item["is_late"] = is_late(item["stage"], item["close_date"], today)
    return item


def is_late(stage: str, close_date: date | None, today: date) -> bool:
    """Rule C5: an open deal whose close date is before today."""
    return stage in OPEN_STAGES and close_date is not None and close_date < today


def deals(
    conn: Connection, where: Any = None, order: Any = None
) -> list[dict[str, Any]]:
    d, o, c = db.deals, db.organizations, db.contacts
    stage_order = sa.case({stage: i for i, stage in enumerate(STAGES)}, value=d.c.stage)
    query = (
        sa.select(
            d, o.c.name.label("organization_name"), c.c.name.label("main_contact_name")
        )
        .select_from(
            d.outerjoin(o, d.c.organization_id == o.c.id).outerjoin(
                c, d.c.main_contact_id == c.c.id
            )
        )
        .order_by(
            *(order if order is not None else (stage_order, d.c.position, d.c.id))
        )
    )
    if where is not None:
        query = query.where(where)
    today = config.today()
    return [deal_item(dict(row), today) for row in conn.execute(query).mappings()]


# ---------- activities ----------


def activities(
    conn: Connection, where: Any = None, limit: int | None = None
) -> list[dict[str, Any]]:
    """Activities newest first, with the current names of their contact and deal."""
    a, c, d = db.activities, db.contacts, db.deals
    query = (
        sa.select(a, c.c.name.label("contact_name"), d.c.name.label("deal_name"))
        .select_from(
            a.outerjoin(c, a.c.contact_id == c.c.id).outerjoin(d, a.c.deal_id == d.c.id)
        )
        .order_by(a.c.occurred_at.desc(), a.c.id.desc())
    )
    if where is not None:
        query = query.where(where)
    if limit is not None:
        query = query.limit(limit)
    return [dict(row) for row in conn.execute(query).mappings()]


def activity(conn: Connection, activity_id: int) -> dict[str, Any]:
    rows = activities(conn, db.activities.c.id == activity_id)
    if not rows:
        raise HTTPException(status_code=404, detail="Activity not found")
    return rows[0]
