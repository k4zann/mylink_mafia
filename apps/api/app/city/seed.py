"""The invented company of MyCity; `app.seed` loads it and the demo reset loads it again."""

import secrets
from datetime import UTC, date, datetime, time, timedelta
from typing import NamedTuple

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.city import catalog, rules
from app.city.catalog import ALIYA, ASEL, PASSWORDS, skills_for
from app.city.models import (
    Attendance,
    Award,
    CityEmployee,
    CityState,
    CityTask,
    CityTeam,
    CompanyGoal,
    GrowthStep,
    News,
    Notification,
    Skill,
    TeamItem,
    Thanks,
    Vote,
    WorkStatus,
)
from app.city.reads import GOAL_LINKS, goal_link_key
from app.city.schemas import GoalKey
from app.core.models import LinkEntry, Position, Role, Team, User
from app.core.security import hash_password

FIRST_DAY = date(2026, 12, 30)  # a Wednesday


class Person(NamedTuple):
    name: str
    position: str
    status: str
    hair: str
    hair_color: str
    skin: str
    color: str
    level: int
    accessory: str = "none"
    outfit: str = "tshirt"
    email: str | None = None


class TeamSeed(NamedTuple):
    key: str
    name: str
    description: str
    level: int
    project: str
    done: int
    total: int
    learned: int
    last_score: int
    links: int
    late_day: int | None  # how many workdays ago someone was late
    overdue: int
    collected: tuple[GoalKey, ...]
    items: tuple[str, ...]
    people: tuple[Person, ...]  # the lead comes first


BLACK, BROWN, FAIR, GREY, RED = "#2b211d", "#5b3d2a", "#8a5a35", "#6e6a68", "#b4513a"
LIGHT, MEDIUM, TAN, DARK = "#f3cdaa", "#eabb92", "#dca57a", "#c98d63"
TOPS = {
    "blue": "#5b8fc7",
    "green": "#6fae7a",
    "coral": "#e58a5f",
    "purple": "#8c7ac4",
    "yellow": "#d9b24c",
}
PM, FRONT, BACK, QA = (
    "Менеджер продукта",
    "Фронтенд-разработчик",
    "Бэкенд-разработчик",
    "Тестировщик",
)
DESIGNER, ANALYST, MOBILE = "Продуктовый дизайнер", "Аналитик", "Мобильный разработчик"

# Scores at the start: MyDocs 98, Бухгалтерия 83, Охрана 82, MyTeam 78, HR 73, Лиды 71,
# MyTime 60, MyHunt 43. A test checks them.
TEAMS = (
    TeamSeed(
        "mydocs", "MyDocs", "Документы и подписи", 3, "Подпись в один шаг", 12, 13, 15, 95, 130,
        None, 0, ("tasks",), ("neon_sign", "coffee_machine"),
        (
            Person("Данияр Сейтов", PM, "working", "short", BLACK, MEDIUM, "blue", 8),
            Person("Аружан Нурлан", QA, "on_break", "long", FAIR, LIGHT, "green", 4, "cap"),
            Person("Максим Орлов", BACK, "on_break", "short", BROWN, LIGHT, "blue", 6),
            Person("Мадина Алиева", DESIGNER, "on_break", "bun", BLACK, TAN, "coral", 5),
            Person("Руслан Каримов", FRONT, "remote", "curly", BLACK, TAN, "purple", 3),
        ),
    ),
    TeamSeed(
        "accounting", "Бухгалтерия", "Расчёты и отчётность", 3, "Закрыть год без бумаги", 5, 8, 8,
        84, 110, None, 0, ("on_time", "tasks"), ("coffee_machine", "garden"),
        (
            Person("Гульнара Абаева", "Главный бухгалтер", "working", "long", BROWN, LIGHT,
                   "coral", 12, "glasses"),
            Person("Анна Ким", "Бухгалтер", "working", "bun", GREY, LIGHT, "yellow", 9),
            Person("Бауыржан Исаев", "Бухгалтер", "meeting", "curly", BLACK, MEDIUM, "yellow", 5),
            Person("Лаура Омар", "Бухгалтер", "remote", "long", BLACK, MEDIUM, "purple", 4),
            Person("Сергей Волков", "Экономист", "meeting", "short", FAIR, LIGHT, "green", 6),
        ),
    ),
    TeamSeed(
        "security", "Охрана", "Безопасность и пропуска", 1, "Пропуска в телефоне", 4, 8, 10, 74, 95,
        None, 0, ("on_time",), ("coffee_machine",),
        (
            Person("Арман Жаксыбеков", "Начальник охраны", "working", "bald", GREY, TAN, "blue",
                   10, outfit="suit"),
            Person("Павел Громов", "Специалист охраны", "working", "short", BLACK, LIGHT,
                   "coral", 7),
            Person("Ержан Тулегенов", "Специалист охраны", "working", "short", BROWN, MEDIUM,
                   "yellow", 5, "headphones"),
            Person("Нурлан Ахметов", "Специалист охраны", "away", "short", BLACK, TAN, "green", 3,
                   "cap"),
            Person("Игорь Лебедев", "Специалист охраны", "vacation", "bald", GREY, LIGHT,
                   "blue", 6),
        ),
    ),
    TeamSeed(
        "myteam", "MyTeam", "Приложение сотрудника", 3, "Собрать новую главную", 7, 9, 11, 66, 70,
        None, 1, (), ("garlands",),
        (
            Person("Асель Муратова", PM, "working", "short", BROWN, LIGHT, "purple", 9, email=ASEL),
            Person("Алия Сериккызы", DESIGNER, "away", "long", BLACK, LIGHT, "blue", 7,
                   email=ALIYA),
            Person("Илья Воронов", FRONT, "working", "short", BROWN, MEDIUM, "yellow", 3),
            Person("Камила Ермек", QA, "on_break", "curly", BLACK, DARK, "coral", 5, "cap"),
            Person("Санжар Абенов", BACK, "working", "short", BLACK, MEDIUM, "green", 6),
        ),
    ),
    TeamSeed(
        "hr", "HR", "Найм, адаптация и культура", 2, "Первая неделя новичка", 3, 5, 10, 70, 80,
        None, 2, ("on_time",), ("coffee_machine", "bike_rack"),
        (
            Person("Елена Соколова", "HR-менеджер", "working", "curly", BLACK, MEDIUM, "blue", 8),
            Person("Айгерим Досова", "HR-менеджер", "working", "short", GREY, LIGHT, "blue", 5),
            Person("Диана Ли", "Рекрутер", "meeting", "long", RED, LIGHT, "green", 4, "cap"),
            Person("Томирис Бек", "HR-менеджер", "meeting", "bun", BLACK, TAN, "coral", 6),
            Person("Кирилл Носов", "Рекрутер", "vacation", "short", FAIR, LIGHT, "green", 2),
        ),
    ),
    TeamSeed(
        "leads", "Лиды", "Стратегия и руководство", 3, "План на 2027 год", 2, 5, 7, 72, 140,
        2, 0, ("tasks",), ("aquarium", "neon_sign"),
        (
            Person("Алмас Сериков", "Генеральный директор", "meeting", "short", BLACK, MEDIUM,
                   "blue", 15, outfit="suit"),
            Person("Сауле Нургали", "Операционный директор", "meeting", "long", BLACK, LIGHT,
                   "coral", 13),
            Person("Виктор Цой", "Технический директор", "working", "short", BLACK, LIGHT,
                   "green", 14, "glasses"),
            Person("Инкар Жумабек", "Финансовый директор", "working", "bun", BROWN, MEDIUM,
                   "purple", 11),
            Person("Роман Ким", "Коммерческий директор", "remote", "curly", BROWN, LIGHT,
                   "yellow", 10),
        ),
    ),
    TeamSeed(
        "mytime", "MyTime", "Учёт рабочего времени", 2, "Табель без ошибок", 2, 5, 8, 63, 85,
        3, 1, (), ("bike_rack",),
        (
            Person("Мира Тлеуова", PM, "meeting", "short", BLACK, LIGHT, "green", 7, "glasses"),
            Person("Олжас Бекенов", BACK, "meeting", "short", BROWN, MEDIUM, "blue", 5),
            Person("Софья Ли", ANALYST, "meeting", "bun", BROWN, TAN, "coral", 4),
            Person("Тимур Оспанов", MOBILE, "working", "short", BLACK, TAN, "coral", 6),
            Person("Дана Касымова", DESIGNER, "vacation", "curly", GREY, LIGHT, "blue", 5,
                   "headphones"),
        ),
    ),
    TeamSeed(
        "myhunt", "MyHunt", "Подбор персонала", 2, "Умный поиск по базе резюме", 3, 8, 10, 31, 40,
        2, 5, (), ("tennis_table", "garden"),
        (
            Person("Жанна Омарова", PM, "working", "bun", "#4aa79b", LIGHT, "blue", 8),
            Person("Никита Белов", FRONT, "on_break", "short", FAIR, LIGHT, "coral", 4,
                   "headphones"),
            Person("Аяна Садыкова", DESIGNER, "working", "curly", BLACK, TAN, "coral", 5,
                   "glasses"),
            Person("Ерлан Токтаров", ANALYST, "away", "short", BROWN, TAN, "blue", 6),
            Person("Вера Пак", QA, "working", "long", BLACK, LIGHT, "purple", 3),
        ),
    ),
)  # fmt: skip

OVERDUE_TITLES = (
    "Разобрать отклики кандидатов",
    "Обновить описание вакансии",
    "Ответить на замечания",
    "Проверить отчёт за неделю",
    "Согласовать даты встреч",
)
ALIYA_TASKS = (  # title, kind, detail, action, days until due
    ("Согласовать макеты новой главной", "Макеты", "Команда: MyTeam", "Согласовать", -1),
    ("Подписать заявление на отпуск", "Отпуск", "Документ: заявление №214", "Подписать", 5),
    ("Ознакомиться с приказом", "Приказ", "Документ: ВНД №123", "Ознакомиться", 7),
    (
        "Пройти курс «Обратная связь в команде»",
        "Обучение",
        "Уроков пройдено: 4 из 5",
        "Продолжить",
        9,
    ),
)
ALIYA_SKILLS = {"research": 260, "interfaces": 435, "communication": 350, "mentoring": 180}
VOTES = {
    "Асель Муратова": "aquarium",
    "Илья Воронов": "aquarium",
    "Камила Ермек": "tennis_table",
    "Санжар Абенов": "garden",
    "Жанна Омарова": "coffee_machine",
    "Никита Белов": "coffee_machine",
    "Аяна Садыкова": "coffee_machine",
    "Ерлан Токтаров": "arcade",
    "Вера Пак": "arcade",
}
# key, team, progress, already collected
COMPANY_AND_TEAM_AWARDS = (
    ("record_year", None, 1, False),
    ("seven_years", None, 1, True),
    ("fifty_people", None, 40, False),
    ("team_spirit", None, 7, False),
    ("project_done", "myteam", 1, False),
    ("best_idea", "security", 1, False),
    ("learning_champions", "hr", 1, True),
    ("best_cooperation", "myteam", 3, False),
)
ALIYA_AWARDS = (("learning_master", 4), ("project_hero", 2))

YESTERDAY = date(2026, 12, 29)
GOAL_STARTED = date(2026, 12, 2)
ALIYA_LINKS = 116
# Everyone else's dates come from `_birthday` and `_started_on`.
BIRTHDAYS = {
    "Камила Ермек": date(1996, 12, 30),
    "Сауле Нургали": date(1984, 12, 31),
    "Олжас Бекенов": date(1992, 1, 4),
}
STARTED = {
    "Алия Сериккызы": date(2025, 8, 17),
    "Илья Воронов": date(2025, 12, 31),  # his first year ends on the second day of the demo
}
NEWS = (  # day, kind, team, title, text
    (
        FIRST_DAY,
        "company",
        None,
        "Год закрыт раньше срока",
        "Мы выполнили годовую цель по клиентам за две недели до конца года. "
        "Спасибо каждой команде: без любой из вас этого бы не было.",
    ),
    (
        FIRST_DAY,
        "company",
        None,
        "31 декабря в 16:00 новогодний чай",
        "Соберёмся на площади на полчаса: чай, мандарины и музыка. Приходите всей командой.",
    ),
    (
        YESTERDAY,
        "team",
        "mydocs",
        "MyDocs выпустили подпись в один шаг",
        "Документ теперь можно подписать с телефона за несколько секунд.",
    ),
    (
        YESTERDAY,
        "team",
        "security",
        "Охрана показала пропуск в телефоне",
        "Первые десять коллег уже прошли в офис без карты.",
    ),
    (
        YESTERDAY,
        "purchase",
        "myhunt",
        "Новое в офисе MyHunt: сад у здания",
        "Выбирали всей командой. Загляните к ним в городе.",
    ),
    (
        date(2026, 12, 31),
        "company",
        None,
        "С наступающим Новым годом!",
        "Закончите главное и отдохните. Чай на площади сегодня в 16:00.",
    ),
)
ALIYA_THANKS = "Спасибо за быстрые макеты, мы всё успели!"
THANKS = (  # said yesterday: from, to, reason
    ("Илья Воронов", "Алия Сериккызы", "great_work"),
    ("Асель Муратова", "Санжар Абенов", "urgent"),
    ("Камила Ермек", "Илья Воронов", "helped"),
    ("Данияр Сейтов", "Максим Орлов", "great_work"),
    ("Мадина Алиева", "Аружан Нурлан", "support"),
    ("Анна Ким", "Гульнара Абаева", "knowledge"),
    ("Елена Соколова", "Томирис Бек", "helped"),
    ("Диана Ли", "Елена Соколова", "support"),
    ("Мира Тлеуова", "Тимур Оспанов", "urgent"),
    ("Вера Пак", "Жанна Омарова", "support"),
    ("Виктор Цой", "Санжар Абенов", "knowledge"),
    ("Арман Жаксыбеков", "Павел Громов", "great_work"),
)

# Children come before the tables they refer to.
CITY_TABLES = (
    Notification, News, Thanks, GrowthStep, Skill, Award, TeamItem, Vote,
    CompanyGoal, CityTask, Attendance, CityEmployee, CityTeam, CityState,
)  # fmt: skip


def seed_city(db: Session) -> None:
    """Adds the company once. Later calls change nothing."""
    if db.get(CityState, 1) is None:
        _load(db, *_company(db))


def reset_city(db: Session) -> None:
    """Returns the city to its first day. Accounts and their sessions stay."""
    # The ledger is shared: links paid by grading are never taken back. They wait
    # for the next company goal, because the goal they counted towards is gone.
    db.execute(delete(LinkEntry).where(~LinkEntry.key.startswith("grading:")))
    db.execute(update(LinkEntry).values(goal_id=None))
    for table in CITY_TABLES:
        db.execute(delete(table))
    db.expire_all()
    _load(db, *_company(db))
    db.flush()
    open_goal = select(CompanyGoal.id).where(CompanyGoal.reached_at.is_(None)).limit(1)
    db.execute(
        update(LinkEntry)
        .where(LinkEntry.user_id.is_not(None), LinkEntry.goal_id.is_(None))
        .values(goal_id=open_goal.scalar_subquery())
    )


def _company(db: Session) -> tuple[dict[str, Team], dict[str, User]]:
    """Teams by key and people by name, created when missing."""
    positions = {p.name: p for p in db.scalars(select(Position))}
    teams = {t.key: t for t in db.scalars(select(Team))}
    users = {u.email: u for u in db.scalars(select(User))}
    nobody_knows = hash_password(secrets.token_urlsafe(32))
    people: dict[str, User] = {}
    for team_number, seed in enumerate(TEAMS, 1):
        team = teams.get(seed.key)
        if team is None:
            team = teams[seed.key] = Team(
                key=seed.key, name=seed.name, description=seed.description
            )
            db.add(team)
            db.flush()
        for number, person in enumerate(seed.people, 1):
            if person.position not in positions:
                positions[person.position] = Position(name=person.position, has_physical_risk=False)
                db.add(positions[person.position])
            email = person.email or f"city-{team_number}-{number}@example.com"
            user = users.get(email)
            if user is None:
                password = PASSWORDS.get(email)
                user = User(
                    email=email,
                    password_hash=hash_password(password) if password else nobody_knows,
                    name=person.name,
                    role=Role.employee,
                    position=positions[person.position],
                )
                db.add(user)
            user.team_id = team.id
            people[person.name] = user
        db.flush()
        team.lead_id = people[seed.people[0].name].id
    return teams, people


def _load(db: Session, teams: dict[str, Team], users: dict[str, User]) -> None:
    start = rules.at(FIRST_DAY, rules.DAY_START)
    db.add(CityState(clock_start=start, started_at=datetime.now(UTC)))
    for seed in TEAMS:
        db.add(
            CityTeam(
                team_id=teams[seed.key].id,
                level=seed.level,
                project_title=seed.project,
                project_done=seed.done,
                project_total=seed.total,
                learned=seed.learned,
                last_score=seed.last_score,
            )
        )
        db.add_all(
            CityEmployee(
                user_id=users[person.name].id,
                status=WorkStatus(person.status),
                shift_start=_shift_start(seed, person),
                birthday=_birthday(person, users[person.name].id),
                started_on=_started_on(person, users[person.name].id),
                experience=person.level * 100 + (74 if person.email == ALIYA else 30),
                appearance={
                    "hair": person.hair,
                    "hair_color": person.hair_color,
                    "skin": person.skin,
                    "face": "smile",
                    "scarf_color": "#5fa8a0",
                },
                outfit=person.outfit,
                accessories=[] if person.accessory == "none" else [person.accessory],
                color=TOPS[person.color],
                pants="#3b4654",
            )
            for person in seed.people
        )
    db.flush()  # the rows below refer to teams and employees
    for seed in TEAMS:
        _load_team(db, seed, teams[seed.key].id, users, start)
    aliya = users["Алия Сериккызы"].id
    _load_aliya(db, aliya, start)
    _load_goal(db, [user.id for user in users.values()], aliya, start)
    db.add_all(Vote(user_id=users[name].id, item=item) for name, item in VOTES.items())
    db.add_all(
        News(
            day=day,
            kind=kind,
            title=title,
            text=text,
            team_id=teams[team].id if team else None,
        )
        for day, kind, team, title, text in reversed(NEWS)  # the first line is the newest
    )
    db.add_all(
        Thanks(
            kind="thanks",
            from_id=users[sender].id,
            to_id=users[receiver].id,
            day=YESTERDAY,
            reason=reason,
            text=ALIYA_THANKS if users[receiver].id == aliya else "",
        )
        for sender, receiver, reason in THANKS
    )
    db.add_all(
        Award(
            key=key,
            team_id=teams[team].id if team else None,
            progress=progress,
            collected_at=start - timedelta(days=60) if collected else None,
        )
        for key, team, progress, collected in COMPANY_AND_TEAM_AWARDS
    )
    everyone = {person.name: person for seed in TEAMS for person in seed.people}
    for name, user in users.items():
        first_day = _started_on(everyone[name], user.id)
        year_later = first_day.replace(year=first_day.year + 1)
        for key, day in (("first_day", first_day), ("year_together", year_later)):
            received = day <= FIRST_DAY
            db.add(
                Award(
                    user_id=user.id,
                    key=key,
                    progress=int(received),
                    collected_at=rules.at(day, rules.DAY_START) if received else None,
                )
            )
        db.add(Award(user_id=user.id, key="employee_of_month", progress=0))
        if user.id != aliya:
            db.add_all(
                Skill(user_id=user.id, key=skill.key, experience=100 + 35 * number)
                for number, skill in enumerate(skills_for(user.position.name), 1)
            )
    db.flush()


def _birthday(person: Person, number: int) -> date:
    return BIRTHDAYS.get(person.name, date(1980 + number % 20, 1 + number % 11, 6 + number % 20))


def _started_on(person: Person, number: int) -> date:
    """People with a higher level have worked longer. Everyone here has at least a year."""
    year = 2025 - person.level // 3
    return STARTED.get(person.name, date(year, 1 + number % 10, 6 + number % 20))


def _shift_start(seed: TeamSeed, person: Person) -> time:
    if person.email == ALIYA:
        return time(10)  # leaves over an hour to show the check-in after a reset
    return time(8) if seed.key == "mytime" else time(9)


def _load_team(
    db: Session, seed: TeamSeed, team_id: int, users: dict[str, User], start: datetime
) -> None:
    on_leave = {"vacation", "off_work", "remote"}
    days = rules.last_workdays(FIRST_DAY)
    for number, person in enumerate(seed.people):
        user_id, shift = users[person.name].id, _shift_start(seed, person)
        for ago, day in enumerate(reversed(days)):
            expected = None if person.status in on_leave else rules.at(day, shift)
            check_in = expected - timedelta(minutes=12 + 3 * number) if expected else None
            if expected and ago == seed.late_day and number == 1:
                check_in = expected + timedelta(minutes=14)
            if expected and ago == 0:
                if person.email == ALIYA:
                    check_in = None
                elif seed.key == "mytime" and number in (1, 2):
                    check_in = expected + timedelta(minutes=9 * number)
            db.add(
                Attendance(
                    user_id=user_id,
                    day=day,
                    expected_at=expected,
                    check_in=check_in,
                    check_out=rules.at(day, time(18, 5)) if check_in and ago else None,
                )
            )
    if seed.key != "myteam":  # Алия's own list has MyTeam's overdue task
        db.add_all(
            CityTask(
                user_id=users[seed.people[number % 5].name].id,
                title=OVERDUE_TITLES[number],
                kind="Задача",
                detail=f"Команда: {seed.name}",
                action="Готово",
                due=FIRST_DAY - timedelta(days=1 + number % 3),
            )
            for number in range(seed.overdue)
        )
    db.add_all(TeamItem(team_id=team_id, item=item) for item in seed.items)
    paid = [(goal_link_key(goal, team_id, FIRST_DAY), GOAL_LINKS[goal]) for goal in seed.collected]
    opening = seed.links - sum(amount for _, amount in paid)
    db.add_all(
        LinkEntry(team_id=team_id, key=key, amount=amount, created_at=start)
        for key, amount in [(f"opening:team:{team_id}", opening), *paid]
        if amount
    )


def _load_goal(db: Session, people: list[int], aliya: int, start: datetime) -> None:
    """Four weeks of work, 8 links before the end: Алия's check-in and one task finish it."""
    goal = CompanyGoal(
        reward="lunch",
        target=rules.goal_target(len(people), catalog.REWARDS["lunch"].workdays),
        started_on=GOAL_STARTED,
    )
    db.add(goal)
    db.flush()
    others = [user_id for user_id in people if user_id != aliya]
    share, rest = divmod(goal.target - 8 - ALIYA_LINKS, len(others))
    amounts = {aliya: ALIYA_LINKS} | {
        user_id: share + (number < rest) for number, user_id in enumerate(others)
    }
    db.add_all(
        LinkEntry(
            user_id=user_id,
            goal_id=goal.id,
            amount=amount,
            key=f"opening:user:{user_id}",
            created_at=start,
        )
        for user_id, amount in amounts.items()
    )


def _load_aliya(db: Session, user_id: int, start: datetime) -> None:
    db.add_all(
        CityTask(
            user_id=user_id,
            title=title,
            kind=kind,
            detail=detail,
            action=action,
            due=FIRST_DAY + timedelta(days=days),
        )
        for title, kind, detail, action, days in ALIYA_TASKS
    )
    db.add_all(Skill(user_id=user_id, key=key, experience=xp) for key, xp in ALIYA_SKILLS.items())
    db.add_all(Award(user_id=user_id, key=key, progress=n) for key, n in ALIYA_AWARDS)
    db.add_all(
        Notification(user_id=user_id, kind=kind, text=text, href=href, created_at=at, read_at=read)
        for kind, text, href, at, read in (
            ("city", "Город проснулся, первые команды на месте", "/city",
             start - timedelta(minutes=50), start - timedelta(minutes=30)),
            ("links", "MyDocs выпустил подпись в один шаг", "/city?team=mydocs",
             start - timedelta(minutes=20), start - timedelta(minutes=15)),
            ("thanks", f"Илья Воронов благодарит вас за отличную работу. «{ALIYA_THANKS}»", "/city?panel=news",
             start - timedelta(hours=16), None),
            ("award", "«Рекордный год» можно забрать", "/city/achievements",
             start - timedelta(minutes=5), None),
        )
    )  # fmt: skip
