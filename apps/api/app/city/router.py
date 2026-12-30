from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path, status

from app.city import actions, admin, characters, demo, gratitude, news, reads, rewards
from app.city.models import CityEmployee
from app.city.schemas import (
    AdminOut,
    AppearanceIn,
    CharacterIn,
    CityOut,
    DemoAction,
    DemoTeamIn,
    EmployeeOfMonthIn,
    GoalIn,
    GoalKey,
    LookIn,
    MeOut,
    NewsDayOut,
    NewsIn,
    NotificationOut,
    ResultOut,
    SharingIn,
    TeamDetailsOut,
    TeamIn,
    ThanksIn,
    VoteIn,
    WishIn,
)
from app.core.deps import CurrentUser, error_responses, require_admin
from app.db import Db

Id = Annotated[int, Path(ge=1, le=2**31 - 1)]  # what the database's integer can hold


def get_employee(db: Db, user: CurrentUser) -> CityEmployee:
    employee = db.get(CityEmployee, user.id)
    if employee is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Это могут делать только жители города")
    return employee


Employee = Annotated[CityEmployee, Depends(get_employee)]


def get_teammate(employee: Employee) -> CityEmployee:
    if employee.user.team_id is None:
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Сначала администратор добавит вас в команду"
        )
    return employee


Teammate = Annotated[CityEmployee, Depends(get_teammate)]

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
def check_in(db: Db, employee: Teammate) -> ResultOut:
    return actions.check_in(db, employee)


@router.post("/check-out", operation_id="checkOut", responses=ACTION_ERRORS)
def check_out(db: Db, employee: Teammate) -> ResultOut:
    return actions.check_out(db, employee)


@router.post("/tasks/{task_id}/complete", operation_id="completeCityTask", responses=ACTION_ERRORS)
def complete_task(task_id: Id, db: Db, employee: Teammate) -> ResultOut:
    return actions.complete_task(db, employee, task_id)


@router.post("/goals/{goal}/collect", operation_id="collectGoal", responses=ACTION_ERRORS)
def collect_goal(goal: GoalKey, db: Db, employee: Teammate) -> ResultOut:
    return actions.collect_goal(db, employee, goal)


@router.put("/vote", operation_id="voteForItem", responses=ACTION_ERRORS)
def vote(data: VoteIn, db: Db, employee: Teammate) -> ResultOut:
    return actions.vote(db, employee, data.item)


@router.post("/shop/{item}/buy", operation_id="buyTeamItem", responses=ACTION_ERRORS)
def purchase(item: str, db: Db, employee: Teammate) -> ResultOut:
    return actions.purchase(db, employee, item)


@router.post("/teams/{team_id}/help", operation_id="helpTeam", responses=ACTION_ERRORS)
def help_team(team_id: Id, db: Db, employee: Teammate) -> ResultOut:
    return actions.help_team(db, employee, team_id)


@router.get("/news", operation_id="getCityNews")
def get_news(db: Db, user: CurrentUser) -> NewsDayOut:
    """What happened today and on the previous workday."""
    return news.get_news(db)


@router.post("/thanks", operation_id="thankColleague", responses=ACTION_ERRORS)
def thank(data: ThanksIn, db: Db, employee: Employee) -> ResultOut:
    return gratitude.thank(db, employee, data)


@router.post("/wishes", operation_id="sendWish", responses=ACTION_ERRORS)
def wish(data: WishIn, db: Db, employee: Employee) -> ResultOut:
    """Congratulates someone whose `occasion` is today."""
    return gratitude.wish(db, employee, data)


@router.put("/me/goal", operation_id="chooseGoal", responses=ACTION_ERRORS)
def choose_goal(data: GoalIn, db: Db, employee: Employee) -> ResultOut:
    return rewards.choose_goal(db, employee, data.reward)


@router.post("/rewards/{reward}/claim", operation_id="claimReward", responses=ACTION_ERRORS)
def claim_reward(reward: str, db: Db, employee: Employee) -> ResultOut:
    """Spends the links; an admin then gives the real thing."""
    return rewards.claim(db, employee, reward)


@router.post("/steps/{step_key}/complete", operation_id="completeStep", responses=ACTION_ERRORS)
def complete_step(step_key: str, db: Db, employee: Teammate) -> ResultOut:
    return actions.complete_step(db, employee, step_key)


@router.post("/awards/{award_id}/collect", operation_id="collectAward", responses=ACTION_ERRORS)
def collect_award(award_id: Id, db: Db, employee: Employee) -> ResultOut:
    return actions.collect_award(db, employee, award_id)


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


# --- The admin ---

admin_router = APIRouter(
    prefix="/admin", dependencies=[Depends(require_admin)], responses=ACTION_ERRORS
)


@admin_router.get("", operation_id="getCityAdmin")
def get_admin(db: Db) -> AdminOut:
    return admin.get_admin(db)


@admin_router.put("/people/{person_id}/team", operation_id="setPersonTeam")
def set_team(person_id: Id, data: TeamIn, db: Db) -> ResultOut:
    return admin.set_team(db, person_id, data.team_id)


@admin_router.post("/requests/{request_id}/give", operation_id="giveReward")
def give_reward(request_id: Id, db: Db, user: CurrentUser) -> ResultOut:
    return admin.give_reward(db, user, request_id)


@admin_router.put("/employee-of-month", operation_id="nameEmployeeOfMonth")
def name_employee_of_month(data: EmployeeOfMonthIn, db: Db) -> ResultOut:
    return admin.name_employee_of_month(db, data)


@admin_router.post("/news", operation_id="addCityNews")
def add_news(data: NewsIn, db: Db) -> ResultOut:
    return admin.add_news(db, data)


router.include_router(admin_router)
