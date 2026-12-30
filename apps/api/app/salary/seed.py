"""Demo salary data; `app.seed` loads it."""

from datetime import datetime

from sqlalchemy.orm import Session

from app.salary.calculation import ALMATY
from app.salary.models import (
    Card,
    Destination,
    SalaryProfile,
    ShiftRow,
    Withdrawal,
    WithdrawalStatus,
)


def _at(day: int, hour: int, minute: int = 0) -> datetime:
    return datetime(2026, 12, day, hour, minute, tzinfo=ALMATY)


def _check_in(day: int) -> datetime | None:
    if day > 22:
        return None
    return _at(day, 9, 25) if day == 8 else _at(day, 8, 57)


def seed_salary(db: Session, user_id: int) -> None:
    if db.get(SalaryProfile, user_id):
        return
    db.add(SalaryProfile(user_id=user_id, salary=450_000 * 100, advance_percent=50))
    db.flush()  # the models have no relationships, so the parent row must go first
    db.add(Card(user_id=user_id, last4="2027"))
    db.add(
        Withdrawal(
            user_id=user_id,
            idempotency_key="demo-seed",
            amount=40_000 * 100,
            destination=Destination.mylink_card,
            status=WithdrawalStatus.completed,
            created_at=_at(11, 18, 5),
        )
    )
    db.add_all(
        ShiftRow(
            user_id=user_id,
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
