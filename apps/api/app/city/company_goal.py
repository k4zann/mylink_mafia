"""The one goal of the whole company. An admin starts it; everyone's work fills it."""

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.city import catalog, rules
from app.city.models import CompanyGoal
from app.city.reads import City
from app.city.schemas import ResultOut
from app.city.writes import action, conflict, finish_goal, invalid, lock_city, notify, publish
from app.core.models import LinkEntry, User

HREF = "/city?panel=goal"


@action
def start(db: Session, key: str) -> ResultOut:
    """Only one goal at a time, so the company never owes two rewards."""
    city = lock_city(db)
    reward = catalog.REWARDS.get(key)
    if reward is None:
        raise invalid("Такой цели нет")
    if city.goal and city.goal.given_at is None:
        raise conflict("Сначала завершите нынешнюю цель")
    goal = CompanyGoal(
        reward=key,
        target=rules.goal_target(city.people_in_teams, reward.workdays),
        started_on=city.today,
    )
    db.add(goal)
    db.flush()
    # Links earned between two goals are not lost.
    saved = db.scalars(
        update(LinkEntry)
        .where(LinkEntry.user_id.is_not(None), LinkEntry.goal_id.is_(None))
        .values(goal_id=goal.id)
        .returning(LinkEntry.amount)
    )
    city.goal, city.goal_links = goal, sum(saved)
    title = f"Новая цель компании: {reward.name.lower()}"
    notify(db, city.now, city.employees, "reward", title, HREF)
    publish(db, city, "goal", title, reward.text)
    finish_goal(db, city)
    return ResultOut(message="Новая цель началась", detail=reward.name)


@action
def give(db: Session, admin: User) -> ResultOut:
    """Records that the company kept its promise. No money moves in the app."""
    city = lock_city(db)
    goal = _latest(city)
    if goal.reached_at is None:
        raise conflict("Эта цель ещё не достигнута")
    if goal.given_at:
        raise conflict("Это уже отмечено")
    goal.given_at = city.now
    goal.given_by_id = admin.id
    name = catalog.REWARDS[goal.reward].name
    title = f"Компания выполнила обещание: {name.lower()}"
    notify(db, city.now, city.employees, "reward", title, HREF)
    publish(db, city, "goal", title, "Это заработали все вместе.")
    return ResultOut(message="Отмечено: обещание выполнено", detail=name)


def _latest(city: City) -> CompanyGoal:
    if city.goal is None:
        raise conflict("Цели компании пока нет")
    return city.goal


def given_goals(db: Session) -> list[CompanyGoal]:
    rows = select(CompanyGoal).where(CompanyGoal.given_at.is_not(None))
    return list(db.scalars(rows.order_by(CompanyGoal.id.desc()).limit(10)))
