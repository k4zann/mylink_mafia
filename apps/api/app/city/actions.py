"""What an employee can change in the city. Every function here is one transaction."""

from datetime import timedelta

from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.city import catalog, rules
from app.city.clock import city_now, get_state
from app.city.models import (
    Attendance,
    Award,
    CityEmployee,
    CityTask,
    GrowthStep,
    Notification,
    OwnedClothing,
    QuestAnswer,
    Skill,
    StepStatus,
    TeamItem,
    Vote,
    WorkStatus,
)
from app.city.reads import (
    ON_LEAVE,
    QUEST_LINKS,
    City,
    clothes_out,
    get_quest,
    goal_link_key,
    help_key,
    load_city,
    person_links,
    winning_item,
)
from app.city.rules import Arrival, TeamStatus
from app.city.schemas import GoalKey, NotificationOut, QuestKey, ResultOut
from app.city.writes import (
    action,
    advance_award,
    conflict,
    forbidden,
    invalid,
    lock_city,
    not_found,
    notify,
    sentence,
)
from app.core.links import pay
from app.core.models import LinkEntry

HELP_LINKS = 5
ALL_QUESTS_LINKS = 10
ALL_QUESTS_TEAM_LINKS = 20
QUEST_WEEK_LINKS = 20
CONFIRM_DAYS = 7  # how long the lead has to confirm a growth step
ITEMS_PER_LEVEL = 3


def _team_id(employee: CityEmployee) -> int:
    return employee.user.team_id or 0


def _teammates(city: City, employee: CityEmployee) -> list[int]:
    members = city.members(_team_id(employee))
    return [e.user_id for e in members if e.user_id != employee.user_id]


def _newly_ready(
    db: Session, city: City, employee: CityEmployee, ready_before: int, team_id: int
) -> str | None:
    """Tells the team how many links this change made ready to collect."""
    total = load_city(db).ready_links(team_id)
    added = total - ready_before
    if added <= 0:
        return None
    members = [e.user_id for e in city.members(team_id) if e is not employee]
    text = f"Команда может забрать {total} линков"
    notify(db, city.now, members, "links", text, f"/city?team={city.teams[team_id].key}")
    return sentence(
        f"+{added} линков команде", f"Всего можно забрать {total}" if total > added else None
    )


# --- Work ---


@action
def check_in(db: Session, employee: CityEmployee) -> ResultOut:
    city = lock_city(db)
    row = city.attendance[employee.user_id].get(city.today)
    if row and row.check_in:
        return ResultOut(message="Вы уже отметились сегодня")
    ready_before = city.ready_links(_team_id(employee))
    if row is None:
        row = Attendance(user_id=employee.user_id, day=city.today)
        db.add(row)
    row.check_in = city.now
    employee.status = WorkStatus.working
    late = row.expected_at is not None and rules.is_late(
        Arrival(row.expected_at, row.check_in), city.now
    )
    return ResultOut(
        message="Опоздание" if late else "Вовремя",
        detail=_newly_ready(db, city, employee, ready_before, _team_id(employee)),
    )


@action
def check_out(db: Session, employee: CityEmployee) -> ResultOut:
    city = lock_city(db)
    row = city.attendance[employee.user_id].get(city.today)
    if row is None or row.check_in is None:
        raise conflict("Сначала отметьте приход")
    if row.check_out:
        raise conflict("Вы уже отметили уход")
    row.check_out = city.now
    employee.status = WorkStatus.away
    return ResultOut(message="Уход отмечен", detail="Хорошего отдыха!")


@action
def complete_task(db: Session, employee: CityEmployee, task_id: int) -> ResultOut:
    city = lock_city(db)
    task = db.get(CityTask, task_id)
    if task is None or task.user_id != employee.user_id:
        raise not_found("Такой задачи нет")
    if task.completed_at:
        raise conflict("Эта задача уже закрыта")
    ready_before = city.ready_links(_team_id(employee))
    task.completed_at = city.now
    task.completed_by_id = employee.user_id
    confirmed = _confirm_step(db, city, task)
    return ResultOut(
        message="Задача закрыта",
        detail=sentence(
            confirmed, _newly_ready(db, city, employee, ready_before, _team_id(employee))
        ),
    )


# --- The team ---


@action
def collect_goal(db: Session, employee: CityEmployee, key: GoalKey) -> ResultOut:
    city = lock_city(db)
    team_id = _team_id(employee)
    goal = next(g for g in city.goals(team_id) if g.key == key)
    if goal.state == "collected":
        raise conflict("Линки за эту цель уже получены")
    if goal.state != "ready":
        raise conflict("Эта цель ещё не выполнена")
    pay(db, city.now, goal_link_key(key, team_id, city.today), goal.links, team_id=team_id)
    notify(
        db,
        city.now,
        _teammates(city, employee),
        "links",
        f"+{goal.links} линков команде за цель «{goal.title}»",
        f"/city?team={city.teams[team_id].key}",
    )
    return ResultOut(
        message=f"+{goal.links} линков команде",
        detail=f"Цель «{goal.title}» выполнена",
        team_links=goal.links,
    )


@action
def vote(db: Session, employee: CityEmployee, item: str) -> ResultOut:
    city = lock_city(db)
    team_id = _team_id(employee)
    if item not in catalog.SHOP:
        raise invalid("Такого предмета нет в магазине")
    if item in city.items[team_id]:
        raise conflict("Этот предмет у команды уже есть")
    if employee.status in ON_LEAVE:
        raise conflict("Голосовать можно, когда вы вернётесь на работу")
    db.merge(Vote(user_id=employee.user_id, item=item))
    winner = winning_item(load_city(db), team_id)
    return ResultOut(
        message=f"Ваш голос: {catalog.SHOP[item].name}",
        detail=f"Все проголосовали. Победитель: {catalog.SHOP[winner].name}" if winner else None,
    )


@action
def purchase(db: Session, employee: CityEmployee, chosen: str) -> ResultOut:
    city = lock_city(db)
    team_id = _team_id(employee)
    winner = winning_item(city, team_id)
    if winner is None:
        raise conflict("Сначала должны проголосовать все, кто сейчас работает")
    if winner != chosen:  # a vote changed after the person saw the price
        raise conflict(f"Голоса изменились, теперь выбрали: {catalog.SHOP[winner].name}")
    item = catalog.SHOP[winner]
    missing = item.price - city.team_links.get(team_id, 0)
    if missing > 0:
        raise conflict(f"Команде не хватает линков: {missing}")
    pay(db, city.now, f"purchase:{team_id}:{item.key}", -item.price, team_id=team_id)
    db.add(TeamItem(team_id=team_id, item=item.key))
    members = [e.user_id for e in city.members(team_id)]
    db.execute(delete(Vote).where(Vote.user_id.in_(members)))
    team = city.city_teams[team_id]
    detail = None
    if (len(city.items[team_id]) + 1) % ITEMS_PER_LEVEL == 0 and team.level < catalog.MAX_LEVEL:
        team.level += 1
        detail = f"Новый уровень: {catalog.LEVEL_NAMES[team.level]}"
    notify(
        db,
        city.now,
        _teammates(city, employee),
        "purchase",
        f"Новая покупка команды: {item.name}",
        f"/city?team={city.teams[team_id].key}",
    )
    return ResultOut(message=f"{item.name} уже в офисе", detail=detail, team_links=-item.price)


@action
def help_team(db: Session, employee: CityEmployee, team_id: int) -> ResultOut:
    city = lock_city(db)
    own_id = _team_id(employee)
    if team_id not in city.teams:
        raise not_found("Такой команды нет")
    if team_id == own_id:
        raise forbidden("Помогать можно только другой команде")
    key = help_key(employee.user_id, city.today)
    if db.scalar(select(LinkEntry.id).where(LinkEntry.key == f"{key}:helper")):
        raise conflict("Сегодня вы уже помогли. Возвращайтесь завтра")
    if city.status(team_id) != TeamStatus.red:
        raise conflict("Этой команде сейчас не нужна помощь")
    task = db.scalar(
        select(CityTask)
        .where(
            CityTask.user_id.in_([e.user_id for e in city.members(team_id)]),
            CityTask.completed_at.is_(None),
            CityTask.due < city.today,
            CityTask.step_key.is_(None),  # only the lead can confirm a growth step
        )
        .order_by(CityTask.due, CityTask.id)
        .limit(1)
    )
    if task is None:
        raise conflict("У команды нет задач, которые можно взять")
    ready_before = city.ready_links(team_id)
    task.completed_at = city.now
    task.completed_by_id = employee.user_id
    _newly_ready(db, city, employee, ready_before, team_id)  # only their members are told
    pay(db, city.now, f"{key}:helper", HELP_LINKS, team_id=own_id)
    pay(db, city.now, f"{key}:helped", HELP_LINKS, team_id=team_id)
    award = advance_award(city, "best_cooperation", team_id=own_id)
    own, other = city.teams[own_id], city.teams[team_id]
    notify(
        db,
        city.now,
        [task.user_id],
        "help",
        f"Команда {own.name} помогла вам с задачей «{task.title}»",
        "/home",
    )
    return ResultOut(
        message=f"Вы помогли команде {other.name}",
        detail=sentence(f"+{HELP_LINKS} линков каждой команде", award),
        team_links=HELP_LINKS,
    )


# --- Quests ---


@action
def answer_quest(db: Session, employee: CityEmployee, key: QuestKey, option: int) -> ResultOut:
    city = lock_city(db)
    user_id, team_id, today = employee.user_id, _team_id(employee), city.today
    quest, colleague_id = get_quest(city, employee, key)
    if option >= len(quest.options):
        raise invalid("Такого варианта нет")
    if db.get(QuestAnswer, (user_id, today, key)):
        raise conflict("Вы уже прошли это задание сегодня")
    db.add(QuestAnswer(user_id=user_id, day=today, quest=key, answer=option))
    links = pay(db, city.now, f"quest:{user_id}:{today}:{key}", QUEST_LINKS, user_id=user_id)
    team_links = 0
    week = rules.workweek(today)
    days = db.scalars(
        select(QuestAnswer.day)
        .where(QuestAnswer.user_id == user_id, QuestAnswer.day.in_(week))
        .group_by(QuestAnswer.day)
        .having(func.count() == len(QuestKey))
    ).all()
    message = f"+{links} линков"
    if today in days:
        prefix = f"quests:{user_id}:{today}"
        links += pay(db, city.now, f"{prefix}:person", ALL_QUESTS_LINKS, user_id=user_id)
        team_links = pay(db, city.now, f"{prefix}:team", ALL_QUESTS_TEAM_LINKS, team_id=team_id)
        message = f"Все задания дня: +{links} линков вам и +{team_links} команде"
        if len(days) == len(week):
            week_key = f"quest-week:{user_id}:{rules.week_key(today)}"
            links += pay(db, city.now, week_key, QUEST_WEEK_LINKS, user_id=user_id)
            message = f"Вся неделя пройдена: +{links} линков вам и +{team_links} команде"
    if colleague_id:
        notify(
            db,
            city.now,
            [colleague_id],
            "coffee",
            f"{employee.user.name} зовёт вас на кофе: {quest.options[option].lower()}",
            f"/city?team={city.teams[team_id].key}",
        )
    return ResultOut(message=message, detail=quest.explanation, links=links, team_links=team_links)


# --- Growth ---


@action
def complete_step(db: Session, employee: CityEmployee, step_key: str) -> ResultOut:
    city = lock_city(db)
    found = _find_step(employee, step_key)
    if found is None:
        raise not_found("Такого шага нет")
    skill, step = found
    started = db.get(GrowthStep, (employee.user_id, step.key))
    if started:
        raise conflict(
            "Этот шаг уже ждёт подтверждения"
            if started.status == StepStatus.waiting
            else "Этот шаг уже пройден"
        )
    lead_id = city.teams[_team_id(employee)].lead_id
    lead = city.employees.get(lead_id) if lead_id else None
    if step.kind != "confirmed" or lead is None or lead is employee:
        return _finish_step(db, city, employee, skill, step)

    db.add(GrowthStep(user_id=employee.user_id, key=step.key, status=StepStatus.waiting))
    db.add(
        CityTask(
            user_id=lead.user_id,
            title=f"Подтвердить шаг «{step.title}»",
            kind="Рост",
            detail=f"Коллега: {employee.user.name}",
            action="Подтвердить",
            due=city.today + timedelta(days=CONFIRM_DAYS),
            step_user_id=employee.user_id,
            step_key=step.key,
        )
    )
    text = f"{employee.user.name} просит подтвердить шаг «{step.title}»"
    notify(db, city.now, [lead.user_id], "growth", text, "/home")
    return ResultOut(
        message="Отправлено на подтверждение",
        detail=f"Подтвердит {lead.user.name}. Тогда вы получите {step.experience} опыта",
    )


def _find_step(
    employee: CityEmployee, step_key: str
) -> tuple[catalog.SkillInfo, catalog.Step] | None:
    for skill in catalog.skills_for(employee.user.position.name):
        for step in skill.steps:
            if step.key == step_key:
                return skill, step
    return None


def _finish_step(
    db: Session,
    city: City,
    employee: CityEmployee,
    skill: catalog.SkillInfo,
    step: catalog.Step,
) -> ResultOut:
    """Marks the step done and gives its experience."""
    row = db.get(Skill, (employee.user_id, skill.key))
    if row is None:
        row = Skill(user_id=employee.user_id, key=skill.key, experience=0)
        db.add(row)
    old_level = row.experience // rules.LEVEL_EXPERIENCE
    row.experience += step.experience
    employee.experience += rules.personal_experience(step.experience)
    city.city_teams[_team_id(employee)].learned += 1
    db.merge(GrowthStep(user_id=employee.user_id, key=step.key, status=StepStatus.done))
    db.flush()

    level = row.experience // rules.LEVEL_EXPERIENCE
    if level > old_level:
        # The steps open again for the next level. One that waits for the lead stays, because
        # its task still exists.
        db.execute(
            delete(GrowthStep).where(
                GrowthStep.user_id == employee.user_id,
                GrowthStep.key.in_([s.key for s in skill.steps]),
                GrowthStep.status == StepStatus.done,
            )
        )
    award = None
    if step.kind == "lesson":
        award = advance_award(city, "learning_master", user_id=employee.user_id)
    return ResultOut(
        message=f"{skill.name}: +{step.experience} опыта",
        detail=sentence(f"Новый уровень навыка: {level}" if level > old_level else None, award),
        experience=step.experience,
    )


def _confirm_step(db: Session, city: City, task: CityTask) -> str | None:
    """When the task confirms someone's growth step, finishes that step."""
    if task.step_key is None or task.step_user_id is None:
        return None
    person = city.employees[task.step_user_id]
    found = _find_step(person, task.step_key)
    if found is None:
        return None
    result = _finish_step(db, city, person, *found)
    text = sentence(f"Шаг «{found[1].title}» подтверждён", result.message, result.detail)
    notify(db, city.now, [person.user_id], "growth", text or "", "/city/growth")
    return f"Шаг подтверждён, {person.user.name} получает опыт"


@action
def collect_award(db: Session, employee: CityEmployee, award_id: int) -> ResultOut:
    city = lock_city(db)
    award = db.get(Award, award_id)
    if award is None or award.user_id not in (None, employee.user_id):
        raise not_found("Такой награды нет")
    info = catalog.AWARDS[award.key]
    if award.collected_at:
        raise conflict("Эта награда уже получена")
    if award.progress < info.goal:
        raise conflict("Эта награда ещё не готова")
    award.collected_at = city.now
    if award.team_id:
        team = city.city_teams[award.team_id]
        if award.key == "project_done":
            team.level = catalog.MAX_LEVEL
        elif award.key == "best_idea":
            team.level = max(team.level, 2)
    if award.user_id is None:
        receivers = city.members(award.team_id) if award.team_id else city.employees.values()
        owner = f"Команда {city.teams[award.team_id].name}" if award.team_id else "Компания"
        notify(
            db,
            city.now,
            [e.user_id for e in receivers if e is not employee],
            "award",
            f"{owner} получает награду «{info.name}»",
            "/city/achievements",
        )
    return ResultOut(message=f"Награда «{info.name}» получена", detail=info.reason)


# --- Look and privacy ---


@action
def buy_clothing(db: Session, employee: CityEmployee, item: str) -> ResultOut:
    city = lock_city(db)
    clothing = next((c for c in clothes_out(db, city, employee) if c.key == item), None)
    if clothing is None:
        raise not_found("Такой вещи нет")
    if clothing.owned:
        raise conflict("Эта вещь у вас уже есть")
    if clothing.locked_by:
        raise conflict(f"Эту вещь нельзя купить. {clothing.locked_by}")
    missing = clothing.price - person_links(db, employee.user_id)
    if missing > 0:
        raise conflict(f"Вам не хватает линков: {missing}")
    key = f"clothes:{employee.user_id}:{item}"
    links = pay(db, city.now, key, -clothing.price, user_id=employee.user_id)
    db.add(OwnedClothing(user_id=employee.user_id, item=item))
    setattr(employee, clothing.slot, item)
    return ResultOut(message=f"{clothing.name}: куплено и надето", links=links)


@action
def wear(db: Session, employee: CityEmployee, item: str) -> ResultOut:
    city = lock_city(db)
    clothing = next((c for c in clothes_out(db, city, employee) if c.key == item), None)
    if clothing is None:
        raise invalid("Такой вещи нет")
    if not clothing.owned:
        raise conflict("Этой вещи у вас пока нет")
    setattr(employee, clothing.slot, item)
    return ResultOut(message="Образ обновлён", detail=clothing.name)


@action
def share_status(db: Session, employee: CityEmployee, shares: bool) -> ResultOut:
    lock_city(db)
    employee.shares_status = shares
    return ResultOut(message="Коллеги видят ваш статус" if shares else "Ваш статус скрыт от коллег")


# --- Notifications ---


def list_notifications(db: Session, user_id: int) -> list[NotificationOut]:
    rows = db.scalars(
        select(Notification)
        .where(Notification.user_id == user_id)
        .order_by(Notification.created_at.desc(), Notification.id.desc())
        .limit(30)
    )
    return [
        NotificationOut(
            id=row.id,
            kind=row.kind,
            text=row.text,
            href=row.href,
            created_at=row.created_at,
            read=row.read_at is not None,
        )
        for row in rows
    ]


@action
def read_notifications(db: Session, user_id: int) -> ResultOut:
    if db.get(CityEmployee, user_id):
        db.execute(
            update(Notification)
            .where(Notification.user_id == user_id, Notification.read_at.is_(None))
            .values(read_at=city_now(get_state(db)))
        )
    return ResultOut(message="Всё прочитано")
