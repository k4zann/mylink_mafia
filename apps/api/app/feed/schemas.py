from datetime import datetime
from typing import Annotated

from fastapi import UploadFile
from pydantic import BaseModel, StringConstraints

from app.core.schemas import PositionOut
from app.feed.models import JobStatus, JobStep, Language, Section
from app.feed.story import DrawingId, Story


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
    """May be empty for an uploaded Fun video."""
    author: str | None
    """Empty for AI-made videos, which must be labelled as such."""
    positions: list[PositionOut]
    """Empty for general knowledge and Fun."""
    duration_seconds: float
    video_url: str
    cover_url: str
    subtitles: list[SubtitleTrackOut]
    watched: bool


class UploadIn(BaseModel):
    file: UploadFile
    section: Section
    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
    topic: Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)] = ""
    """Required for Learning."""
    position_id: int | None = None
    """Only for Learning. Empty: the video is for everyone, which only an admin may choose."""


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
    """The step in progress or the one that failed. In a draft: the last step before the pause."""
    error: str | None
    title: str | None
    """Empty until the script is written."""
    is_safety_lesson: bool | None
    """Empty until the script is checked. Only an expert may publish a safety lesson."""
    can_publish: bool
    """The current user may publish it now."""
    video_id: int | None
    created_at: datetime


class JobDrawing(BaseModel):
    id: DrawingId
    url: str | None
    """Empty until it is drawn. It changes when the drawing is redrawn."""


class JobDetail(JobOut):
    story: Story | None
    """Empty until it is written, and for videos made before stories existed."""
    translation: list[str] | None
    """Kazakh lines in shot order. Empty while it is out of date."""
    drawings: list[JobDrawing]
    """In story order. They appear one by one while the pictures are being drawn."""
    preview_url: str | None
    """A page that plays the current animation with its voice, once there are pictures and voice."""
    video_url: str | None
    """The finished video, available before it is published."""
    cover_url: str | None


class RedrawIn(BaseModel):
    description: Annotated[
        str | None, StringConstraints(strip_whitespace=True, min_length=1, max_length=600)
    ] = None
    """English. Empty: another attempt with the same description."""
