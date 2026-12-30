"""Salary rules. Pure: no database, no HTTP, and the current time is always an argument.

Money is an integer in tiyn (1 KZT = 100 tiyn), before tax, and always rounds down.
"""

from collections.abc import Iterable, Sequence
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

# A fixed offset, so results do not depend on the time zone data installed on the machine.
ALMATY = timezone(timedelta(hours=5), "Asia/Almaty")


@dataclass(frozen=True)
class Shift:
    """One planned shift and its marks. The break is not paid."""

    start: datetime
    end: datetime
    break_start: datetime
    break_end: datetime
    check_in: datetime | None = None
    check_out: datetime | None = None


def month_bounds(now: datetime) -> tuple[datetime, datetime]:
    """Start of the current month in Almaty and start of the next one."""
    start = now.astimezone(ALMATY).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    return start, (start + timedelta(days=32)).replace(day=1)


def planned_seconds(shifts: Sequence[Shift]) -> int:
    return _seconds(_paid(shift, shift.start, shift.end) for shift in shifts)


def worked_seconds(shifts: Sequence[Shift], now: datetime) -> int:
    return _seconds(_worked(shift, now) for shift in shifts)


def earned(salary: int, worked: int, planned: int) -> int:
    return salary * worked // planned if planned else 0


def available(earned: int, advance_percent: int, withdrawn: int) -> int:
    return max(0, earned * advance_percent // 100 - withdrawn)


def streak(shifts: Sequence[Shift], now: datetime) -> int:
    """On-time shifts in a row, back from the latest started one. Shifts are oldest first."""
    count = 0
    for shift in reversed(shifts):
        if shift.start > now:
            continue
        if shift.check_in is None or shift.check_in > shift.start:
            break
        count += 1
    return count


def _worked(shift: Shift, now: datetime) -> timedelta:
    check_out = shift.check_out
    if check_out is None and shift.start.astimezone(ALMATY).date() == now.astimezone(ALMATY).date():
        check_out = now
    if shift.check_in is None or check_out is None:
        return timedelta()
    return _paid(shift, shift.check_in, check_out)


def _paid(shift: Shift, start: datetime, end: datetime) -> timedelta:
    return _overlap(start, end, shift.start, shift.end) - _overlap(
        start, end, shift.break_start, shift.break_end
    )


def _overlap(a1: datetime, a2: datetime, b1: datetime, b2: datetime) -> timedelta:
    return max(min(a2, b2) - max(a1, b1), timedelta())


def _seconds(durations: Iterable[timedelta]) -> int:
    return sum(durations, timedelta()) // timedelta(seconds=1)
