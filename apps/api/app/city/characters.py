"""Characters that people make for themselves. The invented colleagues come from the seed."""

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.city import catalog
from app.city.models import Award, CityEmployee, WorkStatus
from app.city.schemas import AppearanceIn, CharacterIn, ResultOut
from app.city.writes import action, advance_award, conflict, lock_city, notify
from app.core.models import Role, User


@action
def create(db: Session, user: User, data: CharacterIn) -> ResultOut:
    city = lock_city(db)
    if user.id in city.employees:
        raise conflict("Персонаж у вас уже есть")
    _add(db, user, data.appearance.model_dump(), data.color, city.today)
    advance_award(city, "fifty_people")
    admins = [e.user_id for e in city.employees.values() if e.user.role == Role.admin]
    notify(db, city.now, admins, "team", f"{user.name} ждёт команду", "/city/admin")
    return ResultOut(
        message="Добро пожаловать в MyCity",
        detail="Администратор скоро добавит вас в команду",
    )


@action
def change_appearance(db: Session, employee: CityEmployee, data: AppearanceIn) -> ResultOut:
    lock_city(db)
    employee.appearance = data.model_dump()
    return ResultOut(message="Внешность сохранена")


type OwnCharacter = tuple[User, dict[str, str], str, date]


def own_characters(db: Session) -> list[OwnCharacter]:
    """What a demo reset keeps. Only the invented colleagues have fixed hours."""
    rows = db.scalars(select(CityEmployee).where(CityEmployee.shift_start.is_(None)))
    return [(row.user, dict(row.appearance), row.color, row.started_on) for row in rows]


def restore(db: Session, characters: list[OwnCharacter]) -> None:
    """Puts people back after a reset with their looks and teams, but as beginners."""
    city = lock_city(db)
    for character in characters:
        _add(db, *character)
        advance_award(city, "fifty_people")


def _add(db: Session, user: User, appearance: dict[str, str], color: str, started_on: date) -> None:
    db.add(
        CityEmployee(
            user_id=user.id,
            status=WorkStatus.away,  # until the first check-in
            shift_start=None,
            started_on=started_on,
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
