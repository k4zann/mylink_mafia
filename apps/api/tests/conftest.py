from collections.abc import Iterator
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.orm import Session

from app.config import settings

# Must run before anything imports app.db, which creates the engine from this setting.
dev_url = make_url(settings.database_url)
test_url = dev_url.set(database=f"{dev_url.database}_test")
settings.database_url = test_url.render_as_string(hide_password=False)

from app.core.models import Position, Role, User  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.db import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402

PASSWORD = "correct-password"


@pytest.fixture(scope="session", autouse=True)
def database() -> Iterator[None]:
    server = create_engine(dev_url, isolation_level="AUTOCOMMIT")
    with server.connect() as connection:
        connection.execute(text(f'DROP DATABASE IF EXISTS "{test_url.database}" WITH (FORCE)'))
        connection.execute(text(f'CREATE DATABASE "{test_url.database}"'))
    server.dispose()
    command.upgrade(Config(Path(__file__).parents[1] / "alembic.ini"), "head")
    yield
    engine.dispose()


@pytest.fixture
def db() -> Iterator[Session]:
    with SessionLocal() as session:
        yield session
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE positions, users, videos, production_jobs, city_state"
                " RESTART IDENTITY CASCADE"
            )
        )


@pytest.fixture
def position(db: Session) -> Position:
    position = Position(name="Электрик", has_physical_risk=True)
    db.add(position)
    db.commit()
    return position


@pytest.fixture
def employee(db: Session, position: Position) -> User:
    return add_user(db, position, "employee@example.com", Role.employee)


@pytest.fixture
def admin(db: Session, position: Position) -> User:
    return add_user(db, position, "admin@example.com", Role.admin)


def add_user(db: Session, position: Position, email: str, role: Role) -> User:
    user = User(
        email=email,
        password_hash=hash_password(PASSWORD),
        name="Тест",
        role=role,
        position=position,
    )
    db.add(user)
    db.commit()
    return user


@pytest.fixture
def client(db: Session) -> TestClient:
    """A client that keeps cookies, like a browser."""
    return TestClient(app)


@pytest.fixture
def mobile(db: Session) -> TestClient:
    """A second client with its own empty cookie jar, for bearer-token requests."""
    return TestClient(app)
