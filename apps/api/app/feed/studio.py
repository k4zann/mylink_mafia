"""The studio: admins make AI videos, and a person approves the ones that need it."""

from datetime import UTC, datetime
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import joinedload

from app.config import settings
from app.core.deps import CurrentUser, error_responses, require_admin
from app.core.models import Position, Role, User
from app.core.schemas import PositionOut
from app.db import Db
from app.feed.models import JobStatus, JobStep, ProductionJob, Section, Video
from app.feed.production import queue
from app.feed.router import PUBLISH_DAY, media_response
from app.feed.schemas import JobDetail, JobIn, JobOut, JobScene

MAX_FUN_PER_DAY = 4
FUN_LIMIT_LOCK = 4_300_001  # any number no other advisory lock uses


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
    job = find_job(db, user, job_id)
    scenes = job.results.get("script", {}).get("scenes", [])
    translations = job.results.get("translation", {}).get("lines") or [None] * len(scenes)
    url = f"/api/feed/studio/jobs/{job.id}" if job.video_id else None
    return JobDetail(
        **to_out(job, user).model_dump(),
        scenes=[
            JobScene(
                headline=scene["headline"], narration=scene["narration"], translation=translation
            )
            for scene, translation in zip(scenes, translations, strict=True)
        ],
        video_url=url and f"{url}/video",
        cover_url=url and f"{url}/cover",
    )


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
    db.get_one(Video, job.video_id).published_at = datetime.now(UTC)
    job.status = JobStatus.published
    db.commit()
    return to_out(job, user)


@router.post("/jobs/{job_id}/reject", operation_id="rejectJob", responses=error_responses(404, 409))
def reject_job(job_id: int, db: Db, user: CurrentUser) -> JobOut:
    job = find_job(db, user, job_id, lock=True)
    require_status(job, JobStatus.review)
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
    """Makes a new video from the same request. A job waiting for review becomes rejected."""
    old = find_job(db, user, job_id, lock=True)
    require_status(old, JobStatus.review, JobStatus.rejected, JobStatus.failed)
    if old.status == JobStatus.review:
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
