from datetime import date, datetime, time
from enum import StrEnum

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    String,
    Time,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.models import User
from app.db import Base


class WorkStatus(StrEnum):
    working = "working"
    meeting = "meeting"
    on_break = "on_break"
    away = "away"
    remote = "remote"
    vacation = "vacation"
    off_work = "off_work"  # never says why, because colleagues see it


class StepStatus(StrEnum):
    waiting = "waiting"  # for the lead's confirmation
    done = "done"


def _enum(enum: type[StrEnum], name: str) -> Enum:
    return Enum(enum, name=name, native_enum=False, create_constraint=True, length=20)


class CityState(Base):
    """One row: the demo clock and what happens in the whole city."""

    __tablename__ = "city_state"
    __table_args__ = (CheckConstraint("id = 1", name="one_row"),)

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    clock_start: Mapped[datetime] = mapped_column(DateTime(timezone=True))  # demo time
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))  # real time
    celebration: Mapped[bool] = mapped_column(default=False)


class CityTeam(Base):
    __tablename__ = "city_teams"

    team_id: Mapped[int] = mapped_column(ForeignKey("teams.id"), primary_key=True)
    level: Mapped[int]
    project_title: Mapped[str] = mapped_column(String(100))
    project_done: Mapped[int]
    project_total: Mapped[int]
    learned: Mapped[int]  # growth steps finished this week
    last_score: Mapped[int]


class CityEmployee(Base):
    """An employee who lives in the city. Users without this row can only look."""

    __tablename__ = "city_employees"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    status: Mapped[WorkStatus] = mapped_column(_enum(WorkStatus, "status"))
    shares_status: Mapped[bool] = mapped_column(default=True)
    # Null for people who made their own character: they come when they like and are never late.
    shift_start: Mapped[time | None] = mapped_column(Time)
    experience: Mapped[int]  # 100 a level
    appearance: Mapped[dict[str, str]] = mapped_column(JSONB)
    outfit: Mapped[str] = mapped_column(String(30))
    accessory: Mapped[str] = mapped_column(String(30))
    color: Mapped[str] = mapped_column(String(30))

    user: Mapped[User] = relationship(lazy="joined", innerjoin=True)


class Attendance(Base):
    """One person's workday. Nobody is expected on leave or when working remotely."""

    __tablename__ = "city_attendance"

    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), primary_key=True)
    day: Mapped[date] = mapped_column(Date, primary_key=True)
    expected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    check_in: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    check_out: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class CityTask(Base):
    __tablename__ = "city_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    kind: Mapped[str] = mapped_column(String(50))
    detail: Mapped[str] = mapped_column(String(200))
    action: Mapped[str] = mapped_column(String(50))  # the button's text
    due: Mapped[date] = mapped_column(Date)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    completed_by_id: Mapped[int | None] = mapped_column(ForeignKey("city_employees.user_id"))
    # Set when the task asks a lead to confirm someone's growth step.
    step_user_id: Mapped[int | None] = mapped_column(ForeignKey("city_employees.user_id"))
    step_key: Mapped[str | None] = mapped_column(String(80))


class LinkEntry(Base):
    """A balance is the sum of its entries. The key makes each reward possible only once."""

    __tablename__ = "city_links"
    __table_args__ = (
        CheckConstraint("num_nonnulls(team_id, user_id) = 1", name="one_owner"),
        CheckConstraint("amount <> 0", name="amount_not_zero"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    team_id: Mapped[int | None] = mapped_column(ForeignKey("city_teams.team_id"), index=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("city_employees.user_id"), index=True)
    amount: Mapped[int]
    key: Mapped[str] = mapped_column(String(150), unique=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class Vote(Base):
    __tablename__ = "city_votes"

    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), primary_key=True)
    item: Mapped[str] = mapped_column(String(30))


class TeamItem(Base):
    __tablename__ = "city_team_items"

    team_id: Mapped[int] = mapped_column(ForeignKey("city_teams.team_id"), primary_key=True)
    item: Mapped[str] = mapped_column(String(30), primary_key=True)


class QuestAnswer(Base):
    __tablename__ = "city_quest_answers"

    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), primary_key=True)
    day: Mapped[date] = mapped_column(Date, primary_key=True)
    quest: Mapped[str] = mapped_column(String(30), primary_key=True)  # coffee, question or role
    answer: Mapped[int]


class Award(Base):
    """Progress of one award. Without a team and a user it belongs to the company."""

    __tablename__ = "city_awards"
    __table_args__ = (
        UniqueConstraint("key", "team_id", "user_id", postgresql_nulls_not_distinct=True),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(50))
    team_id: Mapped[int | None] = mapped_column(ForeignKey("city_teams.team_id"))
    user_id: Mapped[int | None] = mapped_column(ForeignKey("city_employees.user_id"), index=True)
    progress: Mapped[int]
    collected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Skill(Base):
    __tablename__ = "city_skills"

    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), primary_key=True)
    key: Mapped[str] = mapped_column(String(50), primary_key=True)
    experience: Mapped[int]  # 100 a level


class GrowthStep(Base):
    """A step the user started. Untouched steps have no row."""

    __tablename__ = "city_growth_steps"

    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), primary_key=True)
    key: Mapped[str] = mapped_column(String(80), primary_key=True)
    status: Mapped[StepStatus] = mapped_column(_enum(StepStatus, "status"))


class OwnedClothing(Base):
    __tablename__ = "city_owned_clothes"

    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), primary_key=True)
    item: Mapped[str] = mapped_column(String(30), primary_key=True)


class Notification(Base):
    __tablename__ = "city_notifications"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("city_employees.user_id"), index=True)
    kind: Mapped[str] = mapped_column(String(30))
    text: Mapped[str] = mapped_column(String(300))
    href: Mapped[str | None] = mapped_column(String(200))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
