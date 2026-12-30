from datetime import date, datetime
from enum import StrEnum
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.city.catalog import AwardLevel, ClothingSlot, StepKind, ThanksReason
from app.city.models import WorkStatus
from app.city.rules import TeamStatus

# --- The city, the same for everyone except hidden statuses ---


Hair = Literal["long", "bun", "curly", "side", "short", "bald", "scarf"]
Face = Literal["smile", "laugh", "wink", "calm"]


class LookOut(BaseModel):
    outfit: str
    accessories: list[str]
    color: str = Field(description="Of the top")
    pants: str


class AppearanceOut(BaseModel):
    hair: Hair = Field(description="`scarf` is a headscarf of `scarf_color` over the hair")
    hair_color: str
    skin: str
    face: Face
    scarf_color: str


class PersonOut(BaseModel):
    id: int
    name: str
    position: str
    team_id: int | None = Field(description="Null until an admin chooses a team")
    is_lead: bool
    status: WorkStatus | None = Field(description="Null when the person hides it")
    level: int
    award_count: int
    last_award: str | None
    occasion: Literal["birthday", "anniversary"] | None = Field(
        description="A birthday or work anniversary today, when colleagues can send a wish"
    )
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


class EmployeeOfMonthOut(BaseModel):
    person_id: int
    month: str = Field(description="Such as `декабрь`")
    reason: str


class CompanyGoalOut(BaseModel):
    """The one goal of the company; everyone's work fills it."""

    id: int
    key: str
    name: str
    text: str = Field(description="What it means in real life")
    target: int
    links: int = Field(description="Collected so far, never above the target")
    workdays_left: int = Field(description="At the usual pace. 0 when reached")
    started_on: date
    state: Literal["active", "reached", "given"]
    given_at: datetime | None


class CityOut(BaseModel):
    now: datetime
    celebration: bool
    demo: bool
    viewer_id: int | None = Field(description="Null when the user does not live in the city")
    viewer_team_id: int | None
    residents: int
    residents_goal: int
    company_awards: list[str]
    employee_of_month: EmployeeOfMonthOut | None
    goal: CompanyGoalOut | None = Field(description="Null until an admin starts the first one")
    teams: list[TeamOut]
    people: list[PersonOut]


# --- One team ---

GoalKey = Literal["on_time", "tasks", "project"]


class GoalOut(BaseModel):
    key: GoalKey
    title: str
    meaning: str = Field(description="What the goal changes in real life")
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


class ThanksOut(BaseModel):
    id: int
    kind: Literal["thanks", "wish"]
    from_id: int
    reason: ThanksReason | None = Field(description="Null for a wish")
    text: str
    day: date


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
    steps: list[StepOut]


class ClothingOut(BaseModel):
    key: str
    slot: ClothingSlot
    name: str
    owned: bool
    award: str | None = Field(description="The award that brings it. Null for basic clothes")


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
    contribution: int = Field(description="Links they brought to the company's current goal")
    thanks_left: int = Field(description="How many colleagues they can still thank today")
    thanked_today: list[int]
    wished_today: list[int]
    thanks: list[ThanksOut] = Field(description="The latest received thanks and wishes")
    team_ready_links: int
    attendance: AttendanceOut
    tasks: list[TaskOut]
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


# --- Today ---

NewsKind = Literal[
    "goal",
    "company",
    "birthday",
    "anniversary",
    "employee_of_month",
    "newcomer",
    "team",
    "purchase",
    "award",
    "thanks",
]


class NewsOut(BaseModel):
    key: str
    kind: NewsKind
    title: str
    text: str
    day: date
    person_id: int | None
    team_id: int | None


class NewsDayOut(BaseModel):
    seconds: int = Field(description="About how long it takes to read")
    items: list[NewsOut]


# --- The admin ---


class RewardOut(BaseModel):
    """A goal the admin can start, worked out for today's number of people."""

    key: str
    name: str
    text: str
    target: int
    workdays: int
    cost: int = Field(description="About how many tenge the company will spend")


class AdminOut(BaseModel):
    """People, teams and the current goal come with the city; this is what only an admin sees."""

    rewards: list[RewardOut]
    given_goals: list[CompanyGoalOut] = Field(description="Kept promises, newest first")
    can_name_employee: bool = Field(description="False when this month already has one")


class TeamIn(BaseModel):
    team_id: int


class EmployeeOfMonthIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    person_id: int
    reason: str = Field(min_length=1, max_length=200)


class NewsIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    title: str = Field(min_length=1, max_length=100)
    text: str = Field(max_length=300)


# --- Actions ---


class ResultOut(BaseModel):
    """What an action gave, for a short message. The website then loads the city again."""

    message: str
    detail: str | None = None
    links: int = Field(0, description="What the person brought to the company's goal")
    team_links: int = 0
    experience: int = 0


class ThanksIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    to_id: int
    reason: ThanksReason
    text: str = Field("", max_length=140)


class WishIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    to_id: int
    text: str = Field(min_length=1, max_length=140)


class GoalIn(BaseModel):
    reward: str


class VoteIn(BaseModel):
    item: str


class AppearanceIn(BaseModel):
    hair: Hair
    hair_color: Literal[
        "#2b211d", "#3a2a22", "#5b3d2a", "#1d1a1c", "#8a5a35",
        "#6e6a68", "#d8b06a", "#b4513a", "#5b6fd6", "#d86fa3",
    ]  # fmt: skip
    skin: Literal["#f3cdaa", "#eabb92", "#dca57a", "#f0c6a0", "#c98d63", "#8d5a3c"]
    face: Face
    scarf_color: Literal["#5fa8a0", "#5b8fc7", "#cf6470", "#d9b24c", "#8c7ac4", "#f2f0ea"]


class CharacterIn(BaseModel):
    """The whole look of a character, as the creator and the editor send it."""

    appearance: AppearanceIn
    outfit: Literal["tshirt", "hoodie", "dress", "suit", "vest", "hero", "gold_jacket"]
    color: Literal[
        "#5b8fc7", "#e58a5f", "#6fae7a", "#d9b24c", "#8c7ac4", "#cf6470", "#f2f0ea", "#3b4654"
    ]
    pants: Literal["#3b4654", "#5a6678", "#2f3a45", "#7a6a5a", "#4a5c4f"]
    accessories: list[
        Literal[
            "glasses", "headphones", "cap", "graduation_cap", "scarf",
            "tie", "badge", "backpack", "jetpack", "medal",
        ]
    ]  # fmt: skip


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
