"""Characters that people make for themselves. The invented colleagues come from the seed."""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.city import catalog
from app.city.models import Award, CityEmployee, WorkStatus
from app.city.schemas import AppearanceIn, CharacterIn, ResultOut
from app.city.writes import action, advance_award, conflict, invalid, lock_city, notify, pay
from app.core.models import User

WELCOME_LINKS = 25


@action
def create(db: Session, user: User, data: CharacterIn) -> ResultOut:
    city = lock_city(db)
    if user.id in city.employees:
        raise conflict("Персонаж у вас уже есть")
    team = city.teams.get(data.team_id)
    if team is None:
        raise invalid("Такой команды нет")
    teammates = [e.user_id for e in city.members(team.id)]
    user.team_id = team.id
    _add(db, user, data.appearance.model_dump(), data.color)
    pay(db, city.now, f"opening:user:{user.id}", WELCOME_LINKS, user_id=user.id)
    advance_award(city, "fifty_people")
    href = f"/city?person={user.id}"
    notify(db, city.now, teammates, "city", f"Новый человек в команде: {user.name}", href)
    notify(db, city.now, [user.id], "city", f"Вы в команде {team.name}. Осмотритесь!", href)
    return ResultOut(
        message="Добро пожаловать в MyCity",
        detail=f"+{WELCOME_LINKS} линков на первую одежду",
        links=WELCOME_LINKS,
    )


@action
def change_appearance(db: Session, employee: CityEmployee, data: AppearanceIn) -> ResultOut:
    lock_city(db)
    employee.appearance = data.model_dump()
    return ResultOut(message="Внешность сохранена")


def own_characters(db: Session) -> list[tuple[User, dict[str, str], str]]:
    """What a demo reset keeps. Only the invented colleagues have fixed hours."""
    rows = db.scalars(select(CityEmployee).where(CityEmployee.shift_start.is_(None)))
    return [(row.user, dict(row.appearance), row.color) for row in rows]


def restore(db: Session, characters: list[tuple[User, dict[str, str], str]]) -> None:
    """Puts people back after a reset with their looks, but as beginners."""
    city = lock_city(db)
    for user, appearance, color in characters:
        _add(db, user, appearance, color)
        pay(db, city.now, f"opening:user:{user.id}", WELCOME_LINKS, user_id=user.id)
        advance_award(city, "fifty_people")


def _add(db: Session, user: User, appearance: dict[str, str], color: str) -> None:
    db.add(
        CityEmployee(
            user_id=user.id,
            status=WorkStatus.away,  # until the first check-in
            shift_start=None,
            experience=100,
            appearance=appearance,
            outfit="tshirt",
            accessory="none",
            color=color,
        )
    )
    db.flush()  # the rows below refer to the employee
    db.add_all(
        Award(user_id=user.id, key=key, progress=info.goal if key == "first_day" else 0)
        for key, info in catalog.AWARDS.items()
        if info.level == "personal"
    )
