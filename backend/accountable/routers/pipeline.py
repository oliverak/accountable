from typing import Annotated, Any

from fastapi import APIRouter, Depends
from sqlalchemy.engine import Connection

from .. import db, schemas
from ..services import records
from ..services.money import to_dollars
from ..services.stages import OPEN_STAGES, STAGE_LABELS, STAGES

router = APIRouter(prefix="/api/pipeline", tags=["pipeline"])
Conn = Annotated[Connection, Depends(db.get_conn)]


def board(conn: Connection) -> dict[str, Any]:
    """Deals grouped by stage in position order, with column and board totals."""
    deals = records.deals(conn)
    columns = []
    for stage in STAGES:
        in_stage = [d for d in deals if d["stage"] == stage]
        is_open = stage in OPEN_STAGES
        columns.append(
            {
                "stage": stage,
                "label": STAGE_LABELS[stage],
                "count": len(in_stage),
                "total_value": _sum(in_stage, "value"),
                # Expected revenue counts open deals only (C6).
                "expected_revenue": _sum(in_stage, "expected_revenue")
                if is_open
                else 0.0,
                "deals": in_stage,
            }
        )
    open_deals = [d for d in deals if d["stage"] in OPEN_STAGES]
    return {
        "columns": columns,
        "open_count": len(open_deals),
        "open_value": _sum(open_deals, "value"),
        "open_expected_revenue": _sum(open_deals, "expected_revenue"),
        "late_count": sum(d["is_late"] for d in open_deals),
    }


def _sum(deals: list[dict[str, Any]], key: str) -> float:
    # Sum in cents so totals never drift by a cent.
    return to_dollars(sum(round(d[key] * 100) for d in deals))


@router.get("", response_model=schemas.Pipeline)
def get_pipeline(conn: Conn) -> dict[str, Any]:
    return board(conn)
