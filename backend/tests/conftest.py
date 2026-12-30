from collections.abc import Callable, Iterator
from datetime import datetime
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, make_url, text
from sqlalchemy.orm import Session

from app.config import settings

# Must run before anything imports app.db, which creates the engine from this setting.
dev_url = make_url(settings.database_url)
test_url = dev_url.set(database=f"{dev_url.database}_test")
settings.database_url = test_url.render_as_string(hide_password=False)

from app.clock import get_clock  # noqa: E402
from app.main import app  # noqa: E402
from app.seed import DEMO_EMPLOYEE_ID, seed  # noqa: E402

DEMO_TIME = datetime.fromisoformat("2026-12-22T14:20:00+05:00")


@pytest.fixture(scope="session")
def database() -> Iterator[Engine]:
    server = create_engine(dev_url, isolation_level="AUTOCOMMIT")
    with server.connect() as connection:
        connection.execute(text(f'DROP DATABASE IF EXISTS "{test_url.database}" WITH (FORCE)'))
        connection.execute(text(f'CREATE DATABASE "{test_url.database}"'))
    server.dispose()
    command.upgrade(Config(Path(__file__).parents[1] / "alembic.ini"), "head")
    engine = create_engine(test_url)
    yield engine
    engine.dispose()


@pytest.fixture
def db(database: Engine) -> Iterator[Session]:
    """The demo data, loaded afresh for every test."""
    with database.begin() as connection:
        connection.execute(text("TRUNCATE employees, shifts, withdrawals, cards"))
    with Session(database) as session:
        seed(session)
        session.commit()
        yield session


@pytest.fixture(scope="session")
def shared_client(database: Engine) -> Iterator[TestClient]:
    # Entered once: the async engine's connections belong to a single event loop.
    with TestClient(app, raise_server_exceptions=False) as client:
        yield client


@pytest.fixture
def set_time() -> Iterator[Callable[[datetime], None]]:
    def set_to(moment: datetime) -> None:
        app.dependency_overrides[get_clock] = lambda: lambda: moment

    yield set_to
    app.dependency_overrides.clear()


@pytest.fixture
def client(
    db: Session, shared_client: TestClient, set_time: Callable[[datetime], None]
) -> TestClient:
    """The demo employee at exactly 14:20 on 22 December 2026."""
    set_time(DEMO_TIME)
    shared_client.headers["MY-EMPLOYEE"] = str(DEMO_EMPLOYEE_ID)
    return shared_client
