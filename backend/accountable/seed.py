"""Sample data (spec section 6), with dates relative to today and a fixed random seed.

Run with `npm run seed` or `uv run python -m accountable.seed [--empty]`.
"""

import argparse
import random
from dataclasses import dataclass, field
from datetime import date, timedelta

import sqlalchemy as sa
from sqlalchemy.engine import Engine

from . import config, db
from .services.stages import DEFAULT_PROBABILITY, OPEN_STAGES, STAGES, stage_change_text

RANDOM_SEED = 20261205

ORGANIZATIONS = [
    (
        "Northwind Analytics",
        "Software",
        "northwind-analytics.example",
        "Data platform team, budget set each January.",
    ),
    (
        "Ferrocraft Industries",
        "Manufacturing",
        "ferrocraft.example",
        "Metal parts for the automotive sector.",
    ),
    (
        "Harbor Health Clinics",
        "Healthcare",
        "harborhealth.example",
        "Twelve clinics, central purchasing.",
    ),
    (
        "Bluebell Home Goods",
        "Retail",
        "bluebellhome.example",
        "Online and three stores. Busy before the holidays.",
    ),
    (
        "Swiftline Logistics",
        "Logistics",
        "swiftline.example",
        "Regional freight, growing fast.",
    ),
    (
        "Granite Ridge Capital",
        "Finance",
        "graniteridge.example",
        "Asset manager. Needs security review for any purchase.",
    ),
    (
        "Maplewood Academy",
        "Education",
        "maplewood.example",
        "Private school group, fiscal year starts in July.",
    ),
    (
        "Quillstone Software",
        "Software",
        "quillstone.example",
        "Small product company, quick decisions.",
    ),
    (
        "Ironvale Fabrication",
        "Manufacturing",
        "ironvale.example",
        "Custom fabrication, two plants.",
    ),
    (
        "Cedar Point Pharmacy",
        "Healthcare",
        "cedarpointrx.example",
        "Independent pharmacy chain.",
    ),
    (
        "Lumen Outfitters",
        "Retail",
        "lumenoutfitters.example",
        "Outdoor gear, strong online sales.",
    ),
    (
        "Portside Freight",
        "Logistics",
        "portsidefreight.example",
        "Port operations and warehousing.",
    ),
    (
        "Keystone Credit Union",
        "Finance",
        "keystonecu.example",
        "Member-owned, cautious buyers.",
    ),
    (
        "Brightpath Learning",
        "Education",
        "brightpath.example",
        "Online courses for adults.",
    ),
    (
        "Tidewater Systems",
        "Software",
        "tidewater.example",
        "IT services and custom software.",
    ),
]

FIRST_NAMES = [
    "Amelia",
    "Ben",
    "Carla",
    "Daniel",
    "Elena",
    "Farid",
    "Grace",
    "Hugo",
    "Ines",
    "Jonah",
    "Kira",
    "Liam",
    "Maya",
    "Noah",
    "Olivia",
    "Pablo",
    "Quinn",
    "Rosa",
    "Samir",
    "Tara",
    "Umar",
    "Vera",
    "Wes",
    "Ximena",
    "Yusuf",
    "Zoe",
    "Aaron",
    "Bianca",
    "Caleb",
    "Dana",
    "Emil",
    "Fiona",
    "Gavin",
    "Hana",
    "Isaac",
    "Julia",
    "Kofi",
    "Lena",
    "Marco",
    "Nadia",
]
LAST_NAMES = [
    "Albright",
    "Barros",
    "Chen",
    "Dalton",
    "Eriksen",
    "Fischer",
    "Garcia",
    "Hale",
    "Ivanova",
    "Jensen",
    "Kowalski",
    "Lambert",
    "Morales",
    "Nakamura",
    "Okafor",
    "Patel",
    "Quinlan",
    "Reyes",
    "Silva",
    "Thompson",
    "Ueda",
    "Varga",
    "Whitaker",
    "Xu",
    "Young",
    "Zimmer",
    "Abbott",
    "Brennan",
    "Castillo",
    "Duarte",
    "Ellis",
    "Ferreira",
    "Grant",
    "Hughes",
    "Iqbal",
    "Jovanovic",
    "Keller",
    "Lindqvist",
    "Mendes",
    "Novak",
]
JOB_TITLES = [
    "Operations Manager",
    "Head of IT",
    "CFO",
    "Purchasing Lead",
    "Director of Sales",
    "Office Manager",
    "CEO",
    "Project Manager",
    "Finance Director",
    "Product Owner",
]
DEAL_KINDS = [
    "annual license",
    "platform rollout",
    "pilot",
    "expansion",
    "support contract",
    "renewal",
    "training package",
    "integration project",
    "upgrade",
    "multi-site rollout",
]

WON_REASONS = [
    "Best fit for their workflow",
    "Price came in under budget",
    "Strong references",
    "Fast onboarding plan",
    "Existing relationship",
]
LOST_REASONS = [
    "Went with a cheaper competitor",
    "Budget frozen",
    "Project postponed",
    "Chose to build in-house",
    "No decision maker engaged",
]

NOTES = [
    "Shared pricing overview",
    "Asked for a case study",
    "Wants a demo for the wider team",
    "Budget confirmed for next quarter",
    "Raised questions about data export",
    "Prefers email over calls",
    "Interested in the reporting features",
]
CALLS = [
    "Intro call, walked through needs",
    "Follow-up call on the proposal",
    "Discussed timeline",
    "Checked in after the demo",
    "Call with their finance team",
    "Quick call about contract terms",
]
EMAILS = [
    "Sent proposal",
    "Sent meeting notes",
    "Shared contract draft",
    "Sent onboarding plan",
    "Replied to questions on security",
    "Sent revised quote",
]
FOLLOW_UPS = [
    ("call", "Call to confirm the next steps"),
    ("email", "Send the updated quote"),
    ("call", "Check whether the budget was approved"),
    ("email", "Share the case study they asked for"),
    ("note", "Prepare the demo for their team"),
    ("call", "Chase signature on the contract"),
    ("email", "Send onboarding checklist"),
    ("call", "Book a meeting with the decision maker"),
    ("email", "Follow up on the pilot results"),
    ("note", "Review their feedback on the proposal"),
]


@dataclass
class Plan:
    """Rows to insert, built in memory first so ids are known up front."""

    organizations: list[dict] = field(default_factory=list)
    contacts: list[dict] = field(default_factory=list)
    deals: list[dict] = field(default_factory=list)
    activities: list[dict] = field(default_factory=list)


def _stamp(day: date, hour: int = 9, minute: int = 0) -> dict:
    moment = config.at_local(day, hour, minute)
    return {"created_at": moment, "updated_at": moment}


def build(today: date) -> Plan:
    rng = random.Random(RANDOM_SEED)
    plan = Plan()
    _add_organizations(plan, today, rng)
    _add_contacts(plan, today, rng)
    _add_deals(plan, today, rng)
    _add_contact_activities(plan, today, rng)
    _add_follow_ups(plan, today, rng)
    plan.activities.sort(key=lambda a: a["occurred_at"])
    for activity_id, activity in enumerate(plan.activities, start=1):
        activity["id"] = activity_id
    return plan


def _days_ago(today: date, rng: random.Random, low: int, high: int) -> date:
    return today - timedelta(days=rng.randint(low, high))


def _add_organizations(plan: Plan, today: date, rng: random.Random) -> None:
    for index, (name, industry, domain, notes) in enumerate(ORGANIZATIONS, start=1):
        plan.organizations.append(
            {
                "id": index,
                "name": name,
                "industry": industry,
                "website": f"https://{domain}",
                "notes": notes,
                **_stamp(_days_ago(today, rng, 300, 400)),
            }
        )


def _add_contacts(plan: Plan, today: date, rng: random.Random) -> None:
    """36 contacts in organizations (15 customers, 10 qualified, 11 leads), 4 leads on their own."""
    org_statuses = ["customer"] * 15 + ["qualified"] * 10 + ["lead"] * 11
    rng.shuffle(org_statuses)
    names = list(zip(FIRST_NAMES, rng.sample(LAST_NAMES, len(LAST_NAMES)), strict=True))
    for index in range(40):
        first, last = names[index]
        if index < 36:
            org_id = index % 15 + 1
            status = org_statuses[index]
            domain = ORGANIZATIONS[org_id - 1][2]
        else:
            org_id = None
            status = "lead"
            domain = "mail.example"
        plan.contacts.append(
            {
                "id": index + 1,
                "name": f"{first} {last}",
                "email": f"{first.lower()}.{last.lower()}@{domain}",
                "phone": f"+1 555 {rng.randint(100, 999)} {rng.randint(1000, 9999)}",
                "job_title": rng.choice(JOB_TITLES),
                "organization_id": org_id,
                "status": status,
                **_stamp(_days_ago(today, rng, 200, 360)),
            }
        )


def _deal_specs(
    plan: Plan, today: date, rng: random.Random
) -> list[tuple[str, dict | None, date]]:
    """Stage, main contact and close date of each deal: 12 won and 6 lost over the past
    12 months, 22 open (4 of them late)."""
    org_contacts = [c for c in plan.contacts if c["organization_id"] is not None]
    customers = [c for c in org_contacts if c["status"] == "customer"]
    won_contacts = rng.sample(customers, 12)
    lost_contacts = rng.sample([c for c in org_contacts if c not in won_contacts], 6)
    open_contacts: list[dict | None] = [rng.choice(org_contacts) for _ in range(20)] + [
        None,
        None,
    ]
    rng.shuffle(open_contacts)

    open_stages = (
        ["new"] * 7 + ["qualified"] * 6 + ["proposal"] * 5 + ["negotiation"] * 4
    )
    late_slots = {0, 7, 13, 18}  # one late deal in each open stage

    specs: list[tuple[str, dict | None, date]] = []
    for month_back, contact in enumerate(won_contacts):
        specs.append(("won", contact, _day_in_month(today, month_back, rng)))
    for n, contact in enumerate(lost_contacts):
        specs.append(("lost", contact, _day_in_month(today, n * 2 + 1, rng)))
    for n, (stage, contact) in enumerate(zip(open_stages, open_contacts, strict=True)):
        if n in late_slots:
            close = today - timedelta(days=rng.randint(3, 20))
        else:
            close = today + timedelta(days=rng.randint(5, 90))
        specs.append((stage, contact, close))
    return specs


def _add_deals(plan: Plan, today: date, rng: random.Random) -> None:
    positions = dict.fromkeys(STAGES, 0)
    used_names: set[str] = set()
    for deal_id, (stage, contact, close) in enumerate(
        _deal_specs(plan, today, rng), start=1
    ):
        org_id = contact["organization_id"] if contact else rng.randint(1, 15)
        name = _unique_deal_name(org_id, used_names, rng)
        history = _stage_history(stage, rng)
        closed = stage not in OPEN_STAGES
        last_change = close if closed else today - timedelta(days=rng.randint(2, 30))
        created = last_change - timedelta(
            days=rng.randint(20, 60) * max(len(history), 1)
        )
        reason = None
        if closed and rng.random() < 0.85:
            reason = rng.choice(WON_REASONS if stage == "won" else LOST_REASONS)

        plan.deals.append(
            {
                "id": deal_id,
                "name": name,
                "organization_id": org_id,
                "main_contact_id": contact["id"] if contact else None,
                "stage": stage,
                "value_cents": rng.randrange(2_000, 120_001, 500) * 100,
                "probability": DEFAULT_PROBABILITY[stage],
                "close_date": close,
                "closed_reason": reason,
                "position": positions[stage],
                **_stamp(created),
                "updated_at": config.at_local(last_change, 15),
            }
        )
        positions[stage] += 1
        _add_stage_changes(plan, deal_id, name, history, created, last_change)

        # A couple of notes, calls or emails on the deal.
        for _ in range(rng.choice([0, 1, 1])):
            span = max((min(last_change, today) - created).days, 1)
            when = max(
                created + timedelta(days=rng.randint(0, span)),
                today - timedelta(days=364),
            )
            plan.activities.append(_logged(rng, when, deal_id=deal_id, label=name))


def _unique_deal_name(org_id: int, used_names: set[str], rng: random.Random) -> str:
    org_short = ORGANIZATIONS[org_id - 1][0].split()[0]
    name = f"{org_short} {rng.choice(DEAL_KINDS)}"
    while name in used_names:
        name = f"{org_short} {rng.choice(DEAL_KINDS)}"
    used_names.add(name)
    return name


def _add_stage_changes(
    plan: Plan,
    deal_id: int,
    name: str,
    history: list[str],
    created: date,
    last_change: date,
) -> None:
    """Stage-change entries, spread evenly between creation and the last change."""
    steps = len(history) - 1
    for step in range(steps):
        when = last_change - (last_change - created) * (steps - 1 - step) / max(
            steps, 1
        )
        plan.activities.append(
            _activity(
                "stage_change",
                stage_change_text(history[step], history[step + 1]),
                config.at_local(when, 15, 0),
                deal_id=deal_id,
                label=name,
            )
        )


def _add_contact_activities(plan: Plan, today: date, rng: random.Random) -> None:
    """Activities on contacts over the past 12 months."""
    for contact in plan.contacts:
        for _ in range(rng.randint(0, 2)):
            day = _days_ago(today, rng, 1, 360)
            plan.activities.append(
                _logged(rng, day, contact_id=contact["id"], label=contact["name"])
            )


def _add_follow_ups(plan: Plan, today: date, rng: random.Random) -> None:
    """4 overdue, 2 due today, 4 upcoming, all open; plus 8 done."""
    due_offsets = [-9, -6, -3, -1, 0, 0, 2, 5, 8, 13]
    for (kind, text), offset in zip(FOLLOW_UPS, due_offsets, strict=True):
        plan.activities.append(
            _follow_up(rng, plan, today, kind, text, offset, done=False)
        )
    for n in range(8):
        kind, text = FOLLOW_UPS[n]
        offset = -rng.randint(15, 200)
        plan.activities.append(
            _follow_up(rng, plan, today, kind, text, offset, done=True)
        )


def _day_in_month(today: date, months_back: int, rng: random.Random) -> date:
    year, month = today.year, today.month - months_back
    while month < 1:
        month += 12
        year -= 1
    # This month's deals close before today, so nothing in the sample data is logged later than now.
    last_day = max(today.day - 1, 1) if months_back == 0 else 28
    return date(year, month, rng.randint(1, last_day))


def _stage_history(stage: str, rng: random.Random) -> list[str]:
    """Stages a deal went through, from the one it was created at to the current one."""
    if stage in OPEN_STAGES:
        current = OPEN_STAGES.index(stage)
        start = max(0, current - rng.randint(0, 1))
        return OPEN_STAGES[start : current + 1]
    reached = rng.choice([2, 3]) if stage == "won" else rng.randint(0, 3)
    start = max(0, reached - rng.randint(0, 1))
    return [*OPEN_STAGES[start : reached + 1], stage]


def _activity(
    kind: str, text: str, when, *, label: str, deal_id=None, contact_id=None
) -> dict:
    return {
        "type": kind,
        "description": text,
        "occurred_at": when,
        "contact_id": contact_id,
        "deal_id": deal_id,
        "subject_label": label,
        "follow_up_date": None,
        "follow_up_done": False,
        "created_at": when,
        "updated_at": when,
    }


def _logged(rng: random.Random, day: date, **link) -> dict:
    kind = rng.choice(["note", "call", "email"])
    text = rng.choice({"note": NOTES, "call": CALLS, "email": EMAILS}[kind])
    when = config.at_local(day, rng.randint(8, 17), rng.choice([0, 15, 30, 45]))
    return _activity(kind, text, when, **link)


def _follow_up(
    rng, plan: Plan, today: date, kind: str, text: str, offset: int, *, done: bool
) -> dict:
    due = today + timedelta(days=offset)
    logged = min(due, today) - timedelta(days=rng.randint(3, 14))
    if rng.random() < 0.5:
        deal = rng.choice([d for d in plan.deals if d["stage"] in OPEN_STAGES])
        link = {"deal_id": deal["id"], "label": deal["name"]}
    else:
        contact = rng.choice(plan.contacts)
        link = {"contact_id": contact["id"], "label": contact["name"]}
    when = config.at_local(logged, rng.randint(9, 16), 0)
    activity = _activity(kind, text, when, **link)
    activity["follow_up_date"] = due
    activity["follow_up_done"] = done
    return activity


def seed(engine: Engine, *, empty: bool = False, today: date | None = None) -> None:
    """Drop and recreate every table, then insert the sample data unless empty."""
    db.reset(engine)
    if empty:
        return
    plan = build(today or config.today())
    with engine.begin() as conn:
        conn.execute(sa.insert(db.organizations), plan.organizations)
        conn.execute(sa.insert(db.contacts), plan.contacts)
        conn.execute(sa.insert(db.deals), plan.deals)
        conn.execute(sa.insert(db.activities), plan.activities)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Reset the Accountable database.")
    parser.add_argument(
        "--empty", action="store_true", help="create empty tables, no sample data"
    )
    args = parser.parse_args(argv)
    path = config.db_path()
    engine = db.make_engine(path)
    seed(engine, empty=args.empty)
    engine.dispose()
    print(f"{'Emptied' if args.empty else 'Seeded'} {path}")


if __name__ == "__main__":
    main()
