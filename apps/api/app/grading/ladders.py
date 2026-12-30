"""Ladders: a position's grades and the tasks each one asks for. Edited by admins.

An edit changes nobody's current plan. It is copied when someone next heads to the grade.
"""

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.models import Position
from app.grading import drafts
from app.grading.models import Grade, GradeTask, Task, UserGrade
from app.grading.schemas import GradeTaskOut, LadderGradeOut, LadderOut, TaskIn
from app.grading.service import CLAUDE_FAILED, LINKS, conflict, not_found


def _grades(db: Session, position_id: int) -> list[Grade]:
    return list(
        db.scalars(select(Grade).where(Grade.position_id == position_id).order_by(Grade.rank))
    )


def _in_use(db: Session, grades: list[Grade]) -> bool:
    """Someone is on the last grade or heading to it."""
    last_two = [grade.id for grade in grades[-2:]]
    return (
        db.scalar(select(UserGrade.user_id).where(UserGrade.grade_id.in_(last_two)).limit(1))
        is not None
    )


def ladder(db: Session, position_id: int) -> LadderOut:
    position = db.get(Position, position_id)
    if position is None:
        raise not_found("Должность не найдена")
    grades = _grades(db, position_id)
    tasks: dict[int, list[GradeTaskOut]] = {grade.id: [] for grade in grades}
    for task in db.scalars(
        select(GradeTask).where(GradeTask.grade_id.in_(tasks)).order_by(GradeTask.id)
    ):
        tasks[task.grade_id].append(_task_out(task))
    free = not _in_use(db, grades)
    return LadderOut(
        position_id=position.id,
        position=position.name,
        grades=[
            LadderGradeOut(
                id=grade.id,
                name=grade.name,
                tasks=tasks[grade.id],
                can_delete=free and grade is grades[-1],
            )
            for grade in grades
        ],
    )


def _task_out(task: GradeTask) -> GradeTaskOut:
    return GradeTaskOut(
        id=task.id,
        title=task.title,
        description=task.description,
        type=task.type,
        size=task.size,
        links=LINKS[task.size],
    )


def get_grade(db: Session, grade_id: int) -> Grade:
    grade = db.get(Grade, grade_id)
    if grade is None:
        raise not_found("Грейд не найден")
    return grade


def get_grade_task(db: Session, task_id: int) -> GradeTask:
    task = db.get(GradeTask, task_id)
    if task is None:
        raise not_found("Задача не найдена")
    return task


def add_grade(db: Session, position_id: int, name: str) -> LadderOut:
    """Adds a grade at the end."""
    if db.get(Position, position_id) is None:
        raise not_found("Должность не найдена")
    top = db.scalar(select(func.max(Grade.rank)).where(Grade.position_id == position_id))
    db.add(Grade(position_id=position_id, rank=0 if top is None else top + 1, name=name))
    try:
        db.commit()
    except IntegrityError:  # two admins added a grade at the same moment
        db.rollback()
        raise conflict("Лестница изменилась. Обновите страницу") from None
    return ladder(db, position_id)


def rename_grade(db: Session, grade: Grade, name: str) -> LadderOut:
    grade.name = name
    db.commit()
    return ladder(db, grade.position_id)


def delete_grade(db: Session, grade: Grade) -> None:
    grades = _grades(db, grade.position_id)
    if grade.id != grades[-1].id:
        raise conflict("Удалить можно только последний грейд")
    if _in_use(db, grades):
        raise conflict("На этом грейде или на пути к нему есть сотрудники")
    # Left by people an admin moved away: the tasks stay theirs, as extras.
    db.execute(update(Task).where(Task.grade_id == grade.id).values(grade_id=None))
    db.execute(delete(GradeTask).where(GradeTask.grade_id == grade.id))
    db.delete(grade)
    db.commit()


def add_task(db: Session, grade: Grade, data: TaskIn) -> GradeTaskOut:
    if grade.rank == 0:
        raise conflict("С первого грейда начинают: у него нет задач")
    task = GradeTask(grade_id=grade.id, **data.model_dump())
    db.add(task)
    db.commit()
    return _task_out(task)


def edit_task(db: Session, task: GradeTask, data: TaskIn) -> GradeTaskOut:
    for field, value in data.model_dump().items():
        setattr(task, field, value)
    db.commit()
    return _task_out(task)


def delete_task(db: Session, task: GradeTask) -> None:
    db.delete(task)
    db.commit()


def propose(db: Session, grade: Grade) -> list[TaskIn]:
    grades = _grades(db, grade.position_id)
    if grade.rank == 0:
        raise conflict("С первого грейда начинают: у него нет задач")
    previous = next(item for item in grades if item.rank == grade.rank - 1)
    titles = db.scalars(select(GradeTask.title).where(GradeTask.grade_id == grade.id)).all()
    try:
        return drafts.for_grade(
            db.get_one(Position, grade.position_id).name, grade.name, previous.name, list(titles)
        )
    except drafts.ClaudeError as error:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, CLAUDE_FAILED) from error
