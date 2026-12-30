"""Load the demo employee, the same data as in the mobile app. Safe to run again."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.config import settings
from app.salary.calculation import ALMATY
from app.salary.models import (
    Card,
    Destination,
    Employee,
    ShiftRow,
    Withdrawal,
    WithdrawalStatus,
)

DEMO_EMPLOYEE_ID = UUID("00000000-0000-4000-8000-000000000001")


def _at(day: int, hour: int, minute: int = 0) -> datetime:
    return datetime(2026, 12, day, hour, minute, tzinfo=ALMATY)


def _check_in(day: int) -> datetime | None:
    if day > 22:
        return None
    return _at(day, 9, 25) if day == 8 else _at(day, 8, 57)


def seed(db: Session) -> None:
    if db.get(Employee, DEMO_EMPLOYEE_ID):
        return
    db.add(Employee(id=DEMO_EMPLOYEE_ID, salary=450_000 * 100, advance_percent=50))
    db.flush()  # the models have no relationships, so the parent row must go first
    db.add(Card(employee_id=DEMO_EMPLOYEE_ID, last4="2027"))
    db.add(
        Withdrawal(
            employee_id=DEMO_EMPLOYEE_ID,
            idempotency_key="demo-seed",
            amount=40_000 * 100,
            destination=Destination.mylink_card,
            status=WithdrawalStatus.completed,
            created_at=_at(11, 18, 5),
        )
    )
    db.add_all(
        ShiftRow(
            employee_id=DEMO_EMPLOYEE_ID,
            start=_at(day, 9),
            end=_at(day, 18),
            break_start=_at(day, 13),
            break_end=_at(day, 14),
            check_in=_check_in(day),
            check_out=_at(day, 18, 4) if day < 22 else None,
        )
        for day in range(1, 32)
        if _at(day, 9).weekday() < 5 and day != 16  # 16 December is a holiday
    )


if __name__ == "__main__":
    with Session(create_engine(settings.database_url)) as session, session.begin():
        seed(session)
