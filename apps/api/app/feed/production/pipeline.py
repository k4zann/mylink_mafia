"""Runs the production steps for one video.

For the studio it pauses after the story, the pictures and the voice, so an admin can check and
change them. From the command line it runs without pausing:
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
from pathlib import Path

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position
from app.db import SessionLocal, engine
from app.feed.models import (
    JobStatus,
    JobStep,
    Language,
    ProductionJob,
    Section,
    SubtitleTrack,
    Video,
)
from app.feed.production import pictures, tools
from app.feed.production import script as writer
from app.feed.production.assembly import assemble, static_files
from app.feed.production.script import Brief, CheckedStory, Translation
from app.feed.production.tools import ProductionError
from app.feed.production.voice import speak
from app.feed.story import Story

logger = logging.getLogger(__name__)

PAUSE = 0.12  # seconds of silence after each line
SHORTEST_SHOT = 1.1  # seconds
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


def drawings_of(job: ProductionJob) -> Path:
    return folder_of(job) / "drawings"


def drawing_file(job: ProductionJob, drawing_id: str) -> Path:
    """It may not exist yet."""
    return pictures.picture_file(drawings_of(job), drawing_id)


def voice_file(job: ProductionJob, shot: int) -> Path:
    return folder_of(job) / f"voice-{shot}.wav"


def story_of(job: ProductionJob) -> CheckedStory | None:
    """None until the story is written, and for videos made before stories existed."""
    saved = job.results.get("script", {})
    return CheckedStory.model_validate(saved) if "shots" in saved else None


def written_story(job: ProductionJob) -> CheckedStory:
    story = story_of(job)
    if story is None:
        raise ProductionError("История ещё не написана.")
    return story


def preview_files(job: ProductionJob) -> dict[str, Path] | None:
    """What the animation page loads, by file name. None until all pictures and the voice exist."""
    story = story_of(job)
    if story is None or "voice" not in job.results:
        return None
    drawings = [drawing_file(job, drawing.id) for drawing in story.drawings]
    if not all(file.exists() for file in drawings):
        return None
    voices = [voice_file(job, i) for i in range(len(story.shots))]
    return {file.name: file for file in drawings + voices} | static_files()


def brief_of(job: ProductionJob) -> Brief:
    position = job.position.name if job.position else None
    return Brief(section=job.section, position=position, request=job.request)


def write_story(job: ProductionJob) -> dict:
    return writer.write_story(brief_of(job)).model_dump(mode="json")


def draw_pictures(job: ProductionJob) -> dict:
    pictures.draw(written_story(job), drawings_of(job), job.results.get("seeds", {}))
    return {}


def check_and_translate(job: ProductionJob) -> dict:
    """An edited story is checked again first, even if its lines and translation are the same."""
    story = written_story(job)
    if story.edited:
        story = writer.recheck(brief_of(job), story)
        job.results = {**job.results, "script": story.model_dump(mode="json")}
    return job.results.get("translation") or writer.translate(story).model_dump()


def record_voice(job: ProductionJob) -> dict:
    """The length of each line sets the length of its shot and the time of its subtitle."""
    times, start = [], 0.0
    for i, shot in enumerate(written_story(job).shots):
        speak(shot.line, voice_file(job, i))
        end = start + max(tools.duration(voice_file(job, i)) + PAUSE, SHORTEST_SHOT)
        times.append([round(start, 3), round(end, 3)])
        start = end
    return {"times": times}


def assemble_video(job: ProductionJob) -> dict:
    files = preview_files(job)
    if files is None:
        raise ProductionError("Не хватает картинок или озвучки.")
    folder = folder_of(job)
    video = folder / "video.mp4"
    times = job.results["voice"]["times"]
    assemble(written_story(job), times, files, folder / "page", video)
    # At the end of the first shot, everything in it has already appeared.
    cover_time = f"{times[0][1] - 0.3:.3f}"
    tools.ffmpeg(
        *("-ss", cover_time, "-i", str(video), "-frames:v", "1"),
        *("-vf", "scale=720:-2", "-q:v", "3", str(folder / "cover.jpg")),
    )
    return {"duration": tools.duration(video)}


STEPS: dict[JobStep, Callable[[ProductionJob], dict]] = {
    JobStep.script: write_story,
    JobStep.pictures: draw_pictures,
    JobStep.translation: check_and_translate,
    JobStep.voice: record_voice,
    JobStep.assembly: assemble_video,
}
PAUSES = [JobStep.script, JobStep.pictures, JobStep.voice]


def is_done(job: ProductionJob, step: JobStep) -> bool:
    if step == JobStep.translation and job.results["script"].get("edited"):
        return False
    return step in job.results


def is_accepted(job: ProductionJob, step: JobStep) -> bool:
    accepted = job.results.get("accepted")
    return accepted is not None and PAUSES.index(step) <= PAUSES.index(accepted)


def produce(db: Session, job: ProductionJob, pause: bool = True) -> None:
    """Runs the steps that have no saved result yet, up to the next pause.

    A failure is saved in the job.
    """
    job.status, job.error = JobStatus.producing, None
    try:
        if story_of(job) is None:
            job.results = {}  # an unfinished video from before stories existed starts again
        for name, step in STEPS.items():
            if not is_done(job, name):
                logger.info("Job %s: %s", job.id, name)
                job.step = name
                db.commit()
                result = step(job)
                job.results = {**job.results, name: result}
                db.commit()
            if pause and name in PAUSES and not is_accepted(job, name):
                job.status, job.step = JobStatus.draft, name
                db.commit()
                return
        finish(db, job)
    except Exception as error:
        db.rollback()
        logger.exception("Job %s failed", job.id)
        job.status = JobStatus.failed
        job.error = str(error) if isinstance(error, ProductionError) else "Неизвестная ошибка"
        db.commit()


def finish(db: Session, job: ProductionJob) -> None:
    """The video stays hidden until a person publishes it."""
    story = written_story(job)
    name = f"ai-{job.id}"
    settings.media_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy(folder_of(job) / "video.mp4", settings.media_dir / f"{name}.mp4")
    shutil.copy(folder_of(job) / "cover.jpg", settings.media_dir / f"{name}.jpg")

    lines = {
        Language.ru: [shot.line for shot in story.shots],
        Language.kk: Translation.model_validate(job.results["translation"]).lines,
    }
    video = Video(
        section=job.section,
        title=story.title,
        topic=story.topic,
        positions=[job.position] if job.position else [],
        video_file=f"{name}.mp4",
        cover_file=f"{name}.jpg",
        duration_seconds=job.results["assembly"]["duration"],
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
    job.video_id, job.step, job.status = video.id, None, JobStatus.review
    db.commit()


def change_story(db: Session, job: ProductionJob, story: Story) -> None:
    """Saves an admin's changes and drops what they make outdated. The caller commits."""
    old = written_story(job)
    outdated = {"assembly", "accepted"}
    if [shot.line for shot in story.shots] != [shot.line for shot in old.shots]:
        outdated |= {"translation", "voice"}
    if redrawn := outdated_drawings(old, story):
        outdated.add("pictures")
        for drawing_id in redrawn:
            pictures.delete(drawings_of(job), drawing_id)
    results = {name: result for name, result in job.results.items() if name not in outdated}
    results["script"] = CheckedStory(
        **story.model_dump(include=set(Story.model_fields)),
        is_safety_lesson=old.is_safety_lesson,
        edited=old.edited or content(story) != content(old),
    ).model_dump(mode="json")
    delete_unpublished_video(db, job)
    job.results, job.status, job.error = results, JobStatus.draft, None
    steps = list(STEPS)
    missing = next(i for i, step in enumerate(steps) if step not in results)
    job.step = [step for step in steps[:missing] if step in PAUSES][-1]


def redraw(db: Session, job: ProductionJob, drawing_id: str, description: str | None) -> None:
    """Asks for a new version of one picture and the poses based on it. The caller commits."""
    story = written_story(job)
    drawing = next(d for d in story.drawings if d.id == drawing_id)
    if description:
        drawing.description = description
    change_story(db, job, story)
    for affected in with_poses(story, {drawing_id}):
        pictures.delete(drawings_of(job), affected)
    seeds = job.results.get("seeds", {})
    results = {name: result for name, result in job.results.items() if name != "pictures"}
    results["seeds"] = {**seeds, drawing_id: seeds.get(drawing_id, pictures.FIRST_SEED) + 1}
    results["accepted"] = JobStep.script
    job.results, job.status = results, JobStatus.queued


def content(story: Story) -> tuple:
    """What must be checked again after a change: everything except movement."""
    texts = [(shot.line, shot.headline) for shot in story.shots]
    return story.title, story.topic, story.visual_style, story.drawings, texts


def outdated_drawings(old: Story, new: Story) -> set[str]:
    """Changed, new and removed drawings, and the poses based on them. A name changes nothing."""

    def looks(story: Story) -> dict[str, tuple]:
        return {
            d.id: (d.kind, d.description, d.based_on, story.visual_style) for d in story.drawings
        }

    before, after = looks(old), looks(new)
    return with_poses(new, {name for name in before | after if before.get(name) != after.get(name)})


def with_poses(story: Story, drawing_ids: set[str]) -> set[str]:
    return drawing_ids | {d.id for d in story.drawings if d.based_on in drawing_ids}


def delete_unpublished_video(db: Session, job: ProductionJob) -> None:
    video = db.get(Video, job.video_id) if job.video_id else None
    if video is None or video.published_at is not None:
        return
    job.video_id = None
    db.flush()
    db.delete(video)
    for name in (video.video_file, video.cover_file):
        (settings.media_dir / name).unlink(missing_ok=True)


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
        produce(db, job, pause=False)
        print(f"Job {job.id}: {job.status}", job.error or f"/studio/{job.id}")
        sys.exit(job.status == JobStatus.failed)


if __name__ == "__main__":
    main()
