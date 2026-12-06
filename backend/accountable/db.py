"""SQLite engine, schema and connection handling (SQLAlchemy Core)."""

from collections.abc import Iterator
from datetime import UTC, datetime
from pathlib import Path

import sqlalchemy as sa
from fastapi import Request
from sqlalchemy import event
from sqlalchemy.engine import Connection, Engine


class UTCDateTime(sa.types.TypeDecorator[datetime]):
    """Stores aware datetimes as fixed-width UTC ISO strings: 2026-12-05T09:30:00Z."""

    impl = sa.String(20)
    cache_ok = True

    def process_bind_param(
        self, value: datetime | None, dialect: sa.Dialect
    ) -> str | None:
        if value is None:
            return None
        if value.tzinfo is None:
            raise ValueError("naive datetime given; use an aware UTC datetime")
        return value.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")

    def process_result_value(
        self, value: str | None, dialect: sa.Dialect
    ) -> datetime | None:
        if value is None:
            return None
        return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=UTC)


metadata = sa.MetaData()


def _timestamps() -> list[sa.Column]:
    return [
        sa.Column("created_at", UTCDateTime, nullable=False),
        sa.Column("updated_at", UTCDateTime, nullable=False),
    ]


organizations = sa.Table(
    "organizations",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String, nullable=False),
    sa.Column("website", sa.String),
    sa.Column("industry", sa.String),
    sa.Column("notes", sa.Text),
    *_timestamps(),
)

contacts = sa.Table(
    "contacts",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String, nullable=False),
    sa.Column("email", sa.String),
    sa.Column("phone", sa.String),
    sa.Column("job_title", sa.String),
    sa.Column(
        "organization_id",
        sa.Integer,
        sa.ForeignKey("organizations.id", ondelete="SET NULL"),
        index=True,
    ),
    sa.Column("status", sa.String, nullable=False, server_default="lead"),
    *_timestamps(),
    sa.CheckConstraint(
        "status IN ('lead', 'qualified', 'customer')", name="contact_status"
    ),
)

deals = sa.Table(
    "deals",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("name", sa.String, nullable=False),
    sa.Column(
        "organization_id",
        sa.Integer,
        sa.ForeignKey("organizations.id", ondelete="SET NULL"),
        index=True,
    ),
    sa.Column(
        "main_contact_id",
        sa.Integer,
        sa.ForeignKey("contacts.id", ondelete="SET NULL"),
        index=True,
    ),
    sa.Column("stage", sa.String, nullable=False),
    sa.Column("value_cents", sa.Integer, nullable=False),
    sa.Column("probability", sa.Integer, nullable=False),
    sa.Column("close_date", sa.Date),
    sa.Column("closed_reason", sa.Text),
    sa.Column("position", sa.Integer, nullable=False),
    *_timestamps(),
    sa.CheckConstraint(
        "stage IN ('new', 'qualified', 'proposal', 'negotiation', 'won', 'lost')",
        name="deal_stage",
    ),
    sa.CheckConstraint("value_cents >= 0", name="deal_value"),
    sa.CheckConstraint("probability BETWEEN 0 AND 100", name="deal_probability"),
    sa.Index("ix_deals_stage_position", "stage", "position"),
)

activities = sa.Table(
    "activities",
    metadata,
    sa.Column("id", sa.Integer, primary_key=True),
    sa.Column("type", sa.String, nullable=False),
    sa.Column("description", sa.Text, nullable=False),
    sa.Column("occurred_at", UTCDateTime, nullable=False, index=True),
    sa.Column(
        "contact_id",
        sa.Integer,
        sa.ForeignKey("contacts.id", ondelete="SET NULL"),
        index=True,
    ),
    sa.Column(
        "deal_id",
        sa.Integer,
        sa.ForeignKey("deals.id", ondelete="SET NULL"),
        index=True,
    ),
    sa.Column("subject_label", sa.String, nullable=False),
    sa.Column("follow_up_date", sa.Date, index=True),
    sa.Column("follow_up_done", sa.Boolean, nullable=False, server_default=sa.false()),
    *_timestamps(),
    sa.CheckConstraint(
        "type IN ('note', 'call', 'email', 'stage_change')", name="activity_type"
    ),
)


def make_engine(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = sa.create_engine(f"sqlite:///{path.as_posix()}")

    @event.listens_for(engine, "connect")
    def _enable_foreign_keys(dbapi_connection, _record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return engine


def create_all(engine: Engine) -> None:
    metadata.create_all(engine)


def reset(engine: Engine) -> None:
    metadata.drop_all(engine)
    metadata.create_all(engine)


def get_conn(request: Request) -> Iterator[Connection]:
    """FastAPI dependency: one transaction per request, committed on success."""
    engine: Engine = request.app.state.engine
    with engine.begin() as conn:
        yield conn
