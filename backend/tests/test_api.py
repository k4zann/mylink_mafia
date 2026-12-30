from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta
from threading import Barrier
from uuid import UUID, uuid4

import pytest
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError

from app import clock
from app.salary.models import Card, Employee, ShiftRow, Withdrawal
from app.seed import DEMO_EMPLOYEE_ID, seed

CURRENT = "/api/v1/salary/current"
WITHDRAWALS = "/api/v1/salary/withdrawals"
WALLET = "/api/v1/salary/card/wallet"
AVAILABLE = 10_818_892


def withdraw(client, amount, key="key-1", destination="mylink_card", **headers):
    return client.post(
        WITHDRAWALS,
        json={"amount": amount, "destination": destination},
        headers={"Idempotency-Key": key, **headers},
    )


def assert_problem(response, status, code):
    assert response.status_code == status, response.text
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["code"] == code


def add_employee(db, *, card=True) -> dict[str, str]:
    employee = Employee(id=uuid4(), salary=100, advance_percent=50)
    db.add(employee)
    db.flush()
    if card:
        db.add(Card(employee_id=employee.id, last4="0001"))
    db.commit()
    return {"MY-EMPLOYEE": str(employee.id)}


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
    assert UUID(withdrawals[0].pop("id"))
    assert withdrawals == [
        {
            "amount": 4_000_000,
            "destination": "mylink_card",
            "status": "completed",
            "created_at": "2026-12-11T18:05:00+05:00",
        }
    ]


def test_seed_is_safe_to_repeat(client, db):
    seed(db)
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
    assert_problem(response, 409, "insufficient_available")
    assert response.json()["available"] == AVAILABLE
    # A refused request does not use up its key.
    assert withdraw(client, AVAILABLE).status_code == 201


@pytest.mark.parametrize("amount", [0, -1, 1.5, 100.0, "100", None, True])
def test_invalid_amounts(client, amount):
    assert_problem(withdraw(client, amount), 422, "validation_error")


def test_idempotency_key_is_required(client):
    body = {"amount": 1, "destination": "bank_card"}
    assert_problem(client.post(WITHDRAWALS, json=body), 422, "validation_error")


def test_repeated_key_returns_the_first_result(client, db):
    first = withdraw(client, AVAILABLE)
    # Nothing is available any more, so this also proves the key is checked before the balance.
    again = withdraw(client, AVAILABLE)
    assert (again.status_code, again.json()) == (201, first.json())
    assert db.scalar(select(func.count()).select_from(Withdrawal)) == 2


@pytest.mark.parametrize("change", [{"amount": 101}, {"destination": "bank_card"}])
def test_repeated_key_with_another_body(client, change):
    withdraw(client, 100)
    assert_problem(withdraw(client, **{"amount": 100, **change}), 409, "idempotency_key_reused")


@pytest.mark.parametrize("keys", [("a", "b"), ("same", "same")])
def test_simultaneous_withdrawals(client, db, keys):
    barrier = Barrier(2)

    def send(key):
        barrier.wait()
        return withdraw(client, AVAILABLE, key=key)

    with ThreadPoolExecutor(2) as pool:
        responses = list(pool.map(send, keys))

    if keys[0] == keys[1]:
        assert [r.status_code for r in responses] == [201, 201]
        assert responses[0].json() == responses[1].json()
    else:
        succeeded, refused = sorted(responses, key=lambda r: r.status_code)
        assert succeeded.status_code == 201
        assert_problem(refused, 409, "insufficient_available")
        assert refused.json()["available"] == 0
    assert db.scalar(select(func.sum(Withdrawal.amount))) == 4_000_000 + AVAILABLE


def test_employees_see_only_their_own_data(client, db):
    other = add_employee(db)
    withdraw(client, 100, key="shared-key")
    body = client.get(CURRENT, headers=other).json()
    assert (body["salary"], body["days"], body["withdrawals"]) == (100, [], [])
    assert body["card"] == {"last4": "0001", "balance": 0, "in_wallet": False}
    # Keys belong to one employee: this is refused on balance, not answered with the other's row.
    assert_problem(withdraw(client, 100, key="shared-key", **other), 409, "insufficient_available")
    client.post(WALLET, headers=other)
    assert client.get(CURRENT).json()["card"]["in_wallet"] is False


@pytest.mark.parametrize(
    ("method", "path"), [("GET", CURRENT), ("POST", WITHDRAWALS), ("POST", WALLET)]
)
def test_identity(client, method, path):
    assert_problem(
        client.request(method, path, headers={"MY-EMPLOYEE": "not-a-uuid"}), 401, "unauthenticated"
    )
    assert_problem(
        client.request(method, path, headers={"MY-EMPLOYEE": str(uuid4())}),
        404,
        "employee_not_found",
    )
    del client.headers["MY-EMPLOYEE"]  # the client fixture sets it again
    assert_problem(client.request(method, path), 401, "unauthenticated")


def test_wallet_is_safe_to_repeat(client):
    expected = {"last4": "2027", "balance": 4_000_000, "in_wallet": True}
    for _ in range(2):
        response = client.post(WALLET)
        assert (response.status_code, response.json()) == (200, expected)
    assert client.get(CURRENT).json()["card"] == expected


def test_employee_without_a_card(client, db):
    headers = add_employee(db, card=False)
    assert client.get(CURRENT, headers=headers).json()["card"] is None
    assert_problem(client.post(WALLET, headers=headers), 404, "card_not_found")
    assert_problem(withdraw(client, 1, **headers), 404, "card_not_found")


def test_health_and_unknown_path(client):
    assert client.get("/health").json() == {"status": "ok"}
    assert_problem(client.get("/nothing"), 404, "not_found")


def test_demo_clock_starts_at_demo_now_and_runs(monkeypatch):
    start = datetime.fromisoformat("2026-12-22T14:20:00+05:00")
    monkeypatch.setattr(clock.settings, "demo_now", start)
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
def test_database_rejects_impossible_shifts(db, changes):
    times = {
        "start": "2026-11-02T09:00:00+05:00",
        "end": "2026-11-02T18:00:00+05:00",
        "break_start": "2026-11-02T13:00:00+05:00",
        "break_end": "2026-11-02T14:00:00+05:00",
        **changes,
    }
    times = {name: datetime.fromisoformat(value) for name, value in times.items()}
    db.add(ShiftRow(employee_id=DEMO_EMPLOYEE_ID, **times))
    with pytest.raises(IntegrityError):
        db.flush()
