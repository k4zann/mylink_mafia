""" "Сегодня": what a person should know this morning, in under a minute."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.city import rules
from app.city.models import News, Thanks
from app.city.reads import City, load_city, occasion
from app.city.schemas import NewsDayOut, NewsOut

MOST_ITEMS = 8
WORDS_A_SECOND = 3
FIRST = ("goal", "birthday", "anniversary", "employee_of_month", "company")  # then the newest


def get_news(db: Session) -> NewsDayOut:
    city = load_city(db)
    yesterday = rules.last_workdays(city.today, 2)[0]
    items = _celebrations(city) + [
        NewsOut(
            key=f"news-{row.id}",
            kind=row.kind,  # ty: ignore[invalid-argument-type]
            title=row.title,
            text=row.text,
            day=row.day,
            person_id=row.user_id,
            team_id=row.team_id,
        )
        for row in db.scalars(
            select(News).where(News.day.between(yesterday, city.today)).order_by(News.id.desc())
        )
    ]
    items.sort(key=lambda item: FIRST.index(item.kind) if item.kind in FIRST else len(FIRST))
    said = db.scalar(
        select(func.count()).where(
            Thanks.kind == "thanks", Thanks.day >= yesterday, Thanks.day < city.today
        )
    )
    if said:
        items = items[: MOST_ITEMS - 1] + [
            NewsOut(
                key="thanks",
                kind="thanks",
                title=f"За прошлый рабочий день: {said} спасибо",
                text="Коллеги благодарят друг друга за помощь. Кому скажете спасибо вы?",
                day=yesterday,
                person_id=None,
                team_id=None,
            )
        ]
    items = items[:MOST_ITEMS]
    words = sum(len(f"{item.title} {item.text}".split()) for item in items)
    return NewsDayOut(seconds=max(10, 5 * round(words / WORDS_A_SECOND / 5)), items=items)


def _celebrations(city: City) -> list[NewsOut]:
    result = []
    for person in city.employees.values():
        reason = occasion(city, person)
        if reason is None or not person.shares_status:
            continue
        name = person.user.name
        years = max(1, city.today.year - person.started_on.year)
        result.append(
            NewsOut(
                key=f"{reason}-{person.user_id}",
                kind=reason,
                title=f"День рождения: {name}"
                if reason == "birthday"
                else f"{name} в компании уже {_years(years)}",
                text="Пара тёплых слов сделает день лучше."
                if reason == "birthday"
                else "Скажите, за что вы цените этого коллегу.",
                day=city.today,
                person_id=person.user_id,
                team_id=person.user.team_id,
            )
        )
    return result


def _years(count: int) -> str:
    if count == 1:
        return "год"
    few = count % 10 in (2, 3, 4) and count % 100 not in (12, 13, 14)
    one = count % 10 == 1 and count % 100 != 11
    return f"{count} {'год' if one else 'года' if few else 'лет'}"
