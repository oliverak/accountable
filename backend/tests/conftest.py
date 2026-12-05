from collections.abc import Iterator
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.engine import Engine

from accountable import db
from accountable.main import create_app
from accountable.seed import seed

TODAY = date(2026, 12, 5)


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch: pytest.MonkeyPatch) -> date:
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY.isoformat())
    return TODAY


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "test.db"


@pytest.fixture
def engine(db_path: Path) -> Iterator[Engine]:
    """An empty database with all tables."""
    engine = db.make_engine(db_path)
    db.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def seeded_engine(engine: Engine) -> Engine:
    seed(engine)
    return engine


@pytest.fixture
def client(engine: Engine, db_path: Path) -> Iterator[TestClient]:
    """Test client on an empty database (the file exists, so no auto-seed)."""
    with TestClient(create_app(db_path)) as test_client:
        yield test_client
