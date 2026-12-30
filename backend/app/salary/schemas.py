from datetime import datetime
from typing import Annotated
from uuid import UUID

from pydantic import AfterValidator, BaseModel, ConfigDict, Field

from app.salary.calculation import ALMATY
from app.salary.models import Destination, WithdrawalStatus

# Stored in UTC, sent with the +05:00 offset.
LocalTime = Annotated[datetime, AfterValidator(lambda value: value.astimezone(ALMATY))]
Tiyn = Annotated[int, Field(description="Tiyn, 1 KZT = 100 tiyn")]


class DayOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    start: LocalTime
    end: LocalTime
    break_start: LocalTime
    break_end: LocalTime
    check_in: LocalTime | None
    check_out: LocalTime | None


class WithdrawalIn(BaseModel):
    # Strict: "100" and 100.0 are rejected, so a float never becomes money.
    amount: Annotated[int, Field(strict=True, gt=0, description="Tiyn, 1 KZT = 100 tiyn")]
    destination: Destination


class WithdrawalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    amount: Tiyn
    destination: Destination
    status: WithdrawalStatus
    created_at: LocalTime


class CardOut(BaseModel):
    last4: str
    balance: Tiyn
    in_wallet: bool


class SalaryOut(BaseModel):
    server_time: LocalTime
    month: Annotated[str, Field(examples=["2026-12"])]
    salary: Tiyn
    advance_percent: int
    planned_seconds: int
    worked_seconds: int
    earned: Tiyn
    withdrawn: Annotated[int, Field(description="This month, in tiyn")]
    available: Tiyn
    streak: int
    days: list[DayOut]
    withdrawals: Annotated[list[WithdrawalOut], Field(description="This month, newest first")]
    card: CardOut | None
