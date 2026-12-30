"""The fixed lists of MyCity: shop, goals, clothes, awards and skills."""

from typing import Literal, NamedTuple

MAX_LEVEL = 4
LEVEL_NAMES = {
    1: "Первый офис",
    2: "Улучшенный офис",
    3: "Современный офис",
    4: "Флагманский офис",
}


class ShopItem(NamedTuple):
    key: str
    name: str
    price: int


SHOP = {
    item.key: item
    for item in (
        ShopItem("coffee_machine", "Кофемашина", 40),
        ShopItem("bike_rack", "Велопарковка", 60),
        ShopItem("garlands", "Гирлянды", 80),
        ShopItem("arcade", "Игровой автомат", 100),
        ShopItem("aquarium", "Аквариум", 120),
        ShopItem("tennis_table", "Теннисный стол", 140),
        ShopItem("neon_sign", "Неоновая вывеска", 160),
        ShopItem("garden", "Сад у здания", 180),
    )
}


class Reward(NamedTuple):
    """Something real for everyone, which the company pays for outside the app.

    The time and the cost go together: about 175 tenge a person for a workday, whatever the goal.
    So the company spends at the same pace with a small goal and with a big one.
    """

    key: str
    name: str
    workdays: int  # how long it takes at the usual pace
    cost: int  # tenge a person, an estimate for the admin
    text: str


REWARDS = {
    reward.key: reward
    for reward in (
        Reward(
            "coffee",
            "Кофе и выпечка для всех",
            10,
            1_700,
            "Компания угощает весь офис: полчаса вместе за кофе и свежей выпечкой.",
        ),
        Reward(
            "kindness",
            "Общее доброе дело",
            15,
            2_600,
            "Компания сделает пожертвование от имени всех. Ваша работа поможет тем, "
            "кому сейчас трудно.",
        ),
        Reward(
            "lunch",
            "Обед для всей компании",
            20,
            3_500,
            "Компания накроет общий стол. Можно поесть с теми, с кем обычно не пересекаетесь.",
        ),
        Reward(
            "evening",
            "Вечер игр и пиццы",
            30,
            5_200,
            "Компания оплатит вечер с играми и пиццей. Приходите всей командой.",
        ),
    )
}

# What a team's weekly goal changes in real life. Projects are by team key.
GOAL_MEANINGS = {
    "on_time": "Никто не ждёт коллег, и встречи начинаются вовремя.",
    "tasks": "Другие команды получают ответ, когда он им нужен.",
}
PROJECT_MEANINGS = {
    "mydocs": "Документ можно будет подписать с телефона, без бумаги и очередей.",
    "accounting": "Меньше бумаги и ошибок, а зарплата приходит без задержек.",
    "security": "Коллеги пройдут в офис с телефоном, даже если забыли пропуск.",
    "myteam": "Коллеги найдут всё важное для работы на одной странице.",
    "hr": "Новому человеку будет спокойно и понятно с первого дня.",
    "leads": "Каждая команда будет знать, куда идёт компания и зачем.",
    "mytime": "Отработанные часы посчитаются верно, и спорить о них не придётся.",
    "myhunt": "Кандидаты быстрее получат ответ, а команды быстрее найдут людей.",
}

ThanksReason = Literal["helped", "knowledge", "support", "great_work", "urgent"]
THANKS_REASONS: dict[ThanksReason, str] = {  # "Алия благодарит вас ..."
    "helped": "за помощь с задачей",
    "knowledge": "за знания, которыми вы поделились",
    "support": "за поддержку",
    "great_work": "за отличную работу",
    "urgent": "за помощь в срочный момент",
}


ALIYA, ASEL = "aliya@example.com", "asel@example.com"

# Sample accounts for local development only. No other invented colleague can sign in.
PASSWORDS = {ALIYA: "aliya-dev-only", ASEL: "asel-dev-only"}

ClothingSlot = Literal["outfit", "accessory"]


class Clothing(NamedTuple):
    key: str
    slot: ClothingSlot
    name: str
    award: str | None = None  # opens with this award; the rest is for everyone


CLOTHES = {
    item.key: item
    for item in (
        Clothing("tshirt", "outfit", "Футболка"),
        Clothing("hoodie", "outfit", "Худи"),
        Clothing("dress", "outfit", "Платье"),
        Clothing("suit", "outfit", "Костюм"),
        Clothing("vest", "outfit", "Жилет"),
        Clothing("hero", "outfit", "Супергерой", award="best_cooperation"),
        Clothing("gold_jacket", "outfit", "Золотой пиджак", award="employee_of_month"),
        Clothing("glasses", "accessory", "Очки"),
        Clothing("headphones", "accessory", "Наушники"),
        Clothing("cap", "accessory", "Кепка"),
        Clothing("graduation_cap", "accessory", "Шапочка"),
        Clothing("scarf", "accessory", "Шарф"),
        Clothing("tie", "accessory", "Галстук"),
        Clothing("badge", "accessory", "Бейдж"),
        Clothing("backpack", "accessory", "Рюкзак"),
        Clothing("jetpack", "accessory", "Ранец", award="team_spirit"),
        Clothing("medal", "accessory", "Медаль", award="year_together"),
    )
}

# Only one accessory of a group fits on a character.
ACCESSORY_GROUPS = (
    {"cap", "graduation_cap", "headphones"},
    {"backpack", "jetpack"},
    {"scarf", "tie", "medal"},
)


AwardLevel = Literal["company", "team", "personal"]


class AwardInfo(NamedTuple):
    key: str
    level: AwardLevel
    name: str
    effect: str
    reason: str
    goal: int = 1


AWARDS = {
    award.key: award
    for award in (
        AwardInfo(
            "record_year",
            "company",
            "Рекордный год",
            "Золотая арка и фейерверк",
            "Годовая цель по клиентам выполнена раньше срока.",
        ),
        AwardInfo(
            "seven_years",
            "company",
            "7 лет вместе",
            "Монумент «Звенья»",
            "Компании исполнилось семь лет.",
        ),
        AwardInfo(
            "fifty_people",
            "company",
            "Нас 50",
            "Новый район с колесом обозрения",
            "В компании работает 50 человек.",
            goal=50,
        ),
        AwardInfo(
            "team_spirit",
            "company",
            "Командный дух",
            "Гирлянды, сцена и ранец",
            "Восемь праздников, на которых собрался весь город.",
            goal=8,
        ),
        AwardInfo(
            "project_done",
            "team",
            "Проект завершён",
            "Здание 4 уровня",
            "Команда довела большой проект до запуска.",
        ),
        AwardInfo(
            "best_idea",
            "team",
            "Премия за идею",
            "Здание 2 уровня и ветряк",
            "Идея команды сэкономила всем время.",
        ),
        AwardInfo(
            "learning_champions",
            "team",
            "Чемпионы обучения",
            "Оранжерея у здания",
            "Вся команда прошла курс для наставников.",
        ),
        AwardInfo(
            "best_cooperation",
            "team",
            "Лучшее сотрудничество",
            "Арт-объект «Вместе» и костюм супергероя",
            "Команда четыре раза помогла соседям.",
            goal=4,
        ),
        AwardInfo("first_day", "personal", "Первый день", "Бейдж", "Вы вышли на работу."),
        AwardInfo(
            "year_together",
            "personal",
            "Год вместе",
            "Медаль",
            "Вы работаете в компании уже год.",
        ),
        AwardInfo(
            "learning_master",
            "personal",
            "Мастер обучения",
            "Награда в профиле",
            "Вы закончили пять уроков.",
            goal=5,
        ),
        AwardInfo(
            "project_hero",
            "personal",
            "Герой проекта",
            "Награда в профиле",
            "Вы помогли запустить три проекта.",
            goal=3,
        ),
        AwardInfo(
            "employee_of_month",
            "personal",
            "Сотрудник месяца",
            "Золотой пиджак",
            "Компания отметила вашу работу в этом месяце.",
        ),
    )
}


StepKind = Literal["lesson", "confirmed", "personal"]


class Step(NamedTuple):
    key: str
    title: str
    kind: StepKind
    note: str
    experience: int


class SkillInfo(NamedTuple):
    key: str
    name: str
    description: str
    steps: tuple[Step, ...]


def _skill(key: str, name: str, description: str, *steps: tuple) -> SkillInfo:
    return SkillInfo(
        key,
        name,
        description,
        tuple(Step(f"{key}-{n}", *step) for n, step in enumerate(steps, 1)),
    )


_COMMUNICATION = _skill(
    "communication",
    "Коммуникация",
    "Говорить понятно и вовремя",
    ("Пройти урок «Как писать коротко»", "lesson", "MyStudy, 6 минут", 15),
    ("Провести встречу по повестке", "confirmed", "Подтвердит руководитель", 25),
    ("Подвести итоги встречи письмом", "personal", "Мои задачи", 20),
)
_MENTORING = _skill(
    "mentoring",
    "Наставничество",
    "Помогать расти другим",
    ("Пройти урок «Обратная связь в команде»", "lesson", "MyStudy, 10 минут", 15),
    ("Помочь новому сотруднику с первой задачей", "confirmed", "Подтвердит руководитель", 25),
    ("Поделиться полезной ссылкой с командой", "personal", "Мои задачи", 20),
)

# By position name; SKILLS[""] is for everyone else. Written by Claude ahead of time.
SKILLS: dict[str, tuple[SkillInfo, ...]] = {
    "Продуктовый дизайнер": (
        _skill(
            "research",
            "Исследования",
            "Понимать, что нужно людям",
            ("Пройти урок «Как задавать вопросы»", "lesson", "MyStudy, 8 минут", 15),
            ("Поговорить с одним пользователем", "confirmed", "Подтвердит руководитель", 25),
            ("Записать три вывода для команды", "personal", "Мои задачи", 20),
        ),
        _skill(
            "interfaces",
            "Интерфейсы",
            "Делать просто и красиво",
            ("Пройти урок «Понятные кнопки»", "lesson", "MyStudy, 7 минут", 15),
            ("Показать макет команде", "confirmed", "Подтвердит руководитель", 25),
            ("Упростить один экран", "personal", "Мои задачи", 20),
        ),
        _COMMUNICATION,
        _MENTORING,
    ),
    "": (
        _skill(
            "expertise",
            "Мастерство",
            "Хорошо делать своё дело",
            ("Пройти урок по своей профессии", "lesson", "MyStudy, 10 минут", 15),
            ("Показать результат команде", "confirmed", "Подтвердит руководитель", 25),
            ("Описать один рабочий приём", "personal", "Мои задачи", 20),
        ),
        _skill(
            "planning",
            "Планирование",
            "Успевать главное",
            ("Пройти урок «План на неделю»", "lesson", "MyStudy, 6 минут", 15),
            ("Согласовать план с командой", "confirmed", "Подтвердит руководитель", 25),
            ("Закончить неделю без хвостов", "personal", "Мои задачи", 20),
        ),
        _COMMUNICATION,
        _MENTORING,
    ),
}


def skills_for(position: str) -> tuple[SkillInfo, ...]:
    return SKILLS.get(position, SKILLS[""])
