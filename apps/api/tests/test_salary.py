from collections.abc import Callable, Iterator
from concurrent.futures import ThreadPoolExecutor
from contextlib import suppress
from datetime import datetime, timedelta
from threading import Barrier, BrokenBarrierError

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.config import Settings
from app.core.models import User
from app.main import app
from app.salary import clock
from app.salary.clock import get_clock
from app.salary.models import Card, SalaryProfile, ShiftRow, Withdrawal
from app.salary.seed import seed_salary
from tests.test_auth import login

CURRENT = "/api/salary/current"
WITHDRAWALS = "/api/salary/withdrawals"
WALLET = "/api/salary/card/wallet"
AVAILABLE = 10_818_892
TOO_MUCH = "Сумма больше доступной"


@pytest.fixture
def set_time() -> Iterator[Callable[[datetime], None]]:
    def set_to(moment: datetime) -> None:
        app.dependency_overrides[get_clock] = lambda: lambda: moment

    yield set_to
    app.dependency_overrides.clear()


@pytest.fixture
def client(
    db: Session, client: TestClient, employee: User, set_time: Callable[[datetime], None]
) -> TestClient:
    """The signed-in demo employee at exactly 14:20 on 22 December 2026."""
    seed_salary(db, employee.id)
    db.commit()
    set_time(datetime.fromisoformat("2026-12-22T14:20:00+05:00"))
    login(client, employee.email)
    return client


@pytest.fixture
def other(db: Session, mobile: TestClient, admin: User) -> TestClient:
    """Another signed-in user, with a salary but no shifts or card."""
    db.add(SalaryProfile(user_id=admin.id, salary=100, advance_percent=50))
    db.commit()
    login(mobile, admin.email)
    return mobile


def withdraw(client, amount, key="key-1", destination="mylink_card"):
    return client.post(
        WITHDRAWALS,
        json={"amount": amount, "destination": destination},
        headers={"Idempotency-Key": key},
    )


def assert_refused(response, status, detail):
    assert (response.status_code, response.json()) == (status, {"detail": detail})


def test_demo_numbers(client):
    body = client.get(CURRENT).json()
    days, withdrawals = body.pop("days"), body.pop("withdrawals")
    assert body == {
        "server_time": "2026-12-22T14:20:00+05:00",
        "month": "2026-12",
        "salary": 45_000_000,
        "advance_percent": 50,
        "planned_seconds": 633_600,
        "worked_seconds": 417_300,
        "earned": 29_637_784,
        "withdrawn": 4_000_000,
        "available": AVAILABLE,
        "streak": 9,
        "card": {"last4": "2027", "balance": 4_000_000, "in_wallet": False},
    }
    assert len(days) == 22
    assert days[0] == {
        "start": "2026-12-01T09:00:00+05:00",
        "end": "2026-12-01T18:00:00+05:00",
        "break_start": "2026-12-01T13:00:00+05:00",
        "break_end": "2026-12-01T14:00:00+05:00",
        "check_in": "2026-12-01T08:57:00+05:00",
        "check_out": "2026-12-01T18:04:00+05:00",
    }
    assert withdrawals[0].pop("id")
    assert withdrawals == [
        {
            "amount": 4_000_000,
            "destination": "mylink_card",
            "status": "completed",
            "created_at": "2026-12-11T18:05:00+05:00",
        }
    ]


def test_seed_is_safe_to_repeat(client, db, employee):
    seed_salary(db, employee.id)
    db.commit()
    assert client.get(CURRENT).json()["withdrawn"] == 4_000_000


def test_new_month_keeps_the_card_balance(client, set_time):
    set_time(datetime.fromisoformat("2027-01-01T00:00:00+05:00"))
    body = client.get(CURRENT).json()
    assert (body["month"], body["days"], body["withdrawals"]) == ("2027-01", [], [])
    assert (body["earned"], body["withdrawn"], body["available"]) == (0, 0, 0)
    assert body["card"]["balance"] == 4_000_000


def test_withdraw_everything(client):
    response = withdraw(client, AVAILABLE, destination="bank_card")
    assert response.status_code == 201
    assert response.json()["status"] == "completed"
    body = client.get(CURRENT).json()
    assert body["available"] == 0
    assert body["withdrawals"][0] == response.json()
    assert body["card"]["balance"] == 4_000_000  # bank_card does not top up the MyLink card


def test_withdrawal_to_mylink_card_raises_its_balance(client):
    withdraw(client, 100)
    assert client.get(CURRENT).json()["card"]["balance"] == 4_000_100


def test_too_large_a_withdrawal(client):
    response = withdraw(client, AVAILABLE + 1)
    assert_refused(response, 409, TOO_MUCH)
    # A refused request does not use up its key.
    assert withdraw(client, AVAILABLE).status_code == 201


@pytest.mark.parametrize("amount", [0, -1, 1.5, 100.0, "100", None, True])
def test_invalid_amounts(client, amount):
    assert withdraw(client, amount).status_code == 422


def test_idempotency_key_is_required(client):
    body = {"amount": 1, "destination": "bank_card"}
    assert client.post(WITHDRAWALS, json=body).status_code == 422


def test_repeated_key_returns_the_first_result(client, db):
    first = withdraw(client, AVAILABLE)
    # Nothing is available any more, so this also proves the key is checked before the balance.
    again = withdraw(client, AVAILABLE)
    assert (again.status_code, again.json()) == (201, first.json())
    assert db.scalar(select(func.count()).select_from(Withdrawal)) == 2


@pytest.mark.parametrize("change", [{"amount": 101}, {"destination": "bank_card"}])
def test_repeated_key_with_another_body(client, change):
    withdraw(client, 100)
    assert_refused(
        withdraw(client, **{"amount": 100, **change}),
        409,
        "Этот ключ уже использован с другими данными",
    )


@pytest.mark.parametrize("keys", [("a", "b"), ("same", "same")])
def test_simultaneous_withdrawals(client, db, keys):
    # The clock is read between the key check and the insert. Without the row lock both requests
    # would meet here; with it the first one gives up waiting for the second.
    meeting = Barrier(2)
    now = datetime.fromisoformat("2026-12-22T14:20:00+05:00")

    def meet_and_tell_time():
        with suppress(BrokenBarrierError):
            meeting.wait(timeout=0.5)
        return now

    app.dependency_overrides[get_clock] = lambda: meet_and_tell_time

    def send(key):
        return withdraw(client, AVAILABLE, key=key)

    with ThreadPoolExecutor(2) as pool:
        responses = list(pool.map(send, keys))

    if keys[0] == keys[1]:
        assert [r.status_code for r in responses] == [201, 201]
        assert responses[0].json() == responses[1].json()
    else:
        succeeded, refused = sorted(responses, key=lambda r: r.status_code)
        assert succeeded.status_code == 201
        assert_refused(refused, 409, TOO_MUCH)
    assert db.scalar(select(func.sum(Withdrawal.amount))) == 4_000_000 + AVAILABLE


def test_users_see_only_their_own_data(client, other, db, admin):
    db.add(Card(user_id=admin.id, last4="0001"))
    db.commit()
    withdraw(client, 100, key="shared-key")
    body = other.get(CURRENT).json()
    assert (body["salary"], body["days"], body["withdrawals"]) == (100, [], [])
    assert body["card"] == {"last4": "0001", "balance": 0, "in_wallet": False}
    # Keys belong to one user: this is refused on balance, not answered with the other's row.
    assert_refused(withdraw(other, 100, key="shared-key"), 409, TOO_MUCH)
    other.post(WALLET)
    assert client.get(CURRENT).json()["card"]["in_wallet"] is False


@pytest.mark.parametrize(
    ("method", "path"), [("GET", CURRENT), ("POST", WITHDRAWALS), ("POST", WALLET)]
)
def test_needs_a_signed_in_user_with_a_salary(mobile, admin, method, path):
    assert_refused(mobile.request(method, path), 401, "Войдите в систему")
    login(mobile, admin.email)
    assert_refused(mobile.request(method, path), 404, "Для вас нет данных о зарплате")


def test_wallet_is_safe_to_repeat(client):
    expected = {"last4": "2027", "balance": 4_000_000, "in_wallet": True}
    for _ in range(2):
        response = client.post(WALLET)
        assert (response.status_code, response.json()) == (200, expected)
    assert client.get(CURRENT).json()["card"] == expected


def test_user_without_a_card(other):
    assert other.get(CURRENT).json()["card"] is None
    assert_refused(other.post(WALLET), 404, "У сотрудника нет карты MyLink")
    assert_refused(withdraw(other, 1), 404, "У сотрудника нет карты MyLink")


def test_empty_demo_now_selects_the_real_clock(monkeypatch):
    monkeypatch.setenv("MYLINK_SALARY_DEMO_NOW", "")
    assert Settings().salary_demo_now is None


def test_demo_clock_starts_at_demo_now_and_runs(monkeypatch):
    start = datetime.fromisoformat("2026-12-22T14:20:00+05:00")
    monkeypatch.setattr(clock.settings, "salary_demo_now", start)
    monkeypatch.setattr(clock, "_started", clock.monotonic() - 60)
    assert timedelta(seconds=60) <= clock.now() - start < timedelta(seconds=70)


@pytest.mark.parametrize(
    "changes",
    [
        {"end": "2026-11-02T08:00:00+05:00"},
        {"break_end": "2026-11-02T19:00:00+05:00"},
        {"check_out": "2026-11-02T18:00:00+05:00"},  # no check-in
    ],
)
def test_database_rejects_impossible_shifts(client, db, employee, changes):
    times = {
        "start": "2026-11-02T09:00:00+05:00",
        "end": "2026-11-02T18:00:00+05:00",
        "break_start": "2026-11-02T13:00:00+05:00",
        "break_end": "2026-11-02T14:00:00+05:00",
        **changes,
    }
    times = {name: datetime.fromisoformat(value) for name, value in times.items()}
    db.add(ShiftRow(user_id=employee.id, **times))
    with pytest.raises(IntegrityError):
        db.flush()
