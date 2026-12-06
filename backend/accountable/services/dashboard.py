"""Dashboard figures (D1 to D6), computed from current data on every request."""

from datetime import date, timedelta
from typing import Any

import sqlalchemy as sa
from sqlalchemy.engine import Connection

from .. import config, db
from . import records
from .money import expected_cents, to_dollars
from .stages import OPEN_STAGES, STAGE_LABELS

FUNNEL_STAGES = [*OPEN_STAGES, "won"]


def _month_start(day: date, months_back: int) -> date:
    index = day.year * 12 + day.month - 1 - months_back
    return date(index // 12, index % 12 + 1, 1)


def _closed_summary(
    deals: list[dict[str, Any]], start: date, end: date
) -> dict[str, Any]:
    in_range = [
        d
        for d in deals
        if d["close_date"] is not None and start <= d["close_date"] <= end
    ]
    won = [d for d in in_range if d["stage"] == "won"]
    lost = [d for d in in_range if d["stage"] == "lost"]
    decided = len(won) + len(lost)
    return {
        "won_value": to_dollars(sum(d["value_cents"] for d in won)),
        "won_count": len(won),
        "lost_count": len(lost),
        "win_rate": len(won) / decided if decided else None,
    }


def dashboard(conn: Connection) -> dict[str, Any]:
    today = config.today()
    d = db.deals
    all_deals = [dict(r) for r in conn.execute(sa.select(d)).mappings()]

    # Twelve months including the current one, and the twelve before for comparison.
    start = _month_start(today, 11)
    end = _month_start(today, -1) - timedelta(days=1)
    previous_start = _month_start(today, 23)
    revenue = _closed_summary(all_deals, start, end)
    revenue["previous"] = _closed_summary(
        all_deals, previous_start, start - timedelta(days=1)
    )

    months = []
    for back in range(11, -1, -1):
        first = _month_start(today, back)
        last = _month_start(today, back - 1) - timedelta(days=1)
        summary = _closed_summary(all_deals, first, last)
        months.append(
            {
                "month": first.strftime("%Y-%m"),
                "revenue_won": summary["won_value"],
                "deals_won": summary["won_count"],
                "deals_lost": summary["lost_count"],
            }
        )

    open_deals = [x for x in all_deals if x["stage"] in OPEN_STAGES]
    by_stage = []
    for stage in OPEN_STAGES:
        in_stage = [x for x in open_deals if x["stage"] == stage]
        by_stage.append(
            {
                "stage": stage,
                "label": STAGE_LABELS[stage],
                "count": len(in_stage),
                "value": to_dollars(sum(x["value_cents"] for x in in_stage)),
                "expected_revenue": to_dollars(
                    sum(
                        expected_cents(x["value_cents"], x["probability"])
                        for x in in_stage
                    )
                ),
            }
        )
    closing_soon = records.deals(
        conn,
        sa.and_(d.c.stage.in_(OPEN_STAGES), d.c.close_date >= today),
        order=(d.c.close_date, d.c.id),
    )[:5]
    open_summary = {
        "value": to_dollars(sum(x["value_cents"] for x in open_deals)),
        "count": len(open_deals),
        "late_count": sum(
            records.is_late(x["stage"], x["close_date"], today) for x in open_deals
        ),
        "expected_revenue": to_dollars(
            sum(expected_cents(x["value_cents"], x["probability"]) for x in open_deals)
        ),
        "by_stage": by_stage,
        "closing_soon": closing_soon,
    }

    # Funnel (concern 7): value at each stage or any later one, Lost excluded.
    funnel = []
    previous_value: int | None = None
    for i, stage in enumerate(FUNNEL_STAGES):
        reached = [x for x in all_deals if x["stage"] in FUNNEL_STAGES[i:]]
        value = sum(x["value_cents"] for x in reached)
        funnel.append(
            {
                "stage": stage,
                "label": STAGE_LABELS[stage],
                "count": len(reached),
                "value": to_dollars(value),
                "share_of_previous": (
                    None
                    if previous_value is None
                    else (value / previous_value if previous_value else 0)
                ),
            }
        )
        previous_value = value

    a = db.activities
    follow_ups = records.activities(
        conn, sa.and_(a.c.follow_up_date.is_not(None), a.c.follow_up_done.is_(False))
    )
    follow_ups.sort(key=lambda x: (x["follow_up_date"], x["occurred_at"], x["id"]))
    for item in follow_ups:
        days = (item["follow_up_date"] - today).days
        item["due_state"] = (
            "overdue" if days < 0 else "today" if days == 0 else "upcoming"
        )
        item["due_in_days"] = days

    return {
        "today": today,
        "revenue": revenue,
        "months": months,
        "open": open_summary,
        "funnel": funnel,
        "follow_ups": follow_ups,
        "recent_activity": records.activities(conn, limit=10),
    }
