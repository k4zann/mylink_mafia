"""Ready-made videos: admins and experts upload them, and they are published at once."""

import shutil
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Annotated
from uuid import uuid4

from fastapi import APIRouter, Depends, Form, HTTPException, status
from sqlalchemy import Select, func, select, update

from app.config import settings
from app.core.deps import CurrentUser, error_responses
from app.core.models import Position, Role, User
from app.db import Db
from app.feed import video_file
from app.feed.models import JobStatus, ProductionJob, Section, Video
from app.feed.router import PUBLISHED, load, to_out
from app.feed.schemas import UploadIn, VideoOut
from app.feed.studio import require_room_for_fun, require_studio

MAX_MEGABYTES = 300

router = APIRouter(
    prefix="/feed/studio/videos",
    tags=["studio"],
    dependencies=[Depends(require_studio)],
    responses=error_responses(401, 403),
)


@router.get("", operation_id="listStudioVideos")
def list_studio_videos(db: Db, user: CurrentUser) -> list[VideoOut]:
    """Published videos, newest first. Admins see every video; experts see their own."""
    return load(db, user, own_videos(user).order_by(Video.published_at.desc(), Video.id.desc()))


@router.post(
    "",
    operation_id="uploadVideo",
    status_code=status.HTTP_201_CREATED,
    responses=error_responses(409, 413, 422),
)
def upload_video(
    data: Annotated[UploadIn, Form(media_type="multipart/form-data")], db: Db, user: CurrentUser
) -> VideoOut:
    """Refuses a fifth Fun video in one day, like publishing an AI video does."""
    position = require_audience(db, user, data)
    if (data.file.size or 0) > MAX_MEGABYTES * 1024 * 1024:
        raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, f"Файл больше {MAX_MEGABYTES} МБ")
    name = f"upload-{uuid4().hex}"
    settings.media_dir.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as folder:
        source, ready, cover = (Path(folder) / part for part in ("source", "video.mp4", "c.jpg"))
        with source.open("wb") as file:
            shutil.copyfileobj(data.file.file, file)
        try:
            seconds = video_file.prepare(source, ready, cover)
        except video_file.BadVideoError as error:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, str(error)) from error
        if data.section == Section.fun:
            require_room_for_fun(db)
        shutil.move(ready, settings.media_dir / f"{name}.mp4")
        shutil.move(cover, settings.media_dir / f"{name}.jpg")
    video = Video(
        section=data.section,
        title=data.title,
        topic=data.topic,
        author=user,
        positions=[position] if position else [],
        video_file=f"{name}.mp4",
        cover_file=f"{name}.jpg",
        duration_seconds=seconds,
        published_at=func.now(),  # the clock that the feed compares it with
    )
    db.add(video)
    db.commit()
    return to_out(video, watched=False)


@router.delete(
    "/{video_id}",
    operation_id="deleteVideo",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses(404),
)
def delete_video(video_id: int, db: Db, user: CurrentUser) -> None:
    video = db.scalar(own_videos(user).where(Video.id == video_id))
    if video is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Видео не найдено")
    db.execute(
        update(ProductionJob)
        .where(ProductionJob.video_id == video.id)
        .values(video_id=None, status=JobStatus.rejected)
    )
    db.delete(video)
    db.commit()
    for file in (video.video_file, video.cover_file):
        (settings.media_dir / file).unlink(missing_ok=True)


def own_videos(user: User) -> Select[Video]:
    videos = select(Video).where(PUBLISHED)
    return videos if user.role == Role.admin else videos.where(Video.author_id == user.id)


def require_audience(db: Db, user: User, data: UploadIn) -> Position | None:
    """Returns the position the video is for, or None when it is for everyone."""
    if user.role != Role.admin and (
        data.section != Section.learning or data.position_id != user.position_id
    ):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Эксперт публикует только обучение для своей должности"
        )
    if data.section == Section.learning and not data.topic:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Укажите тему")
    if data.position_id is None:
        return None
    if data.section == Section.fun:
        raise HTTPException(
            status.HTTP_422_UNPROCESSABLE_CONTENT, "Развлекательное видео — для всех должностей"
        )
    position = db.get(Position, data.position_id)
    if position is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Такой должности нет")
    return position
