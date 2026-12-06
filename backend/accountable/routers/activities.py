from typing import Annotated

import sqlalchemy as sa
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.engine import Connection

from .. import config, db, schemas
from ..services import records

router = APIRouter(prefix="/api/activities", tags=["activities"])
Conn = Annotated[Connection, Depends(db.get_conn)]
a = db.activities

SYSTEM_ENTRY = "Stage changes are recorded automatically and cannot be changed"


@router.post("", status_code=201, response_model=schemas.Activity)
def create_activity(body: schemas.ActivityCreate, conn: Conn) -> dict:
    values = body.model_dump()
    if body.contact_id is not None:
        subject = records.contacts(conn, db.contacts.c.id == body.contact_id)
        if not subject:
            raise records.FieldError({"contact_id": "Contact not found"})
    else:
        subject = records.deals(conn, db.deals.c.id == body.deal_id)
        if not subject:
            raise records.FieldError({"deal_id": "Deal not found"})
    now = config.now()
    new_id = conn.execute(
        sa.insert(a)
        .values(
            **values, subject_label=subject[0]["name"], created_at=now, updated_at=now
        )
        .returning(a.c.id)
    ).scalar_one()
    return records.activity(conn, new_id)


def _editable(conn: Connection, activity_id: int) -> None:
    row = records.get_row(conn, a, activity_id, "Activity")
    if row["type"] == "stage_change":
        raise HTTPException(status_code=400, detail=SYSTEM_ENTRY)


@router.patch("/{activity_id}", response_model=schemas.Activity)
def update_activity(activity_id: int, body: schemas.ActivityUpdate, conn: Conn) -> dict:
    _editable(conn, activity_id)
    values = body.model_dump(exclude_unset=True)
    if values.get("follow_up_done", "") is None:
        del values["follow_up_done"]
    conn.execute(
        sa.update(a)
        .where(a.c.id == activity_id)
        .values(**values, updated_at=config.now())
    )
    return records.activity(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn) -> Response:
    _editable(conn, activity_id)
    conn.execute(sa.delete(a).where(a.c.id == activity_id))
    return Response(status_code=204)
