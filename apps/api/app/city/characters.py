"""Characters that people make for themselves. The invented colleagues come from the seed."""

from datetime import date
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.city import catalog
from app.city.models import Award, CityEmployee, WorkStatus
from app.city.reads import City, clothes_out
from app.city.schemas import CharacterIn, ResultOut
from app.city.writes import action, advance_award, conflict, invalid, lock_city, notify
from app.core.models import Role, User

type Look = dict[str, Any]  # the columns of `CityEmployee` that `CharacterIn` fills


@action
def create(db: Session, user: User, data: CharacterIn) -> ResultOut:
    city = lock_city(db)
    if user.id in city.employees:
        raise conflict("Персонаж у вас уже есть")
    _add(db, user, _look(city, user.id, data), city.today)
    advance_award(city, "fifty_people")
    admins = [e.user_id for e in city.employees.values() if e.user.role == Role.admin]
    notify(db, city.now, admins, "team", f"{user.name} ждёт команду", "/city/admin")
    return ResultOut(
        message="Добро пожаловать в MyCity",
        detail="Администратор скоро добавит вас в команду",
    )


@action
def change_appearance(db: Session, employee: CityEmployee, data: CharacterIn) -> ResultOut:
    city = lock_city(db)
    for column, value in _look(city, employee.user_id, data).items():
        setattr(employee, column, value)
    return ResultOut(message="Внешность сохранена")


def _look(city: City, user_id: int, data: CharacterIn) -> Look:
    """Refuses clothes that do not go together or that the person has not been given."""
    worn = set(data.accessories)
    if len(worn) < len(data.accessories) or any(
        len(worn & group) > 1 for group in catalog.ACCESSORY_GROUPS
    ):
        raise invalid("Эти аксессуары не носят вместе")
    for clothing in clothes_out(city, user_id):
        if clothing.key in worn | {data.outfit} and not clothing.owned:
            raise conflict(f"«{clothing.name}» откроется с наградой «{clothing.award}»")
    return data.model_dump()


type OwnCharacter = tuple[User, Look, date]


def own_characters(db: Session) -> list[OwnCharacter]:
    """What a demo reset keeps. Only the invented colleagues have fixed hours."""
    rows = db.scalars(select(CityEmployee).where(CityEmployee.shift_start.is_(None)))
    return [(row.user, _basic_look(row), row.started_on) for row in rows]


def _basic_look(row: CityEmployee) -> Look:
    """The look without what awards gave: a reset takes the awards back."""
    basic = {key for key, clothing in catalog.CLOTHES.items() if clothing.award is None}
    return {
        "appearance": dict(row.appearance),
        "outfit": row.outfit if row.outfit in basic else "tshirt",
        "color": row.color,
        "pants": row.pants,
        "accessories": [key for key in row.accessories if key in basic],
    }


def restore(db: Session, characters: list[OwnCharacter]) -> None:
    """Puts people back after a reset with their looks and teams, but as beginners."""
    city = lock_city(db)
    for character in characters:
        _add(db, *character)
        advance_award(city, "fifty_people")


def _add(db: Session, user: User, look: Look, started_on: date) -> None:
    db.add(
        CityEmployee(
            user_id=user.id,
            status=WorkStatus.away,  # until the first check-in
            shift_start=None,
            started_on=started_on,
            experience=100,
            **look,
        )
    )
    db.flush()  # the rows below refer to the employee
    db.add_all(
        Award(user_id=user.id, key=key, progress=info.goal if key == "first_day" else 0)
        for key, info in catalog.AWARDS.items()
        if info.level == "personal"
    )
