from pydantic import BaseModel

from app.core.schemas import PositionOut
from app.feed.models import Language, Section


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
