from datetime import datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.salary.calculation import Shift
from app.salary.models import ShiftRow


def get_shifts(db: Session, user_id: int, start: datetime, end: datetime) -> list[Shift]:
    """Shifts that start in [start, end), oldest first.

    The only place that reads shifts: a real timesheet service will replace its body.
    """
    rows = db.scalars(
        select(ShiftRow)
        .where(ShiftRow.user_id == user_id, ShiftRow.start >= start, ShiftRow.start < end)
        .order_by(ShiftRow.start)
    )
    return [
        Shift(
            start=row.start,
            end=row.end,
            break_start=row.break_start,
            break_end=row.break_end,
            check_in=row.check_in,
            check_out=row.check_out,
        )
        for row in rows
    ]
