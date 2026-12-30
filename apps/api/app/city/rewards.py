"""Goals with a real-life meaning. The company gives the thing itself outside the app."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.city import catalog
from app.city.models import CityEmployee, RewardRequest
from app.city.reads import person_links
from app.city.schemas import ResultOut
from app.city.writes import action, conflict, invalid, lock_city, not_found, pay


@action
def choose_goal(db: Session, employee: CityEmployee, key: str) -> ResultOut:
    lock_city(db)
    if key not in catalog.REWARDS:
        raise invalid("Такой цели нет")
    employee.goal = key
    return ResultOut(message=f"Ваша цель: {catalog.REWARDS[key].name}")


@action
def claim(db: Session, employee: CityEmployee, key: str) -> ResultOut:
    """Spends the links and asks the company for the real thing."""
    city = lock_city(db)
    reward = catalog.REWARDS.get(key)
    if reward is None:
        raise not_found("Такой цели нет")
    waiting = select(RewardRequest.id).where(
        RewardRequest.user_id == employee.user_id, RewardRequest.given_at.is_(None)
    )
    if db.scalar(waiting):
        raise conflict("Компания ещё не передала вам прошлую цель")
    missing = reward.price - person_links(db, employee.user_id)
    if missing > 0:
        raise conflict(f"Вам не хватает линков: {missing}")
    request = RewardRequest(
        user_id=employee.user_id, reward=key, price=reward.price, requested_at=city.now
    )
    db.add(request)
    db.flush()
    links = pay(db, city.now, f"reward:{request.id}", -reward.price, user_id=employee.user_id)
    if employee.goal == key:
        employee.goal = None
    return ResultOut(
        message=f"Цель достигнута: {reward.name}",
        detail="Компания передаст это лично. Мы сообщим, когда всё будет готово",
        links=links,
    )
