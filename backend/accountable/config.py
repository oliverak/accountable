"""Runtime settings, read from the environment.

ACCOUNTABLE_DB     path of the SQLite file (default: data/accountable.db in the repo)
ACCOUNTABLE_TODAY  fixed "today" as YYYY-MM-DD, used by tests
"""

import os
from datetime import UTC, date, datetime, time
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_DB = REPO_ROOT / "data" / "accountable.db"


def db_path() -> Path:
    value = os.environ.get("ACCOUNTABLE_DB")
    if not value:
        return DEFAULT_DB
    path = Path(value)
    return path if path.is_absolute() else REPO_ROOT / path


def today() -> date:
    """The server's local date, unless fixed by ACCOUNTABLE_TODAY."""
    value = os.environ.get("ACCOUNTABLE_TODAY")
    return date.fromisoformat(value) if value else date.today()


def now() -> datetime:
    """Current time in UTC. With a fixed today, the date part follows it."""
    current = datetime.now().astimezone()
    if os.environ.get("ACCOUNTABLE_TODAY"):
        current = datetime.combine(today(), current.timetz())
    return current.astimezone(UTC)


def at_local(day: date, hour: int = 9, minute: int = 0) -> datetime:
    """A local wall-clock time on a given day, as a UTC datetime."""
    return datetime.combine(day, time(hour, minute)).astimezone().astimezone(UTC)
