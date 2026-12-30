"""Create the sample clips and publish them. Safe to run again."""

from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta

from sqlalchemy import select

from app.config import settings
from app.core.models import Position
from app.db import SessionLocal
from app.feed.models import Language, Section, SubtitleTrack, Video
from app.feed.render import SCENE_SECONDS, render
from app.feed.samples import FUN, LEARNING, Sample


def video_file(sample: Sample) -> str:
    return f"sample-{sample.slug}.mp4"


def cover_file(sample: Sample) -> str:
    return f"sample-{sample.slug}.jpg"


def subtitles(sample: Sample) -> list[SubtitleTrack]:
    return [
        SubtitleTrack(
            language=language,
            lines=[
                {
                    "start": i * SCENE_SECONDS,
                    "end": (i + 1) * SCENE_SECONDS,
                    "text": getattr(scene, language),
                }
                for i, scene in enumerate(sample.scenes)
            ],
        )
        for language in Language
    ]


def seed() -> None:
    settings.media_dir.mkdir(parents=True, exist_ok=True)
    missing = [
        (seed, sample)
        for seed, sample in enumerate(FUN + LEARNING)
        if not (settings.media_dir / video_file(sample)).exists()
    ]
    if missing:
        print(f"Drawing {len(missing)} sample clips…")

    def draw(job: tuple[int, Sample]) -> None:
        seed, sample = job
        folder = settings.media_dir
        render(sample.scenes, seed, folder / video_file(sample), folder / cover_file(sample))

    with ThreadPoolExecutor(max_workers=3) as pool:
        list(pool.map(draw, missing))

    now = datetime.now(UTC)
    with SessionLocal.begin() as db:
        positions = {position.name: position for position in db.scalars(select(Position))}
        published = set(db.scalars(select(Video.video_file)))
        for section, samples in ((Section.fun, FUN), (Section.learning, LEARNING)):
            for i, sample in enumerate(samples):
                if video_file(sample) in published:
                    continue
                db.add(
                    Video(
                        section=section,
                        title=sample.title,
                        topic=sample.topic,
                        positions=[positions[sample.position]] if sample.position else [],
                        video_file=video_file(sample),
                        cover_file=cover_file(sample),
                        duration_seconds=len(sample.scenes) * SCENE_SECONDS,
                        # One Fun set shares a moment, so it can't be split by midnight. It is
                        # yesterday's, which leaves room for the four videos allowed today.
                        published_at=now - timedelta(days=1)
                        if section == Section.fun
                        else now - timedelta(hours=i * 7 % 20),
                        subtitles=subtitles(sample),
                    )
                )
                db.flush()  # keeps ids, and so the Fun order, as above
