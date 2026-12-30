from enum import StrEnum

from sqlalchemy import Enum, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column

from app.db import Base


class TaskType(StrEnum):
    learning = "learning"
    practice = "practice"


class Size(StrEnum):
    small = "small"
    medium = "medium"
    large = "large"


class TaskStatus(StrEnum):
    open = "open"
    submitted = "submitted"
    approved = "approved"


def _enum(enum: type[StrEnum], name: str) -> Enum:
    return Enum(enum, name=name, native_enum=False, create_constraint=True, length=20)


class Grade(Base):
    """One step of a position's ladder. Rank 0 is the lowest."""

    __tablename__ = "grading_grades"
    __table_args__ = (UniqueConstraint("position_id", "rank"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    position_id: Mapped[int] = mapped_column(ForeignKey("positions.id"))
    rank: Mapped[int]
    name: Mapped[str] = mapped_column(String(100))


class GradeTask(Base):
    """A task copied into the plan of everyone who starts heading to the grade."""

    __tablename__ = "grading_grade_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    grade_id: Mapped[int] = mapped_column(ForeignKey("grading_grades.id"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(String(2000))
    type: Mapped[TaskType] = mapped_column(_enum(TaskType, "type"))
    size: Mapped[Size] = mapped_column(_enum(Size, "size"))


class UserGrade(Base):
    __tablename__ = "grading_user_grades"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), primary_key=True)
    grade_id: Mapped[int] = mapped_column(ForeignKey("grading_grades.id"))


class Task(Base):
    """One person's task. With `grade_id` it is required for that grade; without, an extra."""

    __tablename__ = "grading_tasks"

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True)
    grade_id: Mapped[int | None] = mapped_column(ForeignKey("grading_grades.id"))
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str] = mapped_column(String(2000))
    type: Mapped[TaskType] = mapped_column(_enum(TaskType, "type"))
    size: Mapped[Size] = mapped_column(_enum(Size, "size"))
    status: Mapped[TaskStatus] = mapped_column(_enum(TaskStatus, "status"), default=TaskStatus.open)
    comment: Mapped[str] = mapped_column(String(2000), default="")  # the employee's, on submit
    review_comment: Mapped[str] = mapped_column(String(2000), default="")
