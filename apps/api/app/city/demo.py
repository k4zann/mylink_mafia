"""The presenter's controls. Each one holds the whole city, so nobody acts halfway through."""

from datetime import timedelta

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.city import rules
from app.city.clock import start_day
from app.city.models import Attendance, CityTask, GrowthStep, StepStatus, WorkStatus
from app.city.reads import ON_LEAVE, City
from app.city.schemas import DemoAction, ResultOut
from app.city.seed import ALIYA, OVERDUE_TITLES, PASSWORDS, reset_city
from app.city.writes import (
    action,
    advance_award,
    conflict,
    invalid,
    lock_city,
    not_found,
    notify,
    sentence,
)
from app.config import settings
from app.core.links import pay

WEEK_LINKS = 50
LATE_BY = timedelta(minutes=14)


@action
def run(db: Session, name: DemoAction, team_id: int | None) -> ResultOut:
    if not settings.city_demo:
        raise not_found("Демо-режим выключен")
    city = lock_city(db)
    if name == DemoAction.reset:
        reset_city(db)
        return ResultOut(message="Город начат сначала")
    if name == DemoAction.celebrate:
        return _celebrate(db, city)
    if name == DemoAction.end_celebration:
        city.state.celebration = False
        return ResultOut(message="Праздник закончен")
    if name == DemoAction.next_day:
        return _next_day(db, city)
    if team_id is None:
        raise invalid("Выберите команду")
    if team_id not in city.teams:
        raise not_found("Такой команды нет")
    return _add_late(city, team_id) if name == DemoAction.late else _add_overdue(db, city, team_id)


def _celebrate(db: Session, city: City) -> ResultOut:
    if city.state.celebration:
        return ResultOut(message="Праздник уже идёт")
    city.state.celebration = True
    award = advance_award(city, "team_spirit")
    text = "Праздник на площади! Приходите"
    notify(db, city.now, city.employees, "celebration", text, "/city")
    return ResultOut(message="Праздник начался", detail=award)


def _next_day(db: Session, city: City) -> ResultOut:
    day = rules.next_workday(city.today)
    detail = None
    if rules.week_key(day) != rules.week_key(city.today):
        detail = _finish_week(db, city)

    for team_id in city.teams:
        for number, person in enumerate(city.members(team_id)):
            expected = None
            if person.status not in ON_LEAVE | {WorkStatus.remote}:
                expected = rules.at(day, person.shift_start)
            check_in = expected - timedelta(minutes=12 + 3 * number) if expected else None
            if expected and person.user.email == ALIYA:  # the presenter checks in by hand
                check_in = None
                person.status = WorkStatus.away
            elif check_in and (today := city.attendance[person.user_id].get(city.today)):
                if today.check_out:  # went home yesterday, is back today
                    person.status = WorkStatus.working
            db.add(
                Attendance(user_id=person.user_id, day=day, expected_at=expected, check_in=check_in)
            )
    # New steps every day, or a skill could run out of them before its next level.
    db.execute(delete(GrowthStep).where(GrowthStep.status == StepStatus.done))
    start_day(city.state, rules.at(day, rules.DAY_START))
    city.state.celebration = False
    return ResultOut(message=f"Начался новый день, {day:%d.%m.%Y}", detail=detail)


def _finish_week(db: Session, city: City) -> str | None:
    """Rewards the best teams, then remembers the scores and starts counting again."""
    week = rules.week_key(city.today)
    totals = {team_id: city.score(team_id).total for team_id in city.teams}
    growth = {team_id: totals[team_id] - city.city_teams[team_id].last_score for team_id in totals}
    names = []
    for key, title, values in (
        ("place", "Первое место недели", totals),
        ("growth", "Лучший рост недели", growth),
    ):
        winners = [team_id for team_id, value in values.items() if value == max(values.values())]
        for team_id in winners:
            pay(db, city.now, f"week:{key}:{team_id}:{week}", WEEK_LINKS, team_id=team_id)
            members = [e.user_id for e in city.members(team_id)]
            text = f"{title}: +{WEEK_LINKS} линков команде"
            notify(db, city.now, members, "links", text, "/city?view=ranking")
        names.append(f"{title}: {', '.join(city.teams[team_id].name for team_id in winners)}")
    for team_id, team in city.city_teams.items():
        team.last_score = totals[team_id]
        team.learned = 0
    return sentence(*names)


def _add_late(city: City, team_id: int) -> ResultOut:
    """Never says who: the city shows only how many are late."""
    on_time = [
        row
        for person in sorted(
            city.members(team_id), key=lambda e: (e.user.email in PASSWORDS, e.user_id)
        )
        if (row := city.attendance[person.user_id].get(city.today))
        and row.expected_at
        and row.check_in
        and row.check_in <= row.expected_at
    ]
    if not on_time:
        raise conflict("В этой команде больше некому опоздать")
    row = on_time[0]
    if row.expected_at:
        row.check_in = row.expected_at + LATE_BY
    return ResultOut(message="Опоздание добавлено", detail=city.teams[team_id].name)


def _add_overdue(db: Session, city: City, team_id: int) -> ResultOut:
    members = city.members(team_id)
    others = [e for e in members if e.user.email not in PASSWORDS] or members
    number = city.overdue_tasks(team_id)
    team = city.teams[team_id]
    db.add(
        CityTask(
            user_id=others[number % len(others)].user_id,
            title=OVERDUE_TITLES[number % len(OVERDUE_TITLES)],
            kind="Задача",
            detail=f"Команда: {team.name}",
            action="Готово",
            due=city.today - timedelta(days=1),
        )
    )
    return ResultOut(message="Просроченная задача добавлена", detail=team.name)
