from collections.abc import Sequence
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import FileResponse
from sqlalchemy import ColumnElement, Select, and_, func, or_, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import joinedload, selectinload

from app.config import settings
from app.core.deps import CurrentUser, error_responses, get_current_user
from app.core.models import Position, User
from app.db import Db
from app.feed.models import Section, Video, View
from app.feed.schemas import SubtitleTrackOut, VideoOut

router = APIRouter(
    prefix="/feed",
    tags=["feed"],
    dependencies=[Depends(get_current_user)],
    responses=error_responses(401),
)

PUBLISHED = Video.published_at <= func.now()
PUBLISH_DAY = func.date(func.timezone(settings.timezone, Video.published_at))


@router.get("/fun", operation_id="listFun")
def list_fun(db: Db, user: CurrentUser) -> list[VideoOut]:
    """The latest day's set, the same for everyone. It stays until a newer one is published."""
    latest_day = (
        select(func.max(PUBLISH_DAY))
        .where(PUBLISHED, Video.section == Section.fun)
        .scalar_subquery()
    )
    return load(
        db,
        user,
        select(Video)
        .where(PUBLISHED, Video.section == Section.fun, PUBLISH_DAY == latest_day)
        .order_by(Video.published_at, Video.id),
    )


@router.get("/learning", operation_id="listLearning")
def list_learning(
    db: Db,
    user: CurrentUser,
    q: Annotated[str, Query(max_length=100)] = "",
    topic: str | None = None,
    position_id: int | None = None,
) -> list[VideoOut]:
    """Unwatched videos first, newest first.

    Without filters: videos for the user's position and general knowledge. Any filter searches
    the videos of every position.
    """
    words = q.split()
    filters: list[ColumnElement[bool]] = [
        or_(
            Video.title.icontains(word, autoescape=True),
            Video.topic.icontains(word, autoescape=True),
        )
        for word in words
    ]
    if topic is not None:
        filters.append(Video.topic == topic)
    if position_id is not None:
        filters.append(Video.positions.any(Position.id == position_id))
    if not filters:
        filters.append(
            or_(~Video.positions.any(), Video.positions.any(Position.id == user.position_id))
        )
    return load(
        db,
        user,
        select(Video)
        .where(PUBLISHED, Video.section == Section.learning, *filters)
        .order_by(View.video_id.is_not(None), Video.published_at.desc(), Video.id.desc()),
    )


@router.get("/topics", operation_id="listTopics")
def list_topics(db: Db) -> Sequence[str]:
    return db.scalars(
        select(Video.topic)
        .where(PUBLISHED, Video.section == Section.learning)
        .distinct()
        .order_by(Video.topic)
    ).all()


def get_published_video(video_id: int, db: Db) -> Video:
    video = db.scalar(select(Video).where(PUBLISHED, Video.id == video_id))
    if video is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Видео не найдено")
    return video


PublishedVideo = Annotated[Video, Depends(get_published_video)]


@router.get("/videos/{video_id}", operation_id="getVideo", responses=error_responses(404))
def get_video(video: PublishedVideo, db: Db, user: CurrentUser) -> VideoOut:
    return to_out(video, watched=db.get(View, (user.id, video.id)) is not None)


@router.put(
    "/videos/{video_id}/view",
    operation_id="markWatched",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses(404),
)
def mark_watched(video: PublishedVideo, db: Db, user: CurrentUser) -> None:
    db.execute(insert(View).values(user_id=user.id, video_id=video.id).on_conflict_do_nothing())
    db.commit()


# FileResponse answers HTTP range requests, which players need for seeking.
@router.get(
    "/videos/{video_id}/file",
    operation_id="getVideoFile",
    response_class=FileResponse,
    responses=error_responses(404),
)
def get_video_file(video: PublishedVideo) -> FileResponse:
    return media_response(video.video_file, "video/mp4")


@router.get(
    "/videos/{video_id}/cover",
    operation_id="getVideoCover",
    response_class=FileResponse,
    responses=error_responses(404),
)
def get_video_cover(video: PublishedVideo) -> FileResponse:
    return media_response(video.cover_file, "image/jpeg")


def media_response(file_name: str, media_type: str) -> FileResponse:
    path = settings.media_dir / file_name
    if not path.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Файл не найден")
    return FileResponse(
        path, media_type=media_type, headers={"Cache-Control": "private, max-age=3600"}
    )


def load(db: Db, user: User, videos: Select[Video]) -> list[VideoOut]:
    rows = db.execute(
        videos.outerjoin(View, and_(View.video_id == Video.id, View.user_id == user.id))
        .add_columns(View.video_id.is_not(None))
        .options(
            joinedload(Video.author),
            selectinload(Video.positions),
            selectinload(Video.subtitles),
        )
    )
    return [to_out(video, watched) for video, watched in rows]


def to_out(video: Video, watched: bool) -> VideoOut:
    url = f"/api/feed/videos/{video.id}"
    return VideoOut(
        id=video.id,
        section=video.section,
        title=video.title,
        topic=video.topic,
        author=video.author.name if video.author else None,
        positions=video.positions,
        duration_seconds=video.duration_seconds,
        video_url=f"{url}/file",
        cover_url=f"{url}/cover",
        subtitles=[
            SubtitleTrackOut(language=track.language, lines=track.lines)
            for track in video.subtitles
        ],
        watched=watched,
    )
