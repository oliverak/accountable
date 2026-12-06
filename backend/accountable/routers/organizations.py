from typing import Annotated

import sqlalchemy as sa
from fastapi import APIRouter, Depends, Response
from sqlalchemy.engine import Connection

from .. import config, db, schemas
from ..services import deletes, records

router = APIRouter(prefix="/api/organizations", tags=["organizations"])
Conn = Annotated[Connection, Depends(db.get_conn)]
o = db.organizations


def _one(conn: Connection, org_id: int) -> dict:
    rows = records.organizations(conn, o.c.id == org_id)
    if not rows:
        records.get_row(conn, o, org_id, "Organization")  # raises 404
    return rows[0]


@router.get("", response_model=list[schemas.Organization])
def list_organizations(conn: Conn) -> list[dict]:
    return records.organizations(conn)


@router.post("", status_code=201, response_model=schemas.Organization)
def create_organization(body: schemas.OrganizationCreate, conn: Conn) -> dict:
    now = config.now()
    new_id = conn.execute(
        sa.insert(o)
        .values(**body.model_dump(), created_at=now, updated_at=now)
        .returning(o.c.id)
    ).scalar_one()
    return _one(conn, new_id)


@router.get("/{org_id}", response_model=schemas.OrganizationDetail)
def get_organization(org_id: int, conn: Conn) -> dict:
    org = _one(conn, org_id)
    org["contacts"] = records.contacts(conn, db.contacts.c.organization_id == org_id)
    org["deals"] = records.deals(conn, db.deals.c.organization_id == org_id)
    return org


@router.patch("/{org_id}", response_model=schemas.Organization)
def update_organization(
    org_id: int, body: schemas.OrganizationUpdate, conn: Conn
) -> dict:
    records.get_row(conn, o, org_id, "Organization")
    values = body.model_dump(exclude_unset=True)
    conn.execute(
        sa.update(o).where(o.c.id == org_id).values(**values, updated_at=config.now())
    )
    return _one(conn, org_id)


@router.get("/{org_id}/delete-impact", response_model=schemas.DeleteImpact)
def organization_delete_impact(org_id: int, conn: Conn) -> dict:
    return deletes.organization_impact(conn, org_id)


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Conn) -> Response:
    deletes.delete_organization(conn, org_id)
    return Response(status_code=204)
