"""The studio: admins make AI videos, and a person approves the ones that need it."""

from datetime import datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.responses import FileResponse, HTMLResponse
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import joinedload

from app.config import settings
from app.core.deps import CurrentUser, error_responses, require_admin
from app.core.models import Position, Role, User
from app.core.schemas import PositionOut
from app.db import Db
from app.feed.models import JobStatus, JobStep, ProductionJob, Section, Video
from app.feed.production import assembly, pipeline, queue
from app.feed.router import PUBLISH_DAY, media_response
from app.feed.schemas import JobDetail, JobDrawing, JobIn, JobOut, RedrawIn
from app.feed.story import DrawingId, Story

MAX_FUN_PER_DAY = 4
FUN_LIMIT_LOCK = 4_300_001  # any number no other advisory lock uses
CHANGEABLE = (JobStatus.draft, JobStatus.failed, JobStatus.review)
# The preview has inline styles, and loads everything else from its own folder.
PREVIEW_POLICY = (
    "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; "
    "media-src 'self'; connect-src 'self'; font-src 'self'; "
    "base-uri 'none'; form-action 'none'; frame-ancestors 'self'"
)


def require_studio(user: CurrentUser) -> None:
    if user.role not in (Role.admin, Role.expert):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Недостаточно прав")


router = APIRouter(
    prefix="/feed/studio",
    tags=["studio"],
    dependencies=[Depends(require_studio)],
    responses=error_responses(401, 403),
)


@router.get("/jobs", operation_id="listJobs")
def list_jobs(db: Db, user: CurrentUser) -> list[JobOut]:
    """Newest first. Admins see every job; experts see the safety lessons they may approve."""
    jobs = db.scalars(
        visible_jobs(user)
        .options(joinedload(ProductionJob.position))
        .order_by(ProductionJob.id.desc())
    )
    return [to_out(job, user) for job in jobs]


@router.post(
    "/jobs",
    operation_id="createJob",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_job(body: JobIn, db: Db, user: CurrentUser) -> JobOut:
    if body.position_id is not None:
        if body.section == Section.fun:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT, "Развлекательное видео — для всех должностей"
            )
        if db.get(Position, body.position_id) is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Такой должности нет")
    job = ProductionJob(
        section=body.section, position_id=body.position_id, request=body.request, results={}
    )
    db.add(job)
    db.commit()
    queue.enqueue(job.id)
    return to_out(job, user)


@router.get("/jobs/{job_id}", operation_id="getJob", responses=error_responses(404))
def get_job(job_id: int, db: Db, user: CurrentUser) -> JobDetail:
    return to_detail(find_job(db, user, job_id), user)


@router.put(
    "/jobs/{job_id}/story",
    operation_id="saveStory",
    dependencies=[Depends(require_admin)],
    responses=error_responses(404, 409),
)
def save_story(job_id: int, body: Story, db: Db, user: CurrentUser) -> JobDetail:
    """Allowed in a draft, after a failure and during review; the job becomes a draft.

    Only the results that no longer match the story are dropped.
    """
    job = find_job(db, user, job_id, lock=True)
    # Saving without changes keeps everything, even the finished video of a job in review.
    # The saved story also has the results of its check, which are not the admin's to change.
    if body.model_dump() != require_changeable_story(job).model_dump(
        include=set(Story.model_fields)
    ):
        pipeline.change_story(db, job, body)
    db.commit()
    return to_detail(job, user)


@router.post(
    "/jobs/{job_id}/continue",
    operation_id="continueJob",
    dependencies=[Depends(require_admin)],
    responses=error_responses(404, 409),
)
def continue_job(job_id: int, db: Db, user: CurrentUser) -> JobOut:
    """Accepts a draft: the worker runs the missing steps up to the next pause."""
    job = find_job(db, user, job_id, lock=True)
    require_status(job, JobStatus.draft)
    job.results = {**job.results, "accepted": job.step}
    job.status = JobStatus.queued
    db.commit()
    queue.enqueue(job.id)
    return to_out(job, user)


@router.post(
    "/jobs/{job_id}/drawings/{drawing_id}/redraw",
    operation_id="redraw",
    dependencies=[Depends(require_admin)],
    responses=error_responses(404, 409),
)
def redraw(
    job_id: int, drawing_id: DrawingId, body: RedrawIn, db: Db, user: CurrentUser
) -> JobDetail:
    """Draws one picture again, with the poses based on it. Allowed when saving a story is."""
    job = find_job(db, user, job_id, lock=True)
    require_drawing(require_changeable_story(job), drawing_id)
    pipeline.redraw(db, job, drawing_id, body.description)
    db.commit()
    queue.enqueue(job.id)
    return to_detail(job, user)


@router.get(
    "/jobs/{job_id}/drawings/{drawing_id}",
    operation_id="getDrawing",
    response_class=FileResponse,
    responses=error_responses(404),
)
def get_drawing(job_id: int, drawing_id: DrawingId, db: Db, user: CurrentUser) -> FileResponse:
    job = find_job(db, user, job_id)
    require_drawing(pipeline.story_of(job), drawing_id)
    path = pipeline.drawing_file(job, drawing_id)
    if not path.is_file():
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Картинка ещё не готова")
    return FileResponse(path, headers={"Cache-Control": "private, max-age=3600"})


@router.get(
    "/jobs/{job_id}/preview/{file_name}",
    operation_id="getPreviewFile",
    response_class=FileResponse,
    responses=error_responses(404),
)
def get_preview_file(job_id: int, file_name: str, db: Db, user: CurrentUser) -> Response:
    """index.html is the animation of the current story; the other files are what it loads."""
    job = find_job(db, user, job_id)
    story, files = pipeline.story_of(job), pipeline.preview_files(job)
    if story is None or files is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Анимация ещё не готова")
    if file_name == "index.html":
        times = [(start, end) for start, end in job.results["voice"]["times"]]
        return HTMLResponse(
            assembly.page(story, times, preview=True),
            headers={"Cache-Control": "no-store", "Content-Security-Policy": PREVIEW_POLICY},
        )
    if file_name not in files:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Файл не найден")
    # The names stay the same after a redraw or a new voice, so the browser must ask every time.
    return FileResponse(files[file_name], headers={"Cache-Control": "private, no-cache"})


@router.post(
    "/jobs/{job_id}/publish", operation_id="publishJob", responses=error_responses(404, 409)
)
def publish_job(job_id: int, db: Db, user: CurrentUser) -> JobOut:
    """Refuses a fifth Fun video in one day."""
    job = find_job(db, user, job_id, lock=True)
    require_status(job, JobStatus.review)
    if not can_publish(job, user):
        raise HTTPException(
            status.HTTP_403_FORBIDDEN, "Урок по безопасности может опубликовать только эксперт"
        )
    if job.section == Section.fun:
        require_room_for_fun(db)
    # The feed compares it with the database's clock, which can be a little behind this one.
    db.get_one(Video, job.video_id).published_at = func.now()
    job.status = JobStatus.published
    db.commit()
    return to_out(job, user)


@router.post("/jobs/{job_id}/reject", operation_id="rejectJob", responses=error_responses(404, 409))
def reject_job(job_id: int, db: Db, user: CurrentUser) -> JobOut:
    job = find_job(db, user, job_id, lock=True)
    require_status(job, JobStatus.draft, JobStatus.review)
    job.status = JobStatus.rejected
    db.commit()
    return to_out(job, user)


@router.post(
    "/jobs/{job_id}/retry",
    operation_id="retryJob",
    dependencies=[Depends(require_admin)],
    responses=error_responses(404, 409),
)
def retry_job(job_id: int, db: Db, user: CurrentUser) -> JobOut:
    """Continues a failed job from the step that failed."""
    job = find_job(db, user, job_id, lock=True)
    require_status(job, JobStatus.failed)
    job.status, job.error = JobStatus.queued, None
    db.commit()
    queue.enqueue(job.id)
    return to_out(job, user)


@router.post(
    "/jobs/{job_id}/regenerate",
    operation_id="regenerateJob",
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
    responses=error_responses(404, 409),
)
def regenerate_job(job_id: int, db: Db, user: CurrentUser) -> JobOut:
    """Makes a new video from the same request. A draft or a job in review becomes rejected."""
    old = find_job(db, user, job_id, lock=True)
    require_status(old, *CHANGEABLE, JobStatus.rejected)
    if old.status in (JobStatus.draft, JobStatus.review):
        old.status = JobStatus.rejected
    job = ProductionJob(
        section=old.section, position_id=old.position_id, request=old.request, results={}
    )
    db.add(job)
    db.commit()
    queue.enqueue(job.id)
    return to_out(job, user)


@router.get(
    "/jobs/{job_id}/video",
    operation_id="getJobVideo",
    response_class=FileResponse,
    responses=error_responses(404),
)
def get_job_video(job_id: int, db: Db, user: CurrentUser) -> FileResponse:
    return media_response(find_video(db, user, job_id).video_file, "video/mp4")


@router.get(
    "/jobs/{job_id}/cover",
    operation_id="getJobCover",
    response_class=FileResponse,
    responses=error_responses(404),
)
def get_job_cover(job_id: int, db: Db, user: CurrentUser) -> FileResponse:
    return media_response(find_video(db, user, job_id).cover_file, "image/jpeg")


def visible_jobs(user: User) -> Select[ProductionJob]:
    jobs = select(ProductionJob)
    if user.role == Role.admin:
        return jobs
    return jobs.where(
        ProductionJob.status == JobStatus.review,
        ProductionJob.results["script"]["is_safety_lesson"].as_boolean(),
        or_(ProductionJob.position_id.is_(None), ProductionJob.position_id == user.position_id),
    )


def find_job(db: Db, user: User, job_id: int, lock: bool = False) -> ProductionJob:
    query = visible_jobs(user).where(ProductionJob.id == job_id)
    job = db.scalar(query.with_for_update() if lock else query)
    if job is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Задание не найдено")
    return job


def find_video(db: Db, user: User, job_id: int) -> Video:
    job = find_job(db, user, job_id)
    if job.video_id is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Видео ещё не готово")
    return db.get_one(Video, job.video_id)


def require_status(job: ProductionJob, *allowed: JobStatus) -> None:
    if job.status not in allowed:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Действие недоступно: статус задания изменился"
        )


def require_changeable_story(job: ProductionJob) -> Story:
    require_status(job, *CHANGEABLE)
    story = pipeline.story_of(job)
    if story is None:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "У этого видео нет истории, которую можно изменить"
        )
    return story


def require_drawing(story: Story | None, drawing_id: str) -> None:
    if story is None or all(drawing.id != drawing_id for drawing in story.drawings):
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Картинка не найдена")


def require_room_for_fun(db: Db) -> None:
    # Held until commit, so simultaneous requests count one after another.
    db.execute(select(func.pg_advisory_xact_lock(FUN_LIMIT_LOCK)))
    today = datetime.now(ZoneInfo(settings.timezone)).date()
    published_today = db.scalars(
        select(func.count(Video.id)).where(Video.section == Section.fun, PUBLISH_DAY == today)
    ).one()
    if published_today >= MAX_FUN_PER_DAY:
        raise HTTPException(
            status.HTTP_409_CONFLICT,
            f"Сегодня уже опубликовано {MAX_FUN_PER_DAY} развлекательных видео",
        )


def is_safety_lesson(job: ProductionJob) -> bool | None:
    return job.results.get("script", {}).get("is_safety_lesson")


def can_publish(job: ProductionJob, user: User) -> bool:
    """Expects a job the user can see: an expert sees only what they may approve."""
    approver = Role.expert if is_safety_lesson(job) else Role.admin
    return job.status == JobStatus.review and user.role == approver


def to_out(job: ProductionJob, user: User) -> JobOut:
    return JobOut(
        id=job.id,
        section=job.section,
        position=PositionOut.model_validate(job.position) if job.position else None,
        request=job.request,
        status=job.status,
        step=JobStep(job.step) if job.step else None,
        error=job.error,
        title=job.results.get("script", {}).get("title"),
        is_safety_lesson=is_safety_lesson(job),
        can_publish=can_publish(job, user),
        video_id=job.video_id,
        created_at=job.created_at,
    )


def to_detail(job: ProductionJob, user: User) -> JobDetail:
    url = f"/api/feed/studio/jobs/{job.id}"
    story = pipeline.story_of(job)
    has_preview = story is not None and pipeline.preview_files(job) is not None
    # The version is needed because a video that was changed and made again has the same address.
    version = f"?v={job.video_id}"
    return JobDetail(
        **to_out(job, user).model_dump(),
        story=story,
        translation=job.results.get("translation", {}).get("lines"),
        drawings=[
            JobDrawing(id=drawing.id, url=drawing_url(job, drawing.id))
            for drawing in (story.drawings if story else [])
        ],
        preview_url=f"{url}/preview/index.html" if has_preview else None,
        video_url=f"{url}/video{version}" if job.video_id else None,
        cover_url=f"{url}/cover{version}" if job.video_id else None,
    )


def drawing_url(job: ProductionJob, drawing_id: str) -> str | None:
    try:
        version = pipeline.drawing_file(job, drawing_id).stat().st_mtime_ns
    except FileNotFoundError:
        return None
    return f"/api/feed/studio/jobs/{job.id}/drawings/{drawing_id}?v={version}"
