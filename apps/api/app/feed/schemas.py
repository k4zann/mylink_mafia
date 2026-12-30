from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, StringConstraints

from app.core.schemas import PositionOut
from app.feed.models import JobStatus, JobStep, Language, Section


class SubtitleLine(BaseModel):
    start: float
    end: float
    text: str


class SubtitleTrackOut(BaseModel):
    language: Language
    lines: list[SubtitleLine]


class VideoOut(BaseModel):
    id: int
    section: Section
    title: str
    topic: str
    author: str | None
    """Empty for AI-made videos, which must be labelled as such."""
    positions: list[PositionOut]
    """Empty for general knowledge and Fun."""
    duration_seconds: float
    video_url: str
    cover_url: str
    subtitles: list[SubtitleTrackOut]
    watched: bool


class JobIn(BaseModel):
    section: Section
    request: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=3, max_length=20_000)
    ]
    """A topic, or source text to make the video from."""
    position_id: int | None = None
    """Only for Learning. Empty: the video is for everyone."""


class JobOut(BaseModel):
    id: int
    section: Section
    position: PositionOut | None
    request: str
    status: JobStatus
    step: JobStep | None
    """The step in progress, or the one that failed."""
    error: str | None
    title: str | None
    """Empty until the script is written."""
    is_safety_lesson: bool | None
    """Empty until the script is checked. Only an expert may publish a safety lesson."""
    can_publish: bool
    """The current user may publish it now."""
    video_id: int | None
    created_at: datetime


class JobScene(BaseModel):
    headline: str
    narration: str
    translation: str | None


class JobDetail(JobOut):
    scenes: list[JobScene]
    """Empty until the script is written."""
    video_url: str | None
    """A preview, available before the video is published."""
    cover_url: str | None
