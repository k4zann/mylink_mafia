from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status

from app.core.deps import CurrentUser, error_responses, require_admin
from app.core.models import User
from app.db import Db
from app.grading import ladders, service
from app.grading.models import Grade, GradeTask, Task
from app.grading.schemas import (
    GradeIn,
    GradeTaskOut,
    GradingTaskOut,
    LadderOut,
    MyGradingOut,
    PlanTaskIn,
    ProgressOut,
    ReturnIn,
    SetGradeIn,
    SubmitIn,
    SummaryOut,
    TaskIn,
)


def get_person(user_id: int, db: Db, reviewer: CurrentUser) -> User:
    """Someone whose progress the signed-in user may review."""
    person = db.get(User, user_id)
    if person is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    service.require_reviewer(db, reviewer, person)
    return person


def get_reviewed_task(task_id: int, db: Db, reviewer: CurrentUser) -> Task:
    task = service.get_task(db, task_id)
    service.require_reviewer(db, reviewer, db.get_one(User, task.user_id))
    return task


def get_grade(grade_id: int, db: Db) -> Grade:
    return ladders.get_grade(db, grade_id)


def get_grade_task(task_id: int, db: Db) -> GradeTask:
    return ladders.get_grade_task(db, task_id)


Person = Annotated[User, Depends(get_person)]
ReviewedTask = Annotated[Task, Depends(get_reviewed_task)]
LadderGrade = Annotated[Grade, Depends(get_grade)]
LadderTask = Annotated[GradeTask, Depends(get_grade_task)]

router = APIRouter(prefix="/grading", tags=["grading"], responses=error_responses(401))
review = error_responses(403, 404)

# --- The signed-in person ---


@router.get("/me", operation_id="myGrading")
def my_grading(db: Db, user: CurrentUser) -> MyGradingOut:
    return service.mine(db, user)


@router.post(
    "/tasks/{task_id}/submit", operation_id="submitTask", responses=error_responses(404, 409, 422)
)
def submit_task(task_id: int, data: SubmitIn, db: Db, user: CurrentUser) -> GradingTaskOut:
    return service.submit(db, user, task_id, data.comment)


# --- The person's team lead, or an admin ---


@router.post(
    "/tasks/{task_id}/approve", operation_id="approveTask", responses=review | error_responses(409)
)
def approve_task(task: ReviewedTask, db: Db) -> GradingTaskOut:
    """Pays the task's links. A task is paid once."""
    return service.approve(db, task)


@router.post(
    "/tasks/{task_id}/return",
    operation_id="returnTask",
    responses=review | error_responses(409, 422),
)
def return_task(task: ReviewedTask, data: ReturnIn, db: Db) -> GradingTaskOut:
    return service.send_back(db, task, data.comment)


@router.put(
    "/tasks/{task_id}", operation_id="editTask", responses=review | error_responses(409, 422)
)
def edit_task(task: ReviewedTask, data: PlanTaskIn, db: Db) -> GradingTaskOut:
    """Only while the task is open."""
    return service.edit_task(db, task, data)


@router.delete(
    "/tasks/{task_id}",
    operation_id="deleteTask",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=review | error_responses(409),
)
def delete_task(task: ReviewedTask, db: Db) -> None:
    """Until the task is approved."""
    service.delete_task(db, task)


@router.get("/people", operation_id="listPeople", responses=error_responses(403))
def list_people(db: Db, user: CurrentUser) -> list[SummaryOut]:
    """People in the teams the user leads; for an admin, everyone in a team."""
    if not service.can_review(db, user):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Недостаточно прав")
    return service.people(db, user)


@router.get("/people/{user_id}", operation_id="personProgress", responses=review)
def person_progress(person: Person, db: Db) -> ProgressOut:
    return service.require_progress(db, person)


@router.post(
    "/people/{user_id}/tasks",
    operation_id="addTask",
    status_code=status.HTTP_201_CREATED,
    responses=review | error_responses(409, 422),
)
def add_task(person: Person, data: PlanTaskIn, db: Db) -> GradingTaskOut:
    return service.add_task(db, person, data)


@router.post(
    "/people/{user_id}/drafts", operation_id="draftTasks", responses=review | error_responses(502)
)
def draft_tasks(person: Person, db: Db) -> list[TaskIn]:
    """Claude's ideas for the person's plan. Nothing is saved or shown to the person."""
    return service.propose(db, person)


@router.post(
    "/people/{user_id}/grade", operation_id="confirmGrade", responses=review | error_responses(409)
)
def confirm_grade(person: Person, db: Db) -> ProgressOut:
    """Moves the person to the next grade and pays them and their team, once."""
    return service.confirm_grade(db, person)


# --- Admins ---

admin = APIRouter(dependencies=[Depends(require_admin)], responses=error_responses(403, 404))


@admin.put("/people/{user_id}/grade", operation_id="setGrade", responses=error_responses(422))
def set_grade(person: Person, data: SetGradeIn, db: Db) -> ProgressOut:
    """Puts the person on any grade of their position. Pays nothing."""
    return service.set_grade(db, person, data.grade_id)


@admin.get("/ladders/{position_id}", operation_id="getLadder")
def get_ladder(position_id: int, db: Db) -> LadderOut:
    return ladders.ladder(db, position_id)


@admin.post(
    "/ladders/{position_id}/grades",
    operation_id="addGrade",
    status_code=status.HTTP_201_CREATED,
    responses=error_responses(409, 422),
)
def add_grade(position_id: int, data: GradeIn, db: Db) -> LadderOut:
    return ladders.add_grade(db, position_id, data.name)


@admin.put("/grades/{grade_id}", operation_id="renameGrade", responses=error_responses(422))
def rename_grade(grade: LadderGrade, data: GradeIn, db: Db) -> LadderOut:
    return ladders.rename_grade(db, grade, data.name)


@admin.delete(
    "/grades/{grade_id}",
    operation_id="deleteGrade",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses(409),
)
def delete_grade(grade: LadderGrade, db: Db) -> None:
    """Only the last grade, while nobody is on it or heading to it."""
    ladders.delete_grade(db, grade)


@admin.post(
    "/grades/{grade_id}/tasks",
    operation_id="addGradeTask",
    status_code=status.HTTP_201_CREATED,
    responses=error_responses(409, 422),
)
def add_grade_task(grade: LadderGrade, data: TaskIn, db: Db) -> GradeTaskOut:
    return ladders.add_task(db, grade, data)


@admin.post(
    "/grades/{grade_id}/drafts",
    operation_id="draftGradeTasks",
    responses=error_responses(409, 502),
)
def draft_grade_tasks(grade: LadderGrade, db: Db) -> list[TaskIn]:
    """Claude's ideas for the grade's tasks. Nothing is saved."""
    return ladders.propose(db, grade)


@admin.put("/grade-tasks/{task_id}", operation_id="editGradeTask", responses=error_responses(422))
def edit_grade_task(task: LadderTask, data: TaskIn, db: Db) -> GradeTaskOut:
    return ladders.edit_task(db, task, data)


@admin.delete(
    "/grade-tasks/{task_id}",
    operation_id="deleteGradeTask",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_grade_task(task: LadderTask, db: Db) -> None:
    ladders.delete_task(db, task)


router.include_router(admin)
