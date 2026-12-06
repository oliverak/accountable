from typing import Annotated, Any

import sqlalchemy as sa
from fastapi import APIRouter, Depends, Response
from sqlalchemy.engine import Connection

from .. import config, db, schemas
from ..services import deletes, records, stages
from ..services.money import to_cents
from .pipeline import board

router = APIRouter(prefix="/api/deals", tags=["deals"])
Conn = Annotated[Connection, Depends(db.get_conn)]
d = db.deals


def _one(conn: Connection, deal_id: int) -> dict:
    rows = records.deals(conn, d.c.id == deal_id)
    if not rows:
        records.get_row(conn, d, deal_id, "Deal")  # raises 404
    return rows[0]


def _check_links(conn: Connection, values: dict) -> None:
    errors: dict[str, str] = {}
    for field, table, message in (
        ("organization_id", db.organizations, "Organization not found"),
        ("main_contact_id", db.contacts, "Contact not found"),
    ):
        if field in values:
            try:
                records.require_exists(conn, table, values[field], field, message)
            except records.FieldError as error:
                errors |= error.errors
    if errors:
        raise records.FieldError(errors)


@router.get("", response_model=list[schemas.Deal])
def list_deals(conn: Conn) -> list[dict]:
    return records.deals(conn, order=(sa.func.lower(d.c.name), d.c.id))


@router.post("", status_code=201, response_model=schemas.Deal)
def create_deal(body: schemas.DealCreate, conn: Conn) -> dict:
    values = body.model_dump()
    _check_links(conn, values)
    stage = values["stage"]
    if values["probability"] is None or stage in stages.CLOSED_STAGES:
        values["probability"] = stages.DEFAULT_PROBABILITY[stage]
    if stage not in stages.CLOSED_STAGES:
        values["closed_reason"] = None
    elif values["close_date"] is None:
        values["close_date"] = config.today()
    values["value_cents"] = to_cents(values.pop("value"))
    if stage == "won":
        # A deal added as Won makes its main contact a customer, as a move to Won does (C1).
        stages.make_customer(conn, values["main_contact_id"])
    now = config.now()
    new_id = conn.execute(
        sa.insert(d)
        .values(
            **values,
            position=stages.end_position(conn, stage),
            created_at=now,
            updated_at=now,
        )
        .returning(d.c.id)
    ).scalar_one()
    return _one(conn, new_id)


@router.get("/{deal_id}", response_model=schemas.DealDetail)
def get_deal(deal_id: int, conn: Conn) -> dict:
    deal = _one(conn, deal_id)
    deal["timeline"] = records.activities(conn, db.activities.c.deal_id == deal_id)
    return deal


@router.patch("/{deal_id}", response_model=schemas.Deal)
def update_deal(deal_id: int, body: schemas.DealUpdate, conn: Conn) -> dict:
    deal = records.get_row(conn, d, deal_id, "Deal")
    given: dict[str, Any] = body.model_dump(exclude_unset=True)
    _check_links(conn, given)

    values = {
        k: v for k, v in given.items() if k not in ("stage", "value", "probability")
    }
    if "value" in given:
        values["value_cents"] = to_cents(given["value"])
    name = given.get("name", deal["name"])
    new_stage = given.get("stage") or deal["stage"]

    if new_stage != deal["stage"]:
        # Values the user changed in this same edit win over the automatic ones (concern 9).
        changed_close = (
            given.get("close_date")
            if given.get("close_date") != deal["close_date"]
            else None
        )
        changed_probability = (
            given.get("probability")
            if given.get("probability") not in (None, deal["probability"])
            else None
        )
        values |= stages.change_stage(
            conn,
            deal,
            new_stage,
            label=name,
            main_contact_id=given.get("main_contact_id", deal["main_contact_id"]),
            closed_reason=given.get("closed_reason"),
            close_date=changed_close,
            probability=changed_probability,
        )
    elif new_stage in stages.CLOSED_STAGES:
        # C1: a closed deal's probability is always its stage's (100 or 0).
        values["probability"] = stages.DEFAULT_PROBABILITY[new_stage]
    else:
        if "probability" in given:
            # A cleared probability goes back to the stage default (C3).
            probability = given["probability"]
            values["probability"] = (
                stages.DEFAULT_PROBABILITY[new_stage]
                if probability is None
                else probability
            )
        values.pop("closed_reason", None)

    conn.execute(
        sa.update(d).where(d.c.id == deal_id).values(**values, updated_at=config.now())
    )
    if new_stage == "won" and new_stage == deal["stage"] and "main_contact_id" in given:
        # A new main contact on a Won deal becomes a customer too (C1).
        stages.make_customer(conn, given["main_contact_id"])
    if new_stage != deal["stage"]:
        stages.place(conn, deal_id, deal["stage"], new_stage, None)
    if "name" in given:
        a = db.activities
        conn.execute(
            sa.update(a).where(a.c.deal_id == deal_id).values(subject_label=name)
        )
    return _one(conn, deal_id)


@router.post("/{deal_id}/move", response_model=schemas.Pipeline)
def move_deal(deal_id: int, body: schemas.DealMove, conn: Conn) -> dict:
    deal = records.get_row(conn, d, deal_id, "Deal")
    values = stages.change_stage(
        conn,
        deal,
        body.stage,
        label=deal["name"],
        main_contact_id=deal["main_contact_id"],
        closed_reason=body.closed_reason,
    )
    if values:
        conn.execute(
            sa.update(d)
            .where(d.c.id == deal_id)
            .values(**values, updated_at=config.now())
        )
    stages.place(conn, deal_id, deal["stage"], body.stage, body.index)
    return board(conn)


@router.get("/{deal_id}/delete-impact", response_model=schemas.DeleteImpact)
def deal_delete_impact(deal_id: int, conn: Conn) -> dict:
    return deletes.deal_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn) -> Response:
    deletes.delete_deal(conn, deal_id)
    return Response(status_code=204)
