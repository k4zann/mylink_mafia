"""Runs the production steps for one video.

From the command line:
    mise run produce -- learning "Как просить о помощи"
    mise run produce -- learning "Как описать ошибку" --position "Фронтенд-разработчик"
    mise run produce -- --retry 3
"""

import argparse
import logging
import shutil
import sys
from collections.abc import Callable, Generator
from contextlib import contextmanager
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position
from app.db import SessionLocal, engine
from app.feed.models import JobStatus, Language, ProductionJob, Section, SubtitleTrack, Video
from app.feed.production import script as writer
from app.feed.production import tools
from app.feed.production.assembly import Shot, assemble
from app.feed.production.pictures import draw
from app.feed.production.script import Brief, CheckedScript, Translation
from app.feed.production.tools import ProductionError
from app.feed.production.voice import speak

logger = logging.getLogger(__name__)

PAUSE = 0.5  # seconds of silence after each line
INTERRUPTED = "Создание видео прервалось. Нажмите «Повторить»."
PRODUCER_LOCK = 5_201  # any number that no other PostgreSQL advisory lock uses


@contextmanager
def only_producer() -> Generator[None]:
    """Waits for a turn to make a video: the picture model needs most of the Mac's memory.

    PostgreSQL gives the turn back even if this process crashes. So once we have it, a job that
    is still `producing` was interrupted, and is marked as failed for an admin to retry.
    """
    with engine.begin() as connection:
        if not connection.scalar(select(func.pg_try_advisory_xact_lock(PRODUCER_LOCK))):
            logger.info("Waiting: another video is being made")
            connection.execute(select(func.pg_advisory_xact_lock(PRODUCER_LOCK)))
        with SessionLocal() as db:
            db.execute(
                update(ProductionJob)
                .where(ProductionJob.status == JobStatus.producing)
                .values(status=JobStatus.failed, error=INTERRUPTED)
            )
            db.commit()
        yield


def folder_of(job: ProductionJob) -> Path:
    folder = settings.production_dir / str(job.id)
    folder.mkdir(parents=True, exist_ok=True)
    return folder


def script_of(job: ProductionJob) -> CheckedScript:
    return CheckedScript.model_validate(job.results["script"])


def voice_file(job: ProductionJob, scene: int) -> Path:
    return folder_of(job) / f"voice-{scene}.wav"


def picture_file(job: ProductionJob, scene: int) -> Path:
    return folder_of(job) / f"picture-{scene}.png"


def write_script(job: ProductionJob) -> dict:
    position = job.position.name if job.position else None
    brief = Brief(section=job.section, position=position, request=job.request)
    return writer.write_script(brief).model_dump()


def translate(job: ProductionJob) -> dict:
    return writer.translate(script_of(job)).model_dump()


def record_voice(job: ProductionJob) -> dict:
    """The length of each line sets the length of its scene and the time of its subtitle."""
    times, start = [], 0.0
    for i, scene in enumerate(script_of(job).scenes):
        speak(scene.narration, voice_file(job, i))
        end = start + tools.duration(voice_file(job, i)) + PAUSE
        times.append([round(start, 3), round(end, 3)])
        start = end
    return {"times": times}


def draw_pictures(job: ProductionJob) -> dict:
    script = script_of(job)
    draw(
        {
            picture_file(job, i): f"{scene.picture} {script.visual_style}"
            for i, scene in enumerate(script.scenes)
        }
    )
    return {}


def assemble_video(job: ProductionJob) -> dict:
    folder = folder_of(job)
    shots = [
        Shot(scene.headline, picture_file(job, i), voice_file(job, i), start, end)
        for i, (scene, (start, end)) in enumerate(
            zip(script_of(job).scenes, job.results["voice"]["times"], strict=True)
        )
    ]
    assemble(shots, folder / "page", folder / "video.mp4")
    tools.ffmpeg(
        *("-i", str(folder / "video.mp4"), "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "3"),
        str(folder / "cover.jpg"),
    )
    return {"duration": tools.duration(folder / "video.mp4")}


STEPS: dict[str, Callable[[ProductionJob], dict]] = {
    "script": write_script,
    "translation": translate,
    "voice": record_voice,
    "pictures": draw_pictures,
    "assembly": assemble_video,
}


def produce(db: Session, job: ProductionJob) -> None:
    """Runs the steps that have no saved result yet. A failure is saved in the job."""
    job.status, job.error = JobStatus.producing, None
    try:
        for name, step in STEPS.items():
            if name in job.results:
                continue
            logger.info("Job %s: %s", job.id, name)
            job.step = name
            db.commit()
            job.results = {**job.results, name: step(job)}
            db.commit()
        finish(db, job)
    except Exception as error:
        db.rollback()
        logger.exception("Job %s failed", job.id)
        job.status = JobStatus.failed
        job.error = str(error) if isinstance(error, ProductionError) else "Неизвестная ошибка"
        db.commit()


def finish(db: Session, job: ProductionJob) -> None:
    script = script_of(job)
    needs_approval = job.section == Section.fun or script.is_safety_lesson
    name = f"ai-{job.id}"
    settings.media_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy(folder_of(job) / "video.mp4", settings.media_dir / f"{name}.mp4")
    shutil.copy(folder_of(job) / "cover.jpg", settings.media_dir / f"{name}.jpg")

    lines = {
        Language.ru: [scene.narration for scene in script.scenes],
        Language.kk: Translation.model_validate(job.results["translation"]).lines,
    }
    video = Video(
        section=job.section,
        title=script.title,
        topic=script.topic,
        positions=[job.position] if job.position else [],
        video_file=f"{name}.mp4",
        cover_file=f"{name}.jpg",
        duration_seconds=job.results["assembly"]["duration"],
        published_at=None if needs_approval else datetime.now(UTC),
        subtitles=[
            SubtitleTrack(
                language=language,
                lines=[
                    {"start": start, "end": end, "text": text}
                    for text, (start, end) in zip(texts, job.results["voice"]["times"], strict=True)
                ],
            )
            for language, texts in lines.items()
        ],
    )
    db.add(video)
    db.flush()
    job.video_id, job.step = video.id, None
    job.status = JobStatus.review if needs_approval else JobStatus.published
    db.commit()


def main() -> None:
    parser = argparse.ArgumentParser(prog="mise run produce --", description="Make an AI video.")
    parser.add_argument("section", nargs="?", choices=[section.value for section in Section])
    parser.add_argument("request", nargs="?", help="the topic or source text, in Russian")
    parser.add_argument("--position", help="position name; without it, the video is for everyone")
    parser.add_argument("--retry", type=int, metavar="JOB", help="continue a failed job")
    options = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(message)s", datefmt="%H:%M:%S")

    with only_producer(), SessionLocal() as db:
        if options.retry:
            job = db.get(ProductionJob, options.retry)
            if job is None or job.status != JobStatus.failed:
                parser.error("there is no failed job with this number")
        elif options.section and options.request:
            position = None
            if options.position:
                position = db.scalar(select(Position).where(Position.name == options.position))
                if position is None:
                    parser.error("there is no such position")
            job = ProductionJob(
                section=Section(options.section),
                request=options.request,
                position=position,
                results={},
            )
            db.add(job)
            db.commit()
        else:
            parser.error("give a section and a topic, or --retry")
        produce(db, job)
        print(f"Job {job.id}: {job.status}", job.error or f"/videos/{job.video_id}")
        sys.exit(job.status == JobStatus.failed)


if __name__ == "__main__":
    main()
