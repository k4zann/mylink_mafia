"""What only an admin does. The routes check the role, so no function here does."""

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.city import catalog
from app.city.models import News, RewardRequest, Vote
from app.city.reads import MONTHS, City, load_city, request_out
from app.city.schemas import AdminOut, AdminRequestOut, EmployeeOfMonthIn, NewsIn, ResultOut
from app.city.writes import (
    action,
    conflict,
    grant_award,
    invalid,
    lock_city,
    not_found,
    notify,
    publish,
)
from app.core.models import User


def get_admin(db: Session) -> AdminOut:
    city = load_city(db)
    rows = db.scalars(
        select(RewardRequest)
        .order_by(RewardRequest.given_at.is_not(None), RewardRequest.id.desc())
        .limit(50)
    )
    return AdminOut(
        requests=[
            AdminRequestOut(**request_out(row).model_dump(), person_id=row.user_id) for row in rows
        ],
        can_name_employee=city.state.month_key != _month(city),
    )


@action
def set_team(db: Session, person_id: int, team_id: int) -> ResultOut:
    city = lock_city(db)
    person, team = city.employees.get(person_id), city.teams.get(team_id)
    if person is None:
        raise not_found("Такого человека в городе нет")
    if team is None:
        raise invalid("Такой команды нет")
    user = person.user
    if user.team_id == team.id:
        raise conflict("Этот человек уже в этой команде")
    if any(t.lead_id == user.id for t in city.teams.values()):
        raise conflict("Руководителя нельзя перевести в другую команду")
    teammates = [e.user_id for e in city.members(team.id)]
    user.team_id = team.id
    db.execute(delete(Vote).where(Vote.user_id == user.id))  # it was for the old team's shop
    href = f"/city?person={user.id}"
    notify(db, city.now, [user.id], "team", f"Теперь вы в команде {team.name}. Осмотритесь!", href)
    notify(db, city.now, teammates, "team", f"Новый человек в команде: {user.name}", href)
    db.execute(  # someone moved twice in a day gets one line
        delete(News).where(News.kind == "newcomer", News.user_id == user.id, News.day == city.today)
    )
    title = f"{user.name} теперь в команде {team.name}"
    text = f"{user.position.name}. Поздоровайтесь при встрече!"
    publish(db, city, "newcomer", title, text, team_id=team.id, user_id=user.id)
    return ResultOut(message=f"{user.name} теперь в команде {team.name}")


@action
def give_reward(db: Session, admin: User, request_id: int) -> ResultOut:
    """Records that the company gave the real thing. No money moves in the app."""
    city = lock_city(db)
    request = db.get(RewardRequest, request_id)
    if request is None:
        raise not_found("Такого запроса нет")
    if request.given_at:
        raise conflict("Это уже выдано")
    if request.user_id == admin.id:
        raise conflict("Свою цель должен выдать другой администратор")
    request.given_at = city.now
    request.given_by_id = admin.id
    name = catalog.REWARDS[request.reward].name
    text = f"Компания передала вам: {name}. Вы это заработали!"
    notify(db, city.now, [request.user_id], "reward", text, "/home")
    return ResultOut(message="Отмечено как выданное", detail=name)


@action
def name_employee_of_month(db: Session, data: EmployeeOfMonthIn) -> ResultOut:
    city = lock_city(db)
    person = city.employees.get(data.person_id)
    if person is None:
        raise not_found("Такого человека в городе нет")
    if city.state.month_key == _month(city):
        raise conflict("В этом месяце сотрудник месяца уже выбран")
    city.state.month_key = _month(city)
    city.state.month_person_id = person.user_id
    city.state.month_reason = data.reason
    grant_award(db, city.now, "employee_of_month", person.user_id)
    month, name = MONTHS[city.today.month - 1], person.user.name
    text = f"Вы сотрудник месяца! {data.reason}. Золотой пиджак ждёт вас в гардеробе"
    notify(db, city.now, [person.user_id], "award", text, "/city/growth?tab=wardrobe")
    title = f"Сотрудник месяца, {month}: {name}"
    publish(db, city, "employee_of_month", title, data.reason, user_id=person.user_id)
    return ResultOut(message=f"Сотрудник месяца: {name}")


@action
def add_news(db: Session, data: NewsIn) -> ResultOut:
    publish(db, lock_city(db), "company", data.title, data.text)
    return ResultOut(message="Новость опубликована")


def _month(city: City) -> str:
    return f"{city.today:%Y-%m}"
