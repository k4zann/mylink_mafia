from datetime import date, datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, Field

from app.city.catalog import AwardLevel, ClothingSlot, StepKind
from app.city.models import WorkStatus
from app.city.rules import TeamStatus

# --- The city, the same for everyone except hidden statuses ---


class LookOut(BaseModel):
    outfit: str
    accessory: str
    color: str


class AppearanceOut(BaseModel):
    """What links cannot buy. The person can change it at any time."""

    hair: Literal["short", "long", "bun", "curly", "bald"]
    hair_color: str
    skin: str


class PersonOut(BaseModel):
    id: int
    name: str
    position: str
    team_id: int
    is_lead: bool
    status: WorkStatus | None = Field(description="Null when the person hides it")
    level: int
    award_count: int
    last_award: str | None
    appearance: AppearanceOut
    look: LookOut


class ScoreOut(BaseModel):
    on_time: int
    tasks: int
    goal: int
    learning: int


class TeamOut(BaseModel):
    id: int
    key: str
    name: str
    description: str
    status: TeamStatus
    late: int
    overdue: int
    in_office: int
    members: int
    level: int
    level_name: str
    level_progress: float = Field(description="From 0 to 1")
    score: int
    score_parts: ScoreOut
    place: int
    growth: int
    links: int
    ready_links: int = Field(description="Links of completed goals that nobody has collected")
    items: list[str]
    awards: list[str]


class CityOut(BaseModel):
    now: datetime
    celebration: bool
    demo: bool
    viewer_id: int | None = Field(description="Null when the user does not live in the city")
    viewer_team_id: int | None
    residents: int
    residents_goal: int
    company_awards: list[str]
    teams: list[TeamOut]
    people: list[PersonOut]


# --- One team ---

GoalKey = Literal["on_time", "tasks", "project"]


class GoalOut(BaseModel):
    key: GoalKey
    title: str
    links: int
    done: int
    total: int
    note: str | None
    state: Literal["in_progress", "ready", "collected"]


class ShopItemOut(BaseModel):
    key: str
    name: str
    price: int
    votes: int
    owned: bool


class ShopOut(BaseModel):
    items: list[ShopItemOut]
    voted: int
    voters: int
    my_vote: str | None
    winner: str | None = Field(description="Set when everyone available has voted")
    can_vote: bool
    can_buy: bool


class TeamDetailsOut(BaseModel):
    team: TeamOut
    goals: list[GoalOut]
    shop: ShopOut
    help: Literal["available", "helped", "unavailable"]


# --- The signed-in employee ---


class AttendanceOut(BaseModel):
    expected_at: datetime | None
    check_in: datetime | None
    check_out: datetime | None
    late: bool


class TaskOut(BaseModel):
    id: int
    title: str
    kind: str
    detail: str
    action: str
    due: date
    overdue_days: int
    completed: bool


class QuestKey(StrEnum):
    coffee = "coffee"
    question = "question"
    role = "role"


class QuestOut(BaseModel):
    key: QuestKey
    title: str
    text: str
    options: list[str]
    links: int
    place: Literal["cafe", "square", "team"]
    colleague_id: int | None
    answer: int | None
    explanation: str | None = Field(description="Set after answering")


class QuestDayOut(BaseModel):
    day: date
    state: Literal["done", "today", "missed", "future"]


class StepOut(BaseModel):
    key: str
    title: str
    kind: StepKind
    note: str
    experience: int
    state: Literal["open", "waiting", "done"]


class SkillOut(BaseModel):
    key: str
    name: str
    description: str
    level: int
    experience: int
    unlocks: str | None
    steps: list[StepOut]


class ClothingOut(BaseModel):
    key: str
    slot: ClothingSlot
    name: str
    price: int
    owned: bool
    locked_by: str | None = Field(description="What opens it, when links cannot")


class AwardOut(BaseModel):
    id: int
    key: str
    level: AwardLevel
    name: str
    effect: str
    reason: str
    progress: int
    goal: int
    team_id: int | None
    state: Literal["in_progress", "ready", "received"]


class MeOut(BaseModel):
    person: PersonOut
    email: str
    shares_status: bool
    level_experience: int
    links: int
    team_ready_links: int
    attendance: AttendanceOut
    tasks: list[TaskOut]
    quests: list[QuestOut]
    quest_week: list[QuestDayOut]
    skills: list[SkillOut]
    clothes: list[ClothingOut]
    awards: list[AwardOut]
    unread: int


class NotificationOut(BaseModel):
    id: int
    kind: str
    text: str
    href: str | None
    created_at: datetime
    read: bool


# --- Actions ---


class ResultOut(BaseModel):
    """What an action gave, for a short message. The website then loads the city again."""

    message: str
    detail: str | None = None
    links: int = Field(0, description="Change of the person's own links")
    team_links: int = 0
    experience: int = 0


class AnswerIn(BaseModel):
    option: int = Field(ge=0)


class VoteIn(BaseModel):
    item: str


class AppearanceIn(BaseModel):
    hair: Literal["short", "long", "bun", "curly", "bald"]
    hair_color: Literal["#2b211d", "#6b4226", "#a8452c", "#c98d4b", "#e6c36a", "#9aa0a8", "#4aa79b"]
    skin: Literal["#f3cfae", "#e8b98f", "#cf9668", "#a56f48", "#7a4c31"]


class CharacterIn(BaseModel):
    appearance: AppearanceIn
    color: Literal["blue", "green", "coral", "purple", "yellow"]
    team_id: int


class LookIn(BaseModel):
    item: str


class SharingIn(BaseModel):
    shares_status: bool


class DemoTeamIn(BaseModel):
    team_id: int


class DemoAction(StrEnum):
    celebrate = "celebrate"
    end_celebration = "end-celebration"
    next_day = "next-day"
    late = "late"
    overdue = "overdue"
    reset = "reset"
