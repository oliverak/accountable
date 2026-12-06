"""Delete impact counts and deletes (rule C7). Foreign keys set the links to null."""

import sqlalchemy as sa
from sqlalchemy.engine import Connection

from .. import db
from .records import get_row
from .stages import column_ids, write_positions

a, c, d, o = db.activities, db.contacts, db.deals, db.organizations


def _count(conn: Connection, table: sa.Table, *where: sa.ColumnElement[bool]) -> int:
    return conn.execute(
        sa.select(sa.func.count()).select_from(table).where(*where)
    ).scalar_one()


def organization_impact(conn: Connection, org_id: int) -> dict:
    org = get_row(conn, o, org_id, "Organization")
    contact_ids = sa.select(c.c.id).where(c.c.organization_id == org_id)
    deal_ids = sa.select(d.c.id).where(d.c.organization_id == org_id)
    return {
        "name": org["name"],
        "contacts": _count(conn, c, c.c.organization_id == org_id),
        "deals": _count(conn, d, d.c.organization_id == org_id),
        "activities": _count(
            conn, a, sa.or_(a.c.contact_id.in_(contact_ids), a.c.deal_id.in_(deal_ids))
        ),
    }


def contact_impact(conn: Connection, contact_id: int) -> dict:
    contact = get_row(conn, c, contact_id, "Contact")
    return {
        "name": contact["name"],
        "deals": _count(conn, d, d.c.main_contact_id == contact_id),
        "activities": _count(conn, a, a.c.contact_id == contact_id),
    }


def deal_impact(conn: Connection, deal_id: int) -> dict:
    deal = get_row(conn, d, deal_id, "Deal")
    return {"name": deal["name"], "activities": _count(conn, a, a.c.deal_id == deal_id)}


def delete_organization(conn: Connection, org_id: int) -> None:
    get_row(conn, o, org_id, "Organization")
    conn.execute(sa.delete(o).where(o.c.id == org_id))


def delete_contact(conn: Connection, contact_id: int) -> None:
    get_row(conn, c, contact_id, "Contact")
    conn.execute(sa.delete(c).where(c.c.id == contact_id))


def delete_deal(conn: Connection, deal_id: int) -> None:
    deal = get_row(conn, d, deal_id, "Deal")
    conn.execute(sa.delete(d).where(d.c.id == deal_id))
    write_positions(conn, column_ids(conn, deal["stage"]))
