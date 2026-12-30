from datetime import date, time, timedelta

import pytest

from app.city import rules
from app.city.rules import Arrival, TeamStatus

WEDNESDAY = date(2026, 12, 30)
NINE = rules.at(WEDNESDAY, time(9))
MINUTE = timedelta(minutes=1)


@pytest.mark.parametrize(
    ("late", "overdue", "expected"),
    [
        (0, 0, TeamStatus.green),
        (1, 0, TeamStatus.yellow),
        (0, 1, TeamStatus.yellow),
        (1, 2, TeamStatus.yellow),
        (2, 0, TeamStatus.red),
        (0, 3, TeamStatus.red),
    ],
)
def test_team_status(late, overdue, expected):
    assert rules.team_status(late, overdue) == expected


@pytest.mark.parametrize(
    ("check_in", "now", "late"),
    [
        (NINE, NINE + MINUTE, False),  # exactly on time
        (NINE + MINUTE, NINE + MINUTE, True),
        (None, NINE, False),  # still has time
        (None, NINE + MINUTE, True),
    ],
)
def test_is_late(check_in, now, late):
    assert rules.is_late(Arrival(NINE, check_in), now) is late


def test_a_day_is_on_time_only_when_everyone_expected_arrived_on_time():
    came, late, missing = (
        Arrival(NINE, NINE - MINUTE),
        Arrival(NINE, NINE + MINUTE),
        Arrival(NINE, None),
    )
    now = NINE - MINUTE
    assert rules.is_day_on_time([came, came], now)
    assert rules.is_day_on_time([], now)  # nobody was expected
    assert not rules.is_day_on_time([came, late], now)
    assert not rules.is_day_on_time([came, missing], now)


def test_score_of_myteam_before_and_after():
    assert rules.score(4, 1, 7, 9, 11) == rules.Score(on_time=24, tasks=24, goal=19, learning=11)
    assert rules.score(4, 1, 7, 9, 11).total == 78
    assert rules.score(5, 0, 7, 9, 11).total == 90


def test_score_stays_within_its_limits():
    assert rules.score(5, 0, 9, 9, 40).total == 100
    assert rules.score(0, 9, 0, 9, 0).total == 0


def test_workdays_skip_the_weekend():
    monday, friday = date(2027, 1, 4), date(2027, 1, 1)
    assert rules.next_workday(friday) == monday
    assert rules.next_workday(WEDNESDAY) == date(2026, 12, 31)
    assert rules.last_workdays(monday) == [
        date(2026, 12, 29),
        WEDNESDAY,
        date(2026, 12, 31),
        friday,
        monday,
    ]
    assert rules.new_days(friday) == [friday]
    assert rules.new_days(monday) == [monday, date(2027, 1, 3), date(2027, 1, 2)]


def test_a_week_across_new_year_has_one_key():
    assert {rules.week_key(day) for day in (date(2026, 12, 28), WEDNESDAY, date(2027, 1, 3))} == {
        "2026-W53"
    }
    assert rules.week_key(date(2027, 1, 4)) == "2027-W01"


def test_equal_scores_share_a_place():
    assert rules.places({1: 90, 2: 80, 3: 90, 4: 70}) == {1: 1, 2: 3, 3: 1, 4: 4}


def test_personal_experience_is_half_rounded_up():
    assert [rules.personal_experience(n) for n in (15, 20, 25)] == [8, 10, 13]
