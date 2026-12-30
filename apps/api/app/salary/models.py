from datetime import datetime
from enum import StrEnum

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    Enum,
    ForeignKey,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class Destination(StrEnum):
    mylink_card = "mylink_card"
    bank_card = "bank_card"


class WithdrawalStatus(StrEnum):
    completed = "completed"


def _enum(enum: type[StrEnum], name: str) -> Enum:
    return Enum(enum, name=name, native_enum=False, create_constraint=True, length=20)


class SalaryProfile(Base):
    """What a user earns. Users without one have no salary screen data."""

    __tablename__ = "salary_profiles"
    __table_args__ = (
        CheckConstraint("salary > 0", name="salary_positive"),
        CheckConstraint("advance_percent BETWEEN 0 AND 100", name="advance_percent_range"),
    )

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    salary: Mapped[int] = mapped_column(BigInteger)
    advance_percent: Mapped[int]


class ShiftRow(Base):
    __tablename__ = "salary_shifts"
    __table_args__ = (
        UniqueConstraint("user_id", "start"),
        CheckConstraint(
            '"start" <= break_start AND break_start <= break_end AND break_end <= "end"',
            name="break_inside_shift",
        ),
        CheckConstraint('"start" < "end"', name="start_before_end"),
        # The IS NOT NULL matters: a check that evaluates to NULL passes.
        CheckConstraint(
            "check_out IS NULL OR (check_in IS NOT NULL AND check_in <= check_out)",
            name="check_out_after_check_in",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("salary_profiles.user_id"))
    start: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    break_start: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    break_end: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    check_in: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    check_out: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Withdrawal(Base):
    __tablename__ = "salary_withdrawals"
    __table_args__ = (
        UniqueConstraint("user_id", "idempotency_key"),
        CheckConstraint("amount > 0", name="amount_positive"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("salary_profiles.user_id"))
    idempotency_key: Mapped[str] = mapped_column(String(255))
    amount: Mapped[int] = mapped_column(BigInteger)
    destination: Mapped[Destination] = mapped_column(_enum(Destination, "destination"))
    status: Mapped[WithdrawalStatus] = mapped_column(_enum(WithdrawalStatus, "status"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Card(Base):
    """A virtual card. Its balance is the sum of withdrawals to it, so it is not stored."""

    __tablename__ = "salary_cards"
    __table_args__ = (CheckConstraint("last4 ~ '^[0-9]{4}$'", name="last4_digits"),)

    user_id: Mapped[int] = mapped_column(ForeignKey("salary_profiles.user_id"), primary_key=True)
    last4: Mapped[str] = mapped_column(String(4))
    in_wallet: Mapped[bool] = mapped_column(default=False)
