from typing import Annotated

import sqlalchemy as sa
from fastapi import APIRouter, Depends, Response
from sqlalchemy.engine import Connection

from .. import config, db, schemas
from ..services import deletes, records

router = APIRouter(prefix="/api/contacts", tags=["contacts"])
Conn = Annotated[Connection, Depends(db.get_conn)]
c = db.contacts


def _one(conn: Connection, contact_id: int) -> dict:
    rows = records.contacts(conn, c.c.id == contact_id)
    if not rows:
        records.get_row(conn, c, contact_id, "Contact")  # raises 404
    return rows[0]


def _check_links(conn: Connection, values: dict) -> None:
    if "organization_id" in values:
        records.require_exists(
            conn,
            db.organizations,
            values["organization_id"],
            "organization_id",
            "Organization not found",
        )


@router.get("", response_model=list[schemas.Contact])
def list_contacts(
    conn: Conn, status: schemas.ContactStatus | None = None
) -> list[dict]:
    return records.contacts(conn, c.c.status == status if status else None)


@router.post("", status_code=201, response_model=schemas.Contact)
def create_contact(body: schemas.ContactCreate, conn: Conn) -> dict:
    values = body.model_dump()
    _check_links(conn, values)
    now = config.now()
    new_id = conn.execute(
        sa.insert(c).values(**values, created_at=now, updated_at=now).returning(c.c.id)
    ).scalar_one()
    return _one(conn, new_id)


def timeline(conn: Connection, contact_id: int) -> list[dict]:
    """Concern 4: the contact's own activities plus those on deals where they are the main contact."""
    a, d = db.activities, db.deals
    their_deals = sa.select(d.c.id).where(d.c.main_contact_id == contact_id)
    return records.activities(
        conn, sa.or_(a.c.contact_id == contact_id, a.c.deal_id.in_(their_deals))
    )


@router.get("/{contact_id}", response_model=schemas.ContactDetail)
def get_contact(contact_id: int, conn: Conn) -> dict:
    contact = _one(conn, contact_id)
    org_id = contact["organization_id"]
    contact["organization"] = (
        {"id": org_id, "name": contact["organization_name"]}
        if org_id is not None
        else None
    )
    contact["deals"] = records.deals(conn, db.deals.c.main_contact_id == contact_id)
    contact["timeline"] = timeline(conn, contact_id)
    return contact


@router.patch("/{contact_id}", response_model=schemas.Contact)
def update_contact(contact_id: int, body: schemas.ContactUpdate, conn: Conn) -> dict:
    records.get_row(conn, c, contact_id, "Contact")
    values = body.model_dump(exclude_unset=True)
    if values.get("status", "") is None:
        del values["status"]
    _check_links(conn, values)
    now = config.now()
    conn.execute(
        sa.update(c).where(c.c.id == contact_id).values(**values, updated_at=now)
    )
    if "name" in values:
        a = db.activities
        conn.execute(
            sa.update(a)
            .where(a.c.contact_id == contact_id, a.c.deal_id.is_(None))
            .values(subject_label=values["name"])
        )
    return _one(conn, contact_id)


@router.get("/{contact_id}/delete-impact", response_model=schemas.DeleteImpact)
def contact_delete_impact(contact_id: int, conn: Conn) -> dict:
    return deletes.contact_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn) -> Response:
    deletes.delete_contact(conn, contact_id)
    return Response(status_code=204)
