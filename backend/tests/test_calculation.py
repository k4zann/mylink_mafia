from datetime import UTC, datetime, timedelta

import pytest

from app.salary import calculation as calc
from app.salary.calculation import ALMATY, Shift

HOUR = 3600


def at(day: int, hour: int, minute: int = 0) -> datetime:
    return datetime(2026, 12, day, hour, minute, tzinfo=ALMATY)


def shift(day: int, check_in: datetime | None = None, check_out: datetime | None = None) -> Shift:
    return Shift(at(day, 9), at(day, 18), at(day, 13), at(day, 14), check_in, check_out)


def test_planned_time_excludes_the_break():
    assert calc.planned_seconds([shift(1), shift(2)]) == 16 * HOUR


@pytest.mark.parametrize(
    ("check_in", "check_out", "worked"),
    [
        (at(1, 9), at(1, 18), 8 * HOUR),
        (at(1, 8), at(1, 18), 8 * HOUR),  # early arrival
        (at(1, 9), at(1, 20), 8 * HOUR),  # late leave
        (at(1, 9, 25), at(1, 18), 8 * HOUR - 25 * 60),
        (at(1, 9), at(1, 13, 30), 4 * HOUR),  # left during the break
        (at(1, 13, 15), at(1, 13, 45), 0),  # only the break
        (at(1, 19), at(1, 20), 0),  # after the shift
        (None, None, 0),
    ],
)
def test_worked_time(check_in, check_out, worked):
    assert calc.worked_seconds([shift(1, check_in, check_out)], at(2, 12)) == worked


@pytest.mark.parametrize(
    ("now", "worked"),
    [
        (at(1, 8, 59), 0),
        (at(1, 12), 3 * HOUR),
        (at(1, 13, 30), 4 * HOUR),
        (at(1, 23, 59), 8 * HOUR),
        (at(2, 0), 0),  # the day ends at midnight in Almaty, not in UTC
    ],
)
def test_missing_check_out_counts_up_to_now_only_today(now, worked):
    assert calc.worked_seconds([shift(1, at(1, 8, 57))], now.astimezone(UTC)) == worked


def test_empty_month():
    assert calc.planned_seconds([]) == 0
    assert calc.worked_seconds([], at(1, 12)) == 0
    assert calc.earned(45_000_000, 0, 0) == 0
    assert calc.streak([], at(1, 12)) == 0


def test_money_rounds_down_and_available_is_never_negative():
    assert calc.earned(100, 2, 3) == 66
    assert calc.available(99, 50, 0) == 49
    assert calc.available(100, 50, 51) == 0


def test_streak():
    on_time = [shift(d, at(d, 9), at(d, 18)) for d in (3, 4)]
    late = shift(2, at(2, 9, 1), at(2, 18))
    assert calc.streak([shift(1, at(1, 9)), late, *on_time, shift(5)], at(4, 12)) == 2
    assert calc.streak([*on_time, shift(5)], at(5, 9)) == 0  # started, no check-in yet
    assert calc.streak([*on_time, shift(5)], at(5, 9) - timedelta(seconds=1)) == 2


def test_month_changes_at_midnight_in_almaty():
    last_moment = datetime(2026, 12, 31, 18, 59, 59, tzinfo=UTC)
    december = (at(1, 0), datetime(2027, 1, 1, tzinfo=ALMATY))
    assert calc.month_bounds(last_moment) == december
    assert calc.month_bounds(last_moment + timedelta(seconds=1))[0] == december[1]
