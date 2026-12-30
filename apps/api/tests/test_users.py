from fastapi.testclient import TestClient

from app.core.models import User
from tests.test_auth import login


def test_users_are_admin_only(client: TestClient, employee: User, admin: User):
    reset_url = f"/api/users/{admin.id}/password"
    new_password = {"password": "changed-password"}

    assert client.get("/api/users").status_code == 401
    assert client.put(reset_url, json=new_password).status_code == 401

    login(client, employee.email)
    assert client.get("/api/users").status_code == 403
    assert client.put(reset_url, json=new_password).status_code == 403

    login(client, admin.email)
    response = client.get("/api/users")
    assert response.status_code == 200
    assert [user["id"] for user in response.json()] == [employee.id, admin.id]


def test_password_reset_ends_all_sessions_of_that_user(
    client: TestClient, mobile: TestClient, employee: User, admin: User
):
    first = login(mobile, employee.email).json()["access_token"]
    second = login(mobile, employee.email).json()["access_token"]
    mobile.cookies.clear()
    login(client, admin.email)

    response = client.put(
        f"/api/users/{employee.id}/password", json={"password": "changed-password"}
    )

    assert response.status_code == 204
    for token in (first, second):
        headers = {"Authorization": f"Bearer {token}"}
        assert mobile.get("/api/auth/me", headers=headers).status_code == 401
    assert client.get("/api/auth/me").status_code == 200  # the admin stays signed in
    assert login(mobile, employee.email).status_code == 401
    assert login(mobile, employee.email, "changed-password").status_code == 200


def test_password_reset_for_unknown_user(client: TestClient, admin: User):
    login(client, admin.email)
    response = client.put("/api/users/999/password", json={"password": "changed-password"})
    assert response.status_code == 404
