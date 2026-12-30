"""The rules of MyCity as plain functions; `docs/specs/my-city.md` section 6 explains them."""

from collections.abc import Iterable
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from enum import StrEnum
from zoneinfo import ZoneInfo

ALMATY = ZoneInfo("Asia/Almaty")
DAY_START = time(8, 50)
DAY_END = time(18)
LEVEL_EXPERIENCE = 100


class TeamStatus(StrEnum):
    green = "green"
    yellow = "yellow"
    red = "red"


@dataclass(frozen=True)
class Arrival:
    """One expected arrival. `check_in` is None until the person checks in."""

    expected_at: datetime
    check_in: datetime | None


@dataclass(frozen=True)
class Score:
    on_time: int
    tasks: int
    goal: int
    learning: int

    @property
    def total(self) -> int:
        return self.on_time + self.tasks + self.goal + self.learning


def is_late(arrival: Arrival, now: datetime) -> bool:
    return (arrival.check_in or now) > arrival.expected_at


def team_status(late: int, overdue: int) -> TeamStatus:
    if late >= 2 or overdue >= 3:
        return TeamStatus.red
    if late or overdue:
        return TeamStatus.yellow
    return TeamStatus.green


def is_day_on_time(arrivals: Iterable[Arrival], now: datetime) -> bool:
    """A day counts once everyone expected has arrived, and nobody was late."""
    return all(a.check_in is not None and not is_late(a, now) for a in arrivals)


def score(on_time_days: int, overdue: int, done: int, total: int, learned: int) -> Score:
    return Score(
        on_time=6 * on_time_days,
        tasks=max(0, 30 - 6 * overdue),
        goal=25 * done // total,
        learning=min(15, learned),
    )


def is_workday(day: date) -> bool:
    return day.weekday() < 5


def last_workdays(today: date, count: int = 5) -> list[date]:
    """The latest workdays up to and including today, oldest first."""
    days: list[date] = []
    while len(days) < count:
        if is_workday(today):
            days.append(today)
        today -= timedelta(days=1)
    return days[::-1]


def next_workday(day: date) -> date:
    day += timedelta(days=1)
    while not is_workday(day):
        day += timedelta(days=1)
    return day


def new_days(today: date) -> list[date]:
    """Today and the days off just before it, so Monday also has the weekend's birthdays."""
    days = [today]
    while not is_workday(today - timedelta(days=1)):
        today -= timedelta(days=1)
        days.append(today)
    return days


def is_anniversary(of: date | None, days: list[date]) -> bool:
    return of is not None and any((of.month, of.day) == (d.month, d.day) for d in days)


def week_key(day: date) -> str:
    year, week, _ = day.isocalendar()
    return f"{year}-W{week:02}"


def personal_experience(earned: int) -> int:
    """A person's level grows by half of a skill's experience, rounded up."""
    return (earned + 1) // 2


def places(totals: dict[int, int]) -> dict[int, int]:
    """Teams with equal totals share a place."""
    return {
        team: 1 + sum(other > total for other in totals.values()) for team, total in totals.items()
    }


def at(day: date, moment: time) -> datetime:
    return datetime.combine(day, moment, tzinfo=ALMATY)


# About what a person brings on a workday: on time 9 days of 10, and 2 tasks every 3 days.
USUAL_LINKS_A_DAY = 6


def goal_target(people: int, workdays: int) -> int:
    """Links for a company goal. It grows with the company, so a big one is not faster."""
    return max(100, round(people * USUAL_LINKS_A_DAY * workdays / 100) * 100)


def goal_workdays_left(missing: int, people: int) -> int:
    """At the usual pace, at least one."""
    return max(1, -(-missing // (max(1, people) * USUAL_LINKS_A_DAY)))
