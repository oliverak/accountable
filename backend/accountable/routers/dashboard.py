from typing import Annotated, Any

from fastapi import APIRouter, Depends
from sqlalchemy.engine import Connection

from .. import db
from ..services.dashboard import dashboard

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])
Conn = Annotated[Connection, Depends(db.get_conn)]


@router.get("")
def get_dashboard(conn: Conn) -> dict[str, Any]:
    return dashboard(conn)
