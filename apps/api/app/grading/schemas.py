from typing import Annotated

from pydantic import BaseModel, ConfigDict, StringConstraints

from app.grading.models import Size, TaskStatus, TaskType

Text = Annotated[str, StringConstraints(strip_whitespace=True, max_length=2000)]
Comment = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=2000)]
GradeName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class GradeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class TaskIn(BaseModel):
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    description: Text = ""
    type: TaskType
    size: Size


class PlanTaskIn(TaskIn):
    required: bool = False  # for the next grade; otherwise an extra


class GradingTaskOut(BaseModel):
    id: int
    title: str
    description: str
    type: TaskType
    size: Size
    links: int
    status: TaskStatus
    required: bool
    comment: str
    review_comment: str


class SubmitIn(BaseModel):
    comment: Text = ""


class ReturnIn(BaseModel):
    comment: Comment


class GradingPersonOut(BaseModel):
    id: int
    name: str
    position: str
    position_id: int
    team: str


class SummaryOut(BaseModel):
    user: GradingPersonOut
    grade: GradeOut
    next_grade: GradeOut | None
    required_done: int
    required_total: int
    ready: bool
    waiting: int  # tasks submitted and not yet reviewed


class ProgressOut(SummaryOut):
    tasks: list[GradingTaskOut]
    earned: int  # links grading has paid this person; the balance is MyCity's


class MyGradingOut(BaseModel):
    progress: ProgressOut | None
    note: str | None  # why there is no progress
    can_review: bool  # leads a team or is an admin


class GradeIn(BaseModel):
    name: GradeName


class SetGradeIn(BaseModel):
    grade_id: int


class GradeTaskOut(BaseModel):
    id: int
    title: str
    description: str
    type: TaskType
    size: Size
    links: int


class LadderGradeOut(BaseModel):
    id: int
    name: str
    tasks: list[GradeTaskOut]
    can_delete: bool


class LadderOut(BaseModel):
    position_id: int
    position: str
    grades: list[LadderGradeOut]  # lowest first; the lowest has no tasks
