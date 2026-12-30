import json
from pathlib import Path
from typing import Any

import pytest
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position
from app.feed.models import JobStatus, ProductionJob, Section, Video
from app.feed.production import claude, pictures, pipeline
from app.feed.production import script as writer
from app.feed.production.script import Brief, Check, NewStory, Translation
from app.feed.production.tools import ProductionError
from app.feed.story import Action, Story

FINE = Check(is_safety_lesson=False, problems=[])
BAD = Check(is_safety_lesson=False, problems=["Выдуманная статистика."])


def drawing(name: str, kind: str = "figure", based_on: str | None = None) -> dict:
    return {
        "id": name,
        "kind": kind,
        "name": name,
        "description": f"A {name}.",
        "based_on": based_on,
    }


STORY: dict[str, Any] = {
    "title": "Заголовок",
    "topic": "Общение",
    "visual_style": "Soft clay.",
    "drawings": [
        drawing("office", "place"),
        drawing("hero"),
        drawing("hero-sad", based_on="hero"),
        drawing("hero-happy", based_on="hero"),
        drawing("phone"),
    ],
    "shots": [
        {"line": f"Строка {i}.", "place": "office", "figures": [{"drawing": figure}]}
        for i, figure in enumerate(["hero", "phone"])
    ],
}


class Tools:
    """Stands in for Claude and the media tools, and records what they were asked for."""

    def __init__(self) -> None:
        self.checks = [FINE]
        self.asked: list[str] = []
        self.drawn: list[str] = []
        self.spoken: list[str] = []
        self.broken_pictures = False

    def ask(self, instructions: str, content: str, answer: type[BaseModel]) -> BaseModel:
        self.asked.append(answer.__name__)
        if answer is NewStory:
            return NewStory.model_validate(STORY)
        if answer is Check:
            return self.checks.pop(0) if len(self.checks) > 1 else self.checks[0]
        return Translation(lines=["Бірінші.", "Екінші."])

    def run(self, command: list[str], failure: str, *, stdin: str, **options: object) -> str:
        """The picture program."""
        if self.broken_pictures:
            raise ProductionError("Не удалось нарисовать картинки.")
        for job in json.loads(stdin):
            assert job["reference"] is None or Path(job["reference"]).exists()
            self.drawn.append(Path(job["file"]).stem)
            for file in filter(None, (job["file"], job["original"])):
                Path(file).write_text(str(job["seed"]))
        return ""

    def speak(self, text: str, file: Path) -> None:
        self.spoken.append(text)
        file.write_bytes(b"voice")

    def assemble(
        self, story: Story, times: list, files: dict[str, Path], folder: Path, video: Path
    ) -> None:
        assert {"office.png", "hero-sad.png", "voice-1.wav"} < files.keys()
        video.write_bytes(b"video")
        video.with_name("cover.jpg").write_bytes(b"cover")

    def forget(self) -> None:
        self.asked, self.drawn, self.spoken = [], [], []


@pytest.fixture
def tools(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Tools:
    fake = Tools()
    monkeypatch.setattr(settings, "production_dir", tmp_path / "production")
    monkeypatch.setattr(settings, "media_dir", tmp_path / "media")
    monkeypatch.setattr(writer, "ask", fake.ask)
    monkeypatch.setattr(pictures, "run", fake.run)
    monkeypatch.setattr(pipeline, "speak", fake.speak)
    monkeypatch.setattr(pipeline, "assemble", fake.assemble)
    monkeypatch.setattr(pipeline, "static_files", lambda: {})
    monkeypatch.setattr(pipeline.tools, "duration", lambda file: 2.0)
    monkeypatch.setattr(pipeline.tools, "ffmpeg", lambda *arguments: None)
    return fake


def add_job(db: Session, **values: object) -> ProductionJob:
    job = ProductionJob(**{"section": Section.learning, "request": "Тема", "results": {}} | values)
    db.add(job)
    db.commit()
    return job


@pytest.fixture
def finished(db: Session, tools: Tools) -> ProductionJob:
    """A job in review, made without pausing."""
    job = add_job(db)
    pipeline.produce(db, job, pause=False)
    assert (job.status, job.error) == (JobStatus.review, None)
    tools.forget()
    return job


def story_of(job: ProductionJob) -> Story:
    story = pipeline.story_of(job)
    assert story is not None
    return story


def resume(db: Session, job: ProductionJob) -> None:
    """What the studio's "continue" button and the worker do."""
    assert job.status == JobStatus.draft
    job.results = {**job.results, "accepted": job.step}
    db.commit()
    pipeline.produce(db, job)


def test_job_pauses_for_the_admin_and_ends_in_review(db: Session, tools: Tools, position: Position):
    job = add_job(db, position=position)
    pipeline.produce(db, job)
    assert (job.status, job.step, tools.drawn) == (JobStatus.draft, "script", [])
    resume(db, job)
    assert (job.status, job.step, tools.spoken) == (JobStatus.draft, "pictures", [])
    assert pipeline.preview_files(job) is None
    resume(db, job)
    assert (job.status, job.step, job.video_id) == (JobStatus.draft, "voice", None)
    assert pipeline.preview_files(job) is not None
    resume(db, job)

    assert (job.status, job.step, job.error) == (JobStatus.review, None, None)
    video = db.get_one(Video, job.video_id)
    assert (video.published_at, video.author, video.positions) == (None, None, [position])
    assert (settings.media_dir / video.video_file).read_bytes() == b"video"
    assert {track.language.value: track.lines for track in video.subtitles} == {
        "ru": [
            {"start": 0, "end": 2.12, "text": "Строка 0."},
            {"start": 2.12, "end": 4.24, "text": "Строка 1."},
        ],
        "kk": [
            {"start": 0, "end": 2.12, "text": "Бірінші."},
            {"start": 2.12, "end": 4.24, "text": "Екінші."},
        ],
    }


def test_retry_continues_from_the_failed_step(db: Session, tools: Tools):
    job = add_job(db)
    tools.broken_pictures = True
    pipeline.produce(db, job, pause=False)
    assert (job.status, job.step) == (JobStatus.failed, "pictures")
    assert job.error == "Не удалось нарисовать картинки."
    assert db.query(Video).count() == 0

    tools.broken_pictures = False
    pipeline.produce(db, job, pause=False)
    assert (job.status, job.error) == (JobStatus.review, None)
    assert tools.asked.count("NewStory") == 1


def test_changed_movement_only_makes_the_video_again(
    db: Session, tools: Tools, finished: ProductionJob
):
    file = settings.media_dir / db.get_one(Video, finished.video_id).video_file
    story = story_of(finished)
    story.shots[0].figures[0].action = Action.jump
    pipeline.change_story(db, finished, story)
    db.commit()

    assert (finished.status, finished.step) == (JobStatus.draft, "voice")
    assert (finished.video_id, db.query(Video).count(), file.exists()) == (None, 0, False)
    resume(db, finished)
    assert finished.status == JobStatus.review
    assert (tools.asked, tools.drawn, tools.spoken) == ([], [], [])


def test_changed_line_is_checked_translated_and_spoken_again(
    db: Session, tools: Tools, finished: ProductionJob
):
    story = story_of(finished)
    story.shots[1].line = "Новая строка."
    pipeline.change_story(db, finished, story)

    assert finished.step == "pictures"
    assert pipeline.preview_files(finished) is None
    resume(db, finished)
    assert (finished.status, finished.step) == (JobStatus.draft, "voice")
    assert tools.asked == ["Check", "Translation"]
    assert (tools.drawn, tools.spoken) == ([], ["Строка 0.", "Новая строка."])
    assert finished.results["script"]["edited"] is False


def test_changed_drawings_are_drawn_again_with_their_poses(
    db: Session, tools: Tools, finished: ProductionJob
):
    story = story_of(finished)
    office, hero, sad, happy, phone = story.drawings
    hero.description = "A new hero."
    office.name = "Другое имя"  # for the studio only
    phone.id = "clock"
    story.shots[1].figures[0].drawing = "clock"
    pipeline.change_story(db, finished, story)

    assert finished.step == "script"
    assert pipeline.drawing_file(finished, "office").exists()
    assert not pipeline.drawing_file(finished, "phone").exists()
    resume(db, finished)
    assert (finished.status, finished.step) == (JobStatus.draft, "pictures")
    assert tools.drawn == ["hero", "hero-sad", "hero-happy", "clock"]
    resume(db, finished)
    assert (finished.step, tools.asked, tools.spoken) == ("voice", ["Check"], [])


def test_changed_style_redraws_everything(db: Session, tools: Tools, finished: ProductionJob):
    story = story_of(finished)
    story.visual_style = "Paper."
    pipeline.change_story(db, finished, story)
    resume(db, finished)
    assert len(tools.drawn) == 5


def test_redraw_changes_the_seed_and_the_poses(db: Session, tools: Tools, finished: ProductionJob):
    for seed in (2, 3):
        pipeline.redraw(db, finished, "hero", None)
        db.commit()
        assert (finished.status, finished.results["accepted"]) == (JobStatus.queued, "script")
        pipeline.produce(db, finished)
        assert (finished.status, finished.step) == (JobStatus.draft, "pictures")
        assert tools.drawn == ["hero", "hero-sad", "hero-happy"]
        assert pipeline.drawing_file(finished, "hero").read_text() == str(seed)
        tools.forget()
    assert finished.results["script"]["edited"] is False

    pipeline.redraw(db, finished, "hero-sad", "Crying.")
    pipeline.produce(db, finished)
    assert tools.drawn == ["hero-sad"]
    assert story_of(finished).drawings[2].description == "Crying."
    assert finished.results["script"]["edited"] is True


def test_edited_story_is_checked_and_stays_a_safety_lesson(
    db: Session, tools: Tools, finished: ProductionJob
):
    finished.results = {
        **finished.results,
        "script": {**finished.results["script"], "is_safety_lesson": True},
    }
    story = story_of(finished)
    story.shots[0].headline = "90%"
    pipeline.change_story(db, finished, story)
    tools.checks = [BAD]
    resume(db, finished)
    assert (finished.status, finished.step) == (JobStatus.failed, "translation")
    assert finished.error == "История не прошла проверку: Выдуманная статистика."

    story.shots[0].headline = "Почти все"
    pipeline.change_story(db, finished, story)
    tools.checks = [FINE]
    resume(db, finished)
    assert finished.status == JobStatus.review
    assert finished.results["script"]["is_safety_lesson"] is True


def test_job_from_before_stories_starts_again(db: Session, tools: Tools):
    old = {"script": {"title": "Старое", "scenes": []}, "voice": {"times": []}}
    job = add_job(db, status=JobStatus.failed, results=old)
    assert pipeline.story_of(job) is None
    assert pipeline.preview_files(job) is None
    pipeline.produce(db, job)
    assert (job.status, job.step) == (JobStatus.draft, "script")
    assert story_of(job).title == "Заголовок"


def test_picture_that_did_not_come_out_is_named(tools: Tools, tmp_path: Path, monkeypatch):
    monkeypatch.setattr(pictures, "run", lambda *arguments, **options: "")
    with pytest.raises(ProductionError, match="hero-sad"):
        pictures.draw(Story.model_validate(STORY), tmp_path, {})


def test_story_is_rewritten_once_and_then_refused(tools: Tools):
    tools.checks = [BAD, FINE]
    brief = Brief(section=Section.learning, position=None, request="Тема")
    writer.write_story(brief)
    assert tools.asked.count("NewStory") == 2

    tools.checks = [BAD]
    with pytest.raises(ProductionError, match="Выдуманная статистика"):
        writer.write_story(brief)


def test_claude_gets_one_chance_to_correct_an_invalid_story(monkeypatch: pytest.MonkeyPatch):
    long = {**STORY, "shots": [{**STORY["shots"][0], "line": "а" * 61}]}
    answers = [long, STORY]
    commands = []

    def run(command: list[str], *arguments: object, **options: object) -> str:
        commands.append(command)
        return json.dumps({"structured_output": answers.pop(0)})

    monkeypatch.setattr(claude, "run", run)
    assert claude.ask("Write.", "{}", NewStory).title == "Заголовок"
    assert "longer than 60 characters" in " ".join(commands[1])

    answers = [long, long]
    with pytest.raises(ProductionError, match="в нужном формате"):
        claude.ask("Write.", "{}", NewStory)
