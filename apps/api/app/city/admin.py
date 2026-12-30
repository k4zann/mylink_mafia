"""What only an admin does. The routes check the role, so no function here does."""

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.city import catalog, rules
from app.city.company_goal import given_goals
from app.city.models import News, Vote
from app.city.reads import MONTHS, City, goal_out, load_city
from app.city.schemas import AdminOut, EmployeeOfMonthIn, NewsIn, ResultOut, RewardOut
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


def get_admin(db: Session) -> AdminOut:
    city = load_city(db)
    people = city.people_in_teams
    return AdminOut(
        rewards=[
            RewardOut(
                key=reward.key,
                name=reward.name,
                text=reward.text,
                target=rules.goal_target(people, reward.workdays),
                workdays=reward.workdays,
                cost=people * reward.cost,
            )
            for reward in catalog.REWARDS.values()
        ],
        given_goals=[goal_out(goal, goal.target, people) for goal in given_goals(db)],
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
