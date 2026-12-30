from collections.abc import Callable
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.errors import ProblemError
from app.salary import calculation
from app.salary.calculation import ALMATY
from app.salary.models import Card, Destination, Employee, Withdrawal, WithdrawalStatus
from app.salary.schemas import CardOut, DayOut, SalaryOut, WithdrawalIn, WithdrawalOut
from app.salary.timesheet import get_shifts


async def get_current(db: AsyncSession, employee: Employee, now: datetime) -> SalaryOut:
    month_start, month_end = calculation.month_bounds(now)
    shifts = await get_shifts(db, employee.id, month_start, month_end)
    # shortcut: loads the whole history, sum in SQL once an employee has thousands of rows
    history = (
        await db.scalars(
            select(Withdrawal)
            .where(Withdrawal.employee_id == employee.id)
            .order_by(Withdrawal.created_at.desc(), Withdrawal.id.desc())
        )
    ).all()
    this_month = [w for w in history if month_start <= w.created_at < month_end]
    card = await db.get(Card, employee.id)

    planned = calculation.planned_seconds(shifts)
    worked = calculation.worked_seconds(shifts, now)
    earned = calculation.earned(employee.salary, worked, planned)
    withdrawn = sum(w.amount for w in this_month)
    return SalaryOut(
        server_time=now,
        month=now.astimezone(ALMATY).strftime("%Y-%m"),
        salary=employee.salary,
        advance_percent=employee.advance_percent,
        planned_seconds=planned,
        worked_seconds=worked,
        earned=earned,
        withdrawn=withdrawn,
        available=calculation.available(earned, employee.advance_percent, withdrawn),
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


async def withdraw(
    db: AsyncSession,
    employee: Employee,
    key: str,
    body: WithdrawalIn,
    clock: Callable[[], datetime],
) -> Withdrawal:
    # Held until commit: this employee's other withdrawals wait here, so they cannot overdraw.
    await db.refresh(employee, with_for_update=True)

    first = await db.scalar(
        select(Withdrawal).where(
            Withdrawal.employee_id == employee.id, Withdrawal.idempotency_key == key
        )
    )
    if first:
        if (first.amount, first.destination) != (body.amount, body.destination):
            raise ProblemError(
                409, "idempotency_key_reused", "Этот ключ уже использован с другими данными"
            )
        return first

    now = clock()
    current = await get_current(db, employee, now)
    if body.destination == Destination.mylink_card and current.card is None:
        raise ProblemError(404, "card_not_found", "У сотрудника нет карты MyLink")
    if body.amount > current.available:
        raise ProblemError(
            409,
            "insufficient_available",
            "Сумма больше доступной",
            available=current.available,
        )

    withdrawal = Withdrawal(
        employee_id=employee.id,
        idempotency_key=key,
        amount=body.amount,
        destination=body.destination,
        status=WithdrawalStatus.completed,
        created_at=now,
    )
    db.add(withdrawal)
    await db.commit()
    return withdrawal


async def add_card_to_wallet(db: AsyncSession, employee: Employee, now: datetime) -> CardOut:
    card = (await get_current(db, employee, now)).card
    if card is None:
        raise ProblemError(404, "card_not_found", "У сотрудника нет карты MyLink")
    await db.execute(update(Card).where(Card.employee_id == employee.id).values(in_wallet=True))
    await db.commit()
    return card.model_copy(update={"in_wallet": True})
