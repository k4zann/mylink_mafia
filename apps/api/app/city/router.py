from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status

from app.city import actions, characters, demo, reads
from app.city.models import CityEmployee
from app.city.schemas import (
    AnswerIn,
    AppearanceIn,
    CharacterIn,
    CityOut,
    DemoAction,
    DemoTeamIn,
    GoalKey,
    LookIn,
    MeOut,
    NotificationOut,
    QuestKey,
    ResultOut,
    SharingIn,
    TeamDetailsOut,
    VoteIn,
)
from app.core.deps import CurrentUser, error_responses
from app.db import Db

Id = Annotated[int, Path(ge=1, le=2**31 - 1)]  # what the database's integer can hold


def get_employee(db: Db, user: CurrentUser) -> CityEmployee:
    employee = db.get(CityEmployee, user.id)
    if employee is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Это могут делать только жители города")
    return employee


Employee = Annotated[CityEmployee, Depends(get_employee)]

router = APIRouter(prefix="/city", tags=["city"], responses=error_responses(401, 404))
ACTION_ERRORS = error_responses(403, 409, 422)


@router.get("", operation_id="getCity")
def get_city(db: Db, user: CurrentUser) -> CityOut:
    return reads.get_city(db, user.id)


@router.get("/me", operation_id="getCityMe")
def get_me(db: Db, user: CurrentUser) -> MeOut | None:
    """Everything only the user may see. Null for users who do not live in the city."""
    return reads.get_me(db, user.id)


@router.post("/me", operation_id="createCharacter", responses=ACTION_ERRORS)
def create_character(data: CharacterIn, db: Db, user: CurrentUser) -> ResultOut:
    """For users who do not live in the city yet."""
    return characters.create(db, user, data)


@router.put("/me/appearance", operation_id="changeAppearance", responses=ACTION_ERRORS)
def change_appearance(data: AppearanceIn, db: Db, employee: Employee) -> ResultOut:
    return characters.change_appearance(db, employee, data)


@router.get("/teams/{team_id}", operation_id="getCityTeam")
def get_team(team_id: Id, db: Db, user: CurrentUser) -> TeamDetailsOut:
    team = reads.get_team(db, team_id, user.id)
    if team is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Такой команды нет")
    return team


@router.post("/check-in", operation_id="checkIn", responses=ACTION_ERRORS)
def check_in(db: Db, employee: Employee) -> ResultOut:
    return actions.check_in(db, employee)


@router.post("/check-out", operation_id="checkOut", responses=ACTION_ERRORS)
def check_out(db: Db, employee: Employee) -> ResultOut:
    return actions.check_out(db, employee)


@router.post("/tasks/{task_id}/complete", operation_id="completeCityTask", responses=ACTION_ERRORS)
def complete_task(task_id: Id, db: Db, employee: Employee) -> ResultOut:
    return actions.complete_task(db, employee, task_id)


@router.post("/goals/{goal}/collect", operation_id="collectGoal", responses=ACTION_ERRORS)
def collect_goal(goal: GoalKey, db: Db, employee: Employee) -> ResultOut:
    return actions.collect_goal(db, employee, goal)


@router.put("/vote", operation_id="voteForItem", responses=ACTION_ERRORS)
def vote(data: VoteIn, db: Db, employee: Employee) -> ResultOut:
    return actions.vote(db, employee, data.item)


@router.post("/shop/{item}/buy", operation_id="buyTeamItem", responses=ACTION_ERRORS)
def purchase(item: str, db: Db, employee: Employee) -> ResultOut:
    return actions.purchase(db, employee, item)


@router.post("/teams/{team_id}/help", operation_id="helpTeam", responses=ACTION_ERRORS)
def help_team(team_id: Id, db: Db, employee: Employee) -> ResultOut:
    return actions.help_team(db, employee, team_id)


@router.post("/quests/{quest}/answer", operation_id="answerQuest", responses=ACTION_ERRORS)
def answer_quest(quest: QuestKey, data: AnswerIn, db: Db, employee: Employee) -> ResultOut:
    return actions.answer_quest(db, employee, quest, data.option)


@router.post("/steps/{step_key}/complete", operation_id="completeStep", responses=ACTION_ERRORS)
def complete_step(step_key: str, db: Db, employee: Employee) -> ResultOut:
    return actions.complete_step(db, employee, step_key)


@router.post("/awards/{award_id}/collect", operation_id="collectAward", responses=ACTION_ERRORS)
def collect_award(award_id: Id, db: Db, employee: Employee) -> ResultOut:
    return actions.collect_award(db, employee, award_id)


@router.post("/clothes/{item}/buy", operation_id="buyClothing", responses=ACTION_ERRORS)
def buy_clothing(item: str, db: Db, employee: Employee) -> ResultOut:
    """Buys the item and puts it on."""
    return actions.buy_clothing(db, employee, item)


@router.put("/me/look", operation_id="wearClothing", responses=ACTION_ERRORS)
def wear(data: LookIn, db: Db, employee: Employee) -> ResultOut:
    return actions.wear(db, employee, data.item)


@router.put("/me/sharing", operation_id="shareStatus", responses=ACTION_ERRORS)
def share_status(data: SharingIn, db: Db, employee: Employee) -> ResultOut:
    return actions.share_status(db, employee, data.shares_status)


@router.get("/notifications", operation_id="listNotifications")
def list_notifications(db: Db, user: CurrentUser) -> list[NotificationOut]:
    """The latest 30, newest first."""
    return actions.list_notifications(db, user.id)


@router.post("/notifications/read", operation_id="readNotifications")
def read_notifications(db: Db, user: CurrentUser) -> ResultOut:
    return actions.read_notifications(db, user.id)


@router.post("/demo/{action}", operation_id="runDemoAction", responses=ACTION_ERRORS)
def run_demo_action(
    action: DemoAction, db: Db, user: CurrentUser, data: DemoTeamIn | None = None
) -> ResultOut:
    """The presenter's controls. `late` and `overdue` need a team."""
    return demo.run(db, action, data.team_id if data else None)
