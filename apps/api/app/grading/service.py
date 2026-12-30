"""Personal plans: progress, tasks, reviews and grades. Ladders are in `ladders`."""

from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.links import pay
from app.core.models import LinkEntry, Role, Team, User
from app.grading import drafts
from app.grading.models import Grade, GradeTask, Size, Task, TaskStatus, UserGrade
from app.grading.schemas import (
    GradeOut,
    GradingPersonOut,
    GradingTaskOut,
    MyGradingOut,
    PlanTaskIn,
    ProgressOut,
    SummaryOut,
    TaskIn,
)

LINKS = {Size.small: 5, Size.medium: 10, Size.large: 20}
GRADE_LINKS = 50  # to the person, and the same to their team
NO_TEAM = "Грейды доступны участникам команд"
NO_LADDER = "Для этой должности пока нет грейдов"
CLAUDE_FAILED = "Claude не ответил. Добавьте задачу вручную."


def conflict(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_409_CONFLICT, detail)


def not_found(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, detail)


# --- Who may review ---


def _led_teams(db: Session, user: User) -> list[int]:
    return list(db.scalars(select(Team.id).where(Team.lead_id == user.id)))


def can_review(db: Session, user: User) -> bool:
    return user.role == Role.admin or bool(_led_teams(db, user))


def require_reviewer(db: Session, reviewer: User, person: User) -> None:
    """The person's team lead or an admin, and never the person themselves."""
    allowed = reviewer.role == Role.admin or (
        person.team_id is not None and person.team_id in _led_teams(db, reviewer)
    )
    if reviewer.id == person.id or person.team_id is None or not allowed:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Недостаточно прав")


# --- Progress ---


def next_grade(db: Session, grade: Grade) -> Grade | None:
    return db.scalar(
        select(Grade).where(Grade.position_id == grade.position_id, Grade.rank == grade.rank + 1)
    )


def _copy_plan(db: Session, user_id: int, grade: Grade | None) -> None:
    """Copies the ladder's tasks for the grade, except those the person already has."""
    if grade is None:
        return
    has = set(
        db.scalars(select(Task.title).where(Task.user_id == user_id, Task.grade_id == grade.id))
    )
    for plan in db.scalars(
        select(GradeTask).where(GradeTask.grade_id == grade.id).order_by(GradeTask.id)
    ):
        if plan.title not in has:
            db.add(
                Task(
                    user_id=user_id,
                    grade_id=grade.id,
                    title=plan.title,
                    description=plan.description,
                    type=plan.type,
                    size=plan.size,
                )
            )


def _grade_of(db: Session, user: User) -> Grade | None:
    """The user's grade. The first call puts them on the lowest grade of their position."""
    state = db.get(UserGrade, user.id)
    if state is not None:
        return db.get_one(Grade, state.grade_id)
    lowest = db.scalar(
        select(Grade).where(Grade.position_id == user.position_id).order_by(Grade.rank).limit(1)
    )
    if lowest is None:
        return None
    started = db.execute(
        insert(UserGrade)
        .values(user_id=user.id, grade_id=lowest.id)
        .on_conflict_do_nothing()
        .returning(UserGrade.user_id)
    ).first()
    if started:  # not a parallel request: that one copies the plan
        _copy_plan(db, user.id, next_grade(db, lowest))
    db.commit()
    return lowest


def _task_out(task: Task) -> GradingTaskOut:
    return GradingTaskOut(
        id=task.id,
        title=task.title,
        description=task.description,
        type=task.type,
        size=task.size,
        links=LINKS[task.size],
        status=task.status,
        required=task.grade_id is not None,
        comment=task.comment,
        review_comment=task.review_comment,
    )


def progress(db: Session, user: User) -> ProgressOut | None:
    """Nothing for a user without a team or whose position has no ladder."""
    team = db.get(Team, user.team_id) if user.team_id else None
    grade = _grade_of(db, user) if team else None
    if team is None or grade is None:
        return None
    following = next_grade(db, grade)
    # Required tasks of other grades are left out; their links stay paid.
    wanted = Task.grade_id.is_(None)
    if following is not None:
        wanted |= Task.grade_id == following.id
    tasks = db.scalars(select(Task).where(Task.user_id == user.id, wanted).order_by(Task.id)).all()
    required = [task for task in tasks if task.grade_id is not None]
    done = sum(task.status == TaskStatus.approved for task in required)
    earned = db.scalar(
        select(func.sum(LinkEntry.amount)).where(
            LinkEntry.user_id == user.id, LinkEntry.key.startswith("grading:")
        )
    )
    return ProgressOut(
        user=GradingPersonOut(
            id=user.id,
            name=user.name,
            position=user.position.name,
            position_id=user.position_id,
            team=team.name,
        ),
        grade=GradeOut.model_validate(grade),
        next_grade=GradeOut.model_validate(following) if following else None,
        required_done=done,
        required_total=len(required),
        ready=following is not None and 0 < len(required) == done,
        waiting=sum(task.status == TaskStatus.submitted for task in tasks),
        tasks=[_task_out(task) for task in tasks],
        earned=earned or 0,
    )


def require_progress(db: Session, user: User) -> ProgressOut:
    found = progress(db, user)
    if found is None:
        raise not_found(NO_LADDER if user.team_id else NO_TEAM)
    return found


def mine(db: Session, user: User) -> MyGradingOut:
    found = progress(db, user)
    note = None if found else NO_LADDER if user.team_id else NO_TEAM
    return MyGradingOut(progress=found, note=note, can_review=can_review(db, user))


def people(db: Session, reviewer: User) -> list[SummaryOut]:
    """Everyone the reviewer may review and whose position has a ladder."""
    query = select(User).where(User.id != reviewer.id).order_by(User.name, User.id)
    if reviewer.role == Role.admin:
        query = query.where(User.team_id.is_not(None))
    else:
        query = query.where(User.team_id.in_(_led_teams(db, reviewer)))
    found = [progress(db, user) for user in db.scalars(query).all()]
    return [SummaryOut(**dict(item)) for item in found if item is not None]


# --- Doing a task ---


def get_task(db: Session, task_id: int) -> Task:
    task = db.get(Task, task_id)
    if task is None:
        raise not_found("Задача не найдена")
    return task


def _move(db: Session, task: Task, expected: TaskStatus, **values: object) -> None:
    """Changes the task only if it still has the expected status, so two requests cannot both."""
    moved = db.execute(
        update(Task)
        .where(Task.id == task.id, Task.status == expected)
        .values(**values)
        .returning(Task.id)
    ).first()
    if moved is None:
        db.rollback()
        raise conflict(
            "Задача уже отправлена или принята"
            if expected == TaskStatus.open
            else "Задача не ждёт проверки"
        )


def submit(db: Session, user: User, task_id: int, comment: str) -> GradingTaskOut:
    task = get_task(db, task_id)
    if task.user_id != user.id:
        raise not_found("Задача не найдена")
    _move(db, task, TaskStatus.open, status=TaskStatus.submitted, comment=comment)
    db.commit()
    return _task_out(task)


def approve(db: Session, task: Task) -> GradingTaskOut:
    _move(db, task, TaskStatus.submitted, status=TaskStatus.approved)
    pay(db, datetime.now(UTC), f"grading:task:{task.id}", LINKS[task.size], user_id=task.user_id)
    try:
        db.commit()
    except IntegrityError:  # the ledger key: the last defence against paying twice
        db.rollback()
        raise conflict("Задача уже принята") from None
    return _task_out(task)


def send_back(db: Session, task: Task, comment: str) -> GradingTaskOut:
    _move(db, task, TaskStatus.submitted, status=TaskStatus.open, review_comment=comment)
    db.commit()
    return _task_out(task)


# --- Changing a plan ---


def _target(now: ProgressOut, required: bool) -> int | None:
    """The grade a required task leads to."""
    if not required:
        return None
    if now.next_grade is None:
        raise conflict("На максимальном грейде задачи только дополнительные")
    return now.next_grade.id


def add_task(db: Session, person: User, data: PlanTaskIn) -> GradingTaskOut:
    grade_id = _target(require_progress(db, person), data.required)
    task = Task(user_id=person.id, grade_id=grade_id, **data.model_dump(exclude={"required"}))
    db.add(task)
    db.commit()
    return _task_out(task)


def edit_task(db: Session, task: Task, data: PlanTaskIn) -> GradingTaskOut:
    person = db.get_one(User, task.user_id)
    grade_id = _target(require_progress(db, person), data.required)
    changed = db.execute(
        update(Task)
        .where(Task.id == task.id, Task.status == TaskStatus.open)
        .values(grade_id=grade_id, **data.model_dump(exclude={"required"}))
        .returning(Task.id)
    ).first()
    if changed is None:
        db.rollback()
        raise conflict("Изменить можно только открытую задачу")
    db.commit()
    return _task_out(task)


def delete_task(db: Session, task: Task) -> None:
    removed = db.execute(
        delete(Task)
        .where(Task.id == task.id, Task.status != TaskStatus.approved)
        .returning(Task.id)
    ).first()
    if removed is None:
        db.rollback()
        raise conflict("Принятую задачу нельзя удалить")
    db.commit()


def propose(db: Session, person: User) -> list[TaskIn]:
    now = require_progress(db, person)
    try:
        return drafts.for_person(
            now.user.position,
            now.grade.name,
            now.next_grade.name if now.next_grade else None,
            [task.title for task in now.tasks],
        )
    except drafts.ClaudeError as error:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, CLAUDE_FAILED) from error


# --- Grades ---


def _pay_once(db: Session, key: str, **owner: int) -> None:
    """A grade reached a second time, after an admin moved the person back, pays nothing."""
    if db.scalar(select(LinkEntry.id).where(LinkEntry.key == key)) is None:
        pay(db, datetime.now(UTC), key, GRADE_LINKS, **owner)


def confirm_grade(db: Session, person: User) -> ProgressOut:
    now = require_progress(db, person)
    if now.next_grade is None:
        raise conflict("Это максимальный грейд")
    if not now.ready:
        raise conflict("Не все обязательные задачи приняты")
    moved = db.execute(
        update(UserGrade)
        .where(UserGrade.user_id == person.id, UserGrade.grade_id == now.grade.id)
        .values(grade_id=now.next_grade.id)
        .returning(UserGrade.user_id)
    ).first()
    if moved is None:  # a parallel request confirmed it first
        db.rollback()
        raise conflict("Грейд уже подтверждён")
    key = f"grading:grade:{person.id}:{now.next_grade.id}"
    _pay_once(db, f"{key}:person", user_id=person.id)
    if person.team_id is not None:
        _pay_once(db, f"{key}:team", team_id=person.team_id)
    _copy_plan(db, person.id, next_grade(db, db.get_one(Grade, now.next_grade.id)))
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise conflict("Грейд уже подтверждён") from None
    return require_progress(db, person)


def set_grade(db: Session, person: User, grade_id: int) -> ProgressOut:
    """An admin's direct choice. Pays nothing; unapproved required tasks are replaced."""
    require_progress(db, person)  # starts the person if they never opened their progress
    grade = db.get(Grade, grade_id)
    if grade is None or grade.position_id != person.position_id:
        raise not_found("Грейд не найден")
    db.execute(update(UserGrade).where(UserGrade.user_id == person.id).values(grade_id=grade.id))
    db.execute(
        delete(Task).where(
            Task.user_id == person.id,
            Task.grade_id.is_not(None),
            Task.status != TaskStatus.approved,
        )
    )
    _copy_plan(db, person.id, next_grade(db, grade))
    db.commit()
    return require_progress(db, person)
