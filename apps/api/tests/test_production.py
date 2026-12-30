from pathlib import Path

import pytest
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position
from app.feed.models import JobStatus, ProductionJob, Section, Video
from app.feed.production import pipeline
from app.feed.production import script as writer
from app.feed.production.assembly import Shot, page
from app.feed.production.script import Brief, Check, Scene, Script, Translation
from app.feed.production.tools import ProductionError

SCRIPT = Script(
    title="Заголовок",
    topic="Общение",
    visual_style="Soft clay.",
    scenes=[Scene(narration=f"Строка {i}.", headline="Текст", picture="A desk.") for i in range(2)],
)


class Tools:
    """Stands in for Claude and the media tools, and records which steps ran."""

    def __init__(self) -> None:
        self.checks = [Check(is_safety_lesson=False, problems=[])]
        self.scripts_asked = 0
        self.broken_pictures = False

    def ask(self, instructions: str, content: str, answer: type[BaseModel]) -> BaseModel:
        if answer is Script:
            self.scripts_asked += 1
            return SCRIPT
        if answer is Check:
            return self.checks.pop(0) if len(self.checks) > 1 else self.checks[0]
        return Translation(lines=["Бірінші.", "Екінші."])

    def draw(self, prompts: dict[Path, str]) -> None:
        if self.broken_pictures:
            raise ProductionError("Не удалось нарисовать картинки.")

    def assemble(self, shots: list[Shot], folder: Path, video: Path) -> None:
        video.write_bytes(b"video")
        video.with_name("cover.jpg").write_bytes(b"cover")


@pytest.fixture
def tools(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Tools:
    fake = Tools()
    monkeypatch.setattr(settings, "production_dir", tmp_path / "production")
    monkeypatch.setattr(settings, "media_dir", tmp_path / "media")
    monkeypatch.setattr(writer, "ask", fake.ask)
    monkeypatch.setattr(pipeline, "speak", lambda text, file: None)
    monkeypatch.setattr(pipeline, "draw", fake.draw)
    monkeypatch.setattr(pipeline, "assemble", fake.assemble)
    monkeypatch.setattr(pipeline.tools, "duration", lambda file: 2.0)
    monkeypatch.setattr(pipeline.tools, "ffmpeg", lambda *arguments: None)
    return fake


def produce(
    db: Session, section: Section = Section.learning, position: Position | None = None
) -> ProductionJob:
    job = ProductionJob(section=section, request="Тема", position=position, results={})
    db.add(job)
    db.commit()
    pipeline.produce(db, job)
    return job


def test_ordinary_lesson_is_published_with_subtitles(db: Session, tools: Tools, position: Position):
    job = produce(db, position=position)

    assert (job.status, job.error) == (JobStatus.published, None)
    video = db.get_one(Video, job.video_id)
    assert video.published_at is not None
    assert video.author is None  # shown as "AI-made"
    assert video.positions == [position]
    assert (settings.media_dir / video.video_file).read_bytes() == b"video"
    assert {track.language.value: track.lines for track in video.subtitles} == {
        "ru": [
            {"start": 0, "end": 2.5, "text": "Строка 0."},
            {"start": 2.5, "end": 5, "text": "Строка 1."},
        ],
        "kk": [
            {"start": 0, "end": 2.5, "text": "Бірінші."},
            {"start": 2.5, "end": 5, "text": "Екінші."},
        ],
    }


@pytest.mark.parametrize(
    ("section", "is_safety_lesson"), [(Section.learning, True), (Section.fun, False)]
)
def test_video_that_needs_approval_stays_hidden(
    db: Session, tools: Tools, section: Section, is_safety_lesson: bool
):
    tools.checks = [Check(is_safety_lesson=is_safety_lesson, problems=[])]
    job = produce(db, section)
    assert job.status == JobStatus.review
    assert db.get_one(Video, job.video_id).published_at is None


def test_retry_continues_from_the_failed_step(db: Session, tools: Tools):
    tools.broken_pictures = True
    job = produce(db)
    assert (job.status, job.step) == (JobStatus.failed, "pictures")
    assert job.error == "Не удалось нарисовать картинки."
    assert db.query(Video).count() == 0

    tools.broken_pictures = False
    pipeline.produce(db, job)
    assert (job.status, job.error) == (JobStatus.published, None)
    assert tools.scripts_asked == 1


def test_script_is_rewritten_once_and_then_refused(db: Session, tools: Tools):
    bad = Check(is_safety_lesson=False, problems=["Выдуманная статистика."])
    tools.checks = [bad, Check(is_safety_lesson=False, problems=[])]
    brief = Brief(section=Section.learning, position=None, request="Тема")
    writer.write_script(brief)
    assert tools.scripts_asked == 2

    tools.checks = [bad]
    with pytest.raises(ProductionError, match="Выдуманная статистика"):
        writer.write_script(brief)


def test_page_escapes_text_from_claude():
    shot = Shot("<script>alert(1)</script>", Path("a.png"), Path("a.wav"), 0, 2)
    assert "&lt;script&gt;alert(1)&lt;/script&gt;" in page([shot])
