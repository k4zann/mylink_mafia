from collections.abc import Callable
from datetime import datetime

from fastapi import HTTPException, status
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.salary import calculation
from app.salary.calculation import ALMATY
from app.salary.models import Card, Destination, SalaryProfile, Withdrawal, WithdrawalStatus
from app.salary.schemas import CardOut, DayOut, SalaryOut, WithdrawalIn, WithdrawalOut
from app.salary.timesheet import get_shifts


def get_current(db: Session, profile: SalaryProfile, now: datetime) -> SalaryOut:
    month_start, month_end = calculation.month_bounds(now)
    shifts = get_shifts(db, profile.user_id, month_start, month_end)
    # shortcut: loads the whole history, sum in SQL once an employee has thousands of rows
    history = (
        db.scalars(
            select(Withdrawal)
            .where(Withdrawal.user_id == profile.user_id)
            .order_by(Withdrawal.created_at.desc(), Withdrawal.id.desc())
        )
    ).all()
    this_month = [w for w in history if month_start <= w.created_at < month_end]
    card = db.get(Card, profile.user_id)

    planned = calculation.planned_seconds(shifts)
    worked = calculation.worked_seconds(shifts, now)
    earned = calculation.earned(profile.salary, worked, planned)
    withdrawn = sum(w.amount for w in this_month)
    return SalaryOut(
        server_time=now,
        month=now.astimezone(ALMATY).strftime("%Y-%m"),
        salary=profile.salary,
        advance_percent=profile.advance_percent,
        planned_seconds=planned,
        worked_seconds=worked,
        earned=earned,
        withdrawn=withdrawn,
        available=calculation.available(earned, profile.advance_percent, withdrawn),
        streak=calculation.streak(shifts, now),
        days=[DayOut.model_validate(shift) for shift in shifts],
        withdrawals=[WithdrawalOut.model_validate(w) for w in this_month],
        card=CardOut(
            last4=card.last4,
            balance=sum(w.amount for w in history if w.destination == Destination.mylink_card),
            in_wallet=card.in_wallet,
        )
        if card
        else None,
    )


def withdraw(
    db: Session,
    profile: SalaryProfile,
    key: str,
    data: WithdrawalIn,
    clock: Callable[[], datetime],
) -> Withdrawal:
    # Held until commit: this user's other withdrawals wait here, so they cannot overdraw.
    db.refresh(profile, with_for_update=True)

    first = db.scalar(
        select(Withdrawal).where(
            Withdrawal.user_id == profile.user_id, Withdrawal.idempotency_key == key
        )
    )
    if first:
        if (first.amount, first.destination) != (data.amount, data.destination):
            raise HTTPException(
                status.HTTP_409_CONFLICT, "Этот ключ уже использован с другими данными"
            )
        return first

    now = clock()
    current = get_current(db, profile, now)
    if data.destination == Destination.mylink_card and current.card is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "У сотрудника нет карты MyLink")
    if data.amount > current.available:
        raise HTTPException(status.HTTP_409_CONFLICT, "Сумма больше доступной")

    withdrawal = Withdrawal(
        user_id=profile.user_id,
        idempotency_key=key,
        amount=data.amount,
        destination=data.destination,
        status=WithdrawalStatus.completed,
        created_at=now,
    )
    db.add(withdrawal)
    db.commit()
    return withdrawal


def add_card_to_wallet(db: Session, profile: SalaryProfile, now: datetime) -> CardOut:
    card = (get_current(db, profile, now)).card
    if card is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "У сотрудника нет карты MyLink")
    db.execute(update(Card).where(Card.user_id == profile.user_id).values(in_wallet=True))
    db.commit()
    return card.model_copy(update={"in_wallet": True})
