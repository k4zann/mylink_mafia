"""The fixed lists of MyCity: shop, clothes, awards, quests and skills."""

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


ALIYA, ASEL = "aliya@example.com", "asel@example.com"

# Sample accounts for local development only. No other invented colleague can sign in.
PASSWORDS = {ALIYA: "aliya-dev-only", ASEL: "asel-dev-only"}

ClothingSlot = Literal["outfit", "accessory", "color"]


class Clothing(NamedTuple):
    key: str
    slot: ClothingSlot
    name: str
    price: int = 0
    award: str | None = None  # opened by collecting this award
    skill: tuple[str, int] | None = None  # opened by this skill level


CLOTHES = {
    item.key: item
    for item in (
        Clothing("tshirt", "outfit", "Футболка"),
        Clothing("hoodie", "outfit", "Худи", price=20),
        Clothing("dress", "outfit", "Платье", price=25),
        Clothing("suit", "outfit", "Костюм", price=35),
        Clothing("vest", "outfit", "Жилет", award="year_together"),
        Clothing("hero", "outfit", "Костюм героя", award="project_hero"),
        Clothing("none", "accessory", "Без аксессуара"),
        Clothing("cap", "accessory", "Кепка", price=10),
        Clothing("headphones", "accessory", "Наушники", price=15),
        Clothing("glasses", "accessory", "Очки", skill=("research", 3)),
        Clothing("medal", "accessory", "Медаль", award="year_together"),
        Clothing("graduation_cap", "accessory", "Шапочка выпускника", award="learning_master"),
        Clothing("blue", "color", "Синий"),
        Clothing("green", "color", "Зелёный"),
        Clothing("coral", "color", "Коралловый"),
        Clothing("purple", "color", "Фиолетовый"),
        Clothing("yellow", "color", "Жёлтый"),
    )
}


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
            "Гирлянды и сцена",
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
            "Арт-объект «Вместе»",
            "Команда четыре раза помогла соседям.",
            goal=4,
        ),
        AwardInfo("first_day", "personal", "Первый день", "Бейдж", "Вы вышли на работу."),
        AwardInfo(
            "year_together",
            "personal",
            "Год вместе",
            "Медаль и жилет",
            "Вы работаете в компании уже год.",
        ),
        AwardInfo(
            "learning_master",
            "personal",
            "Мастер обучения",
            "Шапочка выпускника",
            "Вы закончили пять уроков.",
            goal=5,
        ),
        AwardInfo(
            "project_hero",
            "personal",
            "Герой проекта",
            "Костюм героя",
            "Вы помогли запустить три проекта.",
            goal=3,
        ),
    )
}


class Quest(NamedTuple):
    title: str
    text: str
    options: tuple[str, ...]
    explanation: str


COFFEE_OPTIONS = ("Сейчас, на 10 минут", "Сегодня после обеда", "Завтра утром")

QUESTIONS = (
    Quest(
        "Вопрос дня",
        "Коллега в чате просит срочно прислать код из SMS. Что сделать?",
        ("Прислать, раз срочно", "Позвонить ему и уточнить", "Прислать половину кода"),
        "Лучше позвонить. Код из SMS не просят даже свои: так часто пишут мошенники.",
    ),
    Quest(
        "Вопрос дня",
        "Вы заметили ошибку в чужом документе. С чего начать?",
        ("Написать автору лично", "Написать в общий чат", "Исправить молча"),
        "Лучше написать автору: он узнает об ошибке первым и сам решит, как её исправить.",
    ),
)

# By position name; ROLE_QUESTS[""] is for everyone else.
ROLE_QUESTS: dict[str, tuple[Quest, ...]] = {
    "Продуктовый дизайнер": (
        Quest(
            "Дать отзыв на макет",
            "Илья просит выбрать подпись для кнопки в карточке отпуска.",
            ("Подписать", "Отправить", "Продолжить"),
            "Спасибо! «Подписать» точнее всего говорит, что произойдёт после нажатия.",
        ),
        Quest(
            "Выбрать иконку",
            "Команда выбирает иконку для раздела «Мой график».",
            ("Календарь", "Часы", "Список"),
            "Спасибо! Календарь большинство людей узнаёт быстрее всего.",
        ),
    ),
    "Менеджер продукта": (
        Quest(
            "Выбрать приоритет",
            "Что команде взять первым на следующей неделе?",
            ("Ошибку входа", "Новый экран", "Обновление цветов"),
            "Спасибо! Ошибка входа мешает всем, поэтому обычно её берут первой.",
        ),
        Quest(
            "Уточнить задачу",
            "Чего не хватает в задаче «Сделать красиво»?",
            ("Критерия готовности", "Срока", "Исполнителя"),
            "Спасибо! Без критерия готовности никто не поймёт, что задача закончена.",
        ),
    ),
    "": (
        Quest(
            "Полезная привычка",
            "Что поможет завтра быстрее начать день?",
            ("Записать план с вечера", "Разобрать почту", "Прийти пораньше"),
            "Спасибо! План с вечера помогает сразу взяться за главное.",
        ),
    ),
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


def role_quests_for(position: str) -> tuple[Quest, ...]:
    return ROLE_QUESTS.get(position, ROLE_QUESTS[""])
