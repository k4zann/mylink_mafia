"""Loads the finished AI videos kept in `ready/`, so every teammate has a feed without a Mac.

To keep a new one: `uv run python -m app.feed.seed <video id>`, then commit the files.
"""

import json
import shutil
import sys
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import select

from app.config import settings
from app.core.models import Position
from app.db import SessionLocal
from app.feed.models import SubtitleTrack, Video

READY = Path(__file__).with_name("ready")
FIELDS = ("section", "title", "topic", "duration_seconds")


def seed() -> None:
    settings.media_dir.mkdir(parents=True, exist_ok=True)
    with SessionLocal.begin() as db:
        existing = set(db.scalars(select(Video.video_file)))
        for file in sorted(READY.glob("*.json")):
            video_file, cover_file = f"{file.stem}.mp4", f"{file.stem}.jpg"
            for name in (video_file, cover_file):
                if not (settings.media_dir / name).exists():
                    shutil.copy(READY / name, settings.media_dir)
            if video_file in existing:
                continue
            saved = json.loads(file.read_text(encoding="utf-8"))
            positions = select(Position).where(Position.name.in_(saved["positions"]))
            db.add(
                Video(
                    **{field: saved[field] for field in FIELDS},
                    video_file=video_file,
                    cover_file=cover_file,
                    positions=list(db.scalars(positions)),
                    subtitles=[SubtitleTrack(**track) for track in saved["subtitles"]],
                    published_at=datetime.now(UTC),
                )
            )


def keep(video_id: int) -> None:
    """Copies a published video into `ready/`."""
    with SessionLocal() as db:
        video = db.get_one(Video, video_id)
        if video.published_at is None:
            sys.exit("This video is not published.")
        name = Path(video.video_file).stem
        saved = {field: getattr(video, field) for field in FIELDS} | {
            "positions": [position.name for position in video.positions],
            "subtitles": [
                {"language": track.language, "lines": track.lines} for track in video.subtitles
            ],
        }
    READY.mkdir(exist_ok=True)
    text = json.dumps(saved, ensure_ascii=False, indent=2)
    (READY / f"{name}.json").write_text(text + "\n", encoding="utf-8")
    for file in (video.video_file, video.cover_file):
        shutil.copy(settings.media_dir / file, READY)


if __name__ == "__main__":
    keep(int(sys.argv[1]))
