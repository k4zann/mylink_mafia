from datetime import datetime
from enum import StrEnum

from sqlalchemy import Column, DateTime, Enum, Float, ForeignKey, String, Table, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.models import Position, User
from app.db import Base


class Section(StrEnum):
    fun = "fun"
    learning = "learning"


class Language(StrEnum):
    ru = "ru"
    kk = "kk"


# A Learning video without positions is general knowledge.
video_positions = Table(
    "video_positions",
    Base.metadata,
    Column("video_id", ForeignKey("videos.id", ondelete="CASCADE"), primary_key=True),
    Column("position_id", ForeignKey("positions.id"), primary_key=True, index=True),
)


class Video(Base):
    __tablename__ = "videos"

    id: Mapped[int] = mapped_column(primary_key=True)
    section: Mapped[Section] = mapped_column(
        Enum(Section, name="section", native_enum=False, create_constraint=True, length=20)
    )
    title: Mapped[str] = mapped_column(String(200))
    topic: Mapped[str] = mapped_column(String(100))
    # Empty for AI-made videos.
    author_id: Mapped[int | None] = mapped_column(ForeignKey("users.id"))
    # Names inside settings.media_dir.
    video_file: Mapped[str] = mapped_column(String(200), unique=True)
    cover_file: Mapped[str] = mapped_column(String(200))
    duration_seconds: Mapped[float] = mapped_column(Float)
    # Empty until the video is published; the feed never shows such videos.
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), index=True)

    author: Mapped[User | None] = relationship()
    positions: Mapped[list[Position]] = relationship(
        secondary=video_positions, order_by=Position.id
    )
    subtitles: Mapped[list["SubtitleTrack"]] = relationship(
        cascade="all, delete-orphan", order_by="SubtitleTrack.language.desc()"
    )


class SubtitleTrack(Base):
    __tablename__ = "subtitle_tracks"

    video_id: Mapped[int] = mapped_column(
        ForeignKey("videos.id", ondelete="CASCADE"), primary_key=True
    )
    language: Mapped[Language] = mapped_column(
        Enum(Language, name="language", native_enum=False, create_constraint=True, length=2),
        primary_key=True,
    )
    lines: Mapped[list[dict]] = mapped_column(JSONB)  # {"start", "end", "text"}, in seconds


class JobStatus(StrEnum):
    queued = "queued"
    producing = "producing"
    # Paused between steps: an admin checks the result so far, may change it, and continues.
    draft = "draft"
    # Finished, but a person must approve it: an admin for Fun, an expert for a safety lesson.
    review = "review"
    published = "published"
    rejected = "rejected"
    failed = "failed"


class JobStep(StrEnum):
    """In order. The job pauses after `script`, `pictures` and `voice`."""

    script = "script"
    pictures = "pictures"
    translation = "translation"
    voice = "voice"
    assembly = "assembly"


class ProductionJob(Base):
    """The making of one AI video. Saved results let a retry continue from the failed step."""

    __tablename__ = "production_jobs"

    id: Mapped[int] = mapped_column(primary_key=True)
    section: Mapped[Section] = mapped_column(
        Enum(Section, name="section", native_enum=False, create_constraint=True, length=20)
    )
    # Empty for general knowledge and Fun.
    position_id: Mapped[int | None] = mapped_column(ForeignKey("positions.id"))
    request: Mapped[str]  # the topic or source text
    status: Mapped[JobStatus] = mapped_column(
        Enum(JobStatus, name="status", native_enum=False, create_constraint=True, length=20),
        default=JobStatus.queued,
    )
    step: Mapped[str | None] = mapped_column(String(20))
    error: Mapped[str | None]
    results: Mapped[dict] = mapped_column(JSONB, default=dict)  # by step name
    video_id: Mapped[int | None] = mapped_column(ForeignKey("videos.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    position: Mapped[Position | None] = relationship()


class View(Base):
    """A user has watched a video."""

    __tablename__ = "views"

    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), primary_key=True
    )
    video_id: Mapped[int] = mapped_column(
        ForeignKey("videos.id", ondelete="CASCADE"), primary_key=True, index=True
    )
    watched_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
