from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core.models import AuthSession, Position, User
from app.core.security import hash_token
from tests.conftest import PASSWORD


def login(client: TestClient, email: str, password: str = PASSWORD):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def bearer(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def registration(position: Position, **changes) -> dict:
    return {
        "email": "New.Person@Example.com",
        "password": PASSWORD,
        "name": "Новый Человек",
        "position_id": position.id,
    } | changes


def test_register_creates_employee_and_signs_in(
    client: TestClient, db: Session, position: Position
):
    response = client.post(
        "/api/auth/register", json=registration(position, role="admin")
    )

    assert response.status_code == 201
    body = response.json()
    assert body["token_type"] == "bearer"
    assert body["user"]["email"] == "new.person@example.com"
    assert body["user"]["role"] == "employee"
    assert body["user"]["position"]["id"] == position.id
    cookie = response.headers["set-cookie"].lower()
    assert "httponly" in cookie
    assert "samesite=lax" in cookie
    assert "path=/" in cookie
    assert "secure" not in cookie
    assert client.get("/api/auth/me").json() == body["user"]

    session = db.scalars(select(AuthSession)).one()
    assert session.token_hash == hash_token(body["access_token"])
    lifetime = session.expires_at - datetime.now(UTC)
    assert timedelta(days=29, hours=23) < lifetime <= timedelta(days=30)


def test_register_rejects_duplicate_email_in_any_case(
    client: TestClient, employee: User, position: Position
):
    response = client.post(
        "/api/auth/register", json=registration(position, email="EMPLOYEE@example.com")
    )
    assert response.status_code == 409
    assert isinstance(response.json()["detail"], str)


@pytest.mark.parametrize("changes", [{"position_id": 999}, {"password": "short"}, {"name": " "}])
def test_register_rejects_invalid_data(client: TestClient, position: Position, changes: dict):
    response = client.post("/api/auth/register", json=registration(position, **changes))
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)


def test_login_by_cookie(client: TestClient, employee: User):
    assert login(client, "Employee@Example.com").status_code == 200
    assert client.get("/api/auth/me").json()["id"] == employee.id


def test_login_by_bearer(client: TestClient, mobile: TestClient, employee: User):
    token = login(client, employee.email).json()["access_token"]
    assert mobile.get("/api/auth/me").status_code == 401
    assert mobile.get("/api/auth/me", headers=bearer(token)).json()["id"] == employee.id


def test_login_does_not_reveal_whether_email_exists(client: TestClient, employee: User):
    wrong_password = login(client, employee.email, "wrong-password")
    unknown_email = login(client, "nobody@example.com")
    assert wrong_password.status_code == unknown_email.status_code == 401
    assert wrong_password.json() == unknown_email.json()
    assert "set-cookie" not in wrong_password.headers


def test_expired_session_is_rejected(client: TestClient, db: Session, employee: User):
    login(client, employee.email)
    db.execute(update(AuthSession).values(expires_at=datetime.now(UTC) - timedelta(seconds=1)))
    db.commit()
    assert client.get("/api/auth/me").status_code == 401


def test_logout_ends_session_and_clears_cookie(
    client: TestClient, mobile: TestClient, db: Session, employee: User
):
    token = login(client, employee.email).json()["access_token"]

    assert client.post("/api/auth/logout").status_code == 204

    assert "mylink_session" not in client.cookies
    assert mobile.get("/api/auth/me", headers=bearer(token)).status_code == 401
    assert db.scalar(select(func.count()).select_from(AuthSession)) == 0
