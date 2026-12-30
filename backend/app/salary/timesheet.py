from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.salary.calculation import Shift
from app.salary.models import ShiftRow


async def get_shifts(
    db: AsyncSession, employee_id: UUID, start: datetime, end: datetime
) -> list[Shift]:
    """Shifts that start in [start, end), oldest first.

    The only place that reads shifts: a real timesheet service will replace its body.
    """
    rows = await db.scalars(
        select(ShiftRow)
        .where(ShiftRow.employee_id == employee_id, ShiftRow.start >= start, ShiftRow.start < end)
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
