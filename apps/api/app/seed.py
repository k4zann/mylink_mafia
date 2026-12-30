"""Load the starting positions, sample accounts, demo salary, grades, MyCity and sample clips. Safe to run again."""

from sqlalchemy import select

from app.city.seed import seed_city
from app.core.models import Position, Role, User
from app.core.security import hash_password
from app.db import SessionLocal
from app.feed.seed import seed as seed_feed
from app.grading.seed import seed_grading
from app.salary.seed import seed_salary

POSITIONS = [  # name, has_physical_risk
    ("Электрик", True),
    ("Консультант по продаже автомобилей", False),
    ("Работник склада", True),
    ("Фронтенд-разработчик", False),
    ("Новый сотрудник", False),
]

# Sample accounts for local development only.
USERS = [  # email, password, name, role, position
    (
        "employee@example.com",
        "employee-dev-only",
        "Тестовый Сотрудник",
        Role.employee,
        "Работник склада",
    ),
    ("expert@example.com", "expert-dev-only", "Тестовый Эксперт", Role.expert, "Электрик"),
    (
        "admin@example.com",
        "admin-dev-only",
        "Тестовый Администратор",
        Role.admin,
        "Фронтенд-разработчик",
    ),
]


def seed() -> None:
    with SessionLocal.begin() as db:
        positions = {position.name: position for position in db.scalars(select(Position))}
        for name, has_physical_risk in POSITIONS:
            if name not in positions:
                positions[name] = Position(name=name, has_physical_risk=has_physical_risk)
                db.add(positions[name])
                db.flush()  # keeps ids in the order above

        emails = set(db.scalars(select(User.email)))
        for email, password, name, role, position in USERS:
            if email not in emails:
                db.add(
                    User(
                        email=email,
                        password_hash=hash_password(password),
                        name=name,
                        role=role,
                        position=positions[position],
                    )
                )

        db.flush()
        employee_id = db.scalar(select(User.id).where(User.email == "employee@example.com"))
        if employee_id is not None:
            seed_salary(db, employee_id)
        seed_city(db)
        seed_grading(db)  # after the city, which adds its own positions


if __name__ == "__main__":
    seed()
    seed_feed()
