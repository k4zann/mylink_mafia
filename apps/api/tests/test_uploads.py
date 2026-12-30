import subprocess
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position, Role, User
from app.feed.models import JobStatus, ProductionJob, Section
from app.feed.production import tools
from tests.conftest import add_user
from tests.test_auth import login
from tests.test_feed import FUN, LEARNING, add_video, titles

VIDEOS = "/api/feed/studio/videos"


@pytest.fixture(autouse=True)
def media(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> Path:
    folder = tmp_path / "media"
    monkeypatch.setattr(settings, "media_dir", folder)
    return folder


@pytest.fixture
def expert(db: Session, position: Position) -> User:
    return add_user(db, position, "expert@example.com", Role.expert)


@pytest.fixture(scope="session")
def clip(tmp_path_factory: pytest.TempPathFactory) -> bytes:
    return make_clip(tmp_path_factory.mktemp("clip") / "clip.mp4", "-c:v", "libx264")


def make_clip(path: Path, *codec: str, seconds: str = "0.4", size: str = "90x160") -> bytes:
    tools.ffmpeg(
        *("-f", "lavfi", "-i", f"testsrc=size={size}:rate=10:duration={seconds}"),
        *("-metadata", "location=+43.2+76.9/", "-pix_fmt", "yuv420p", *codec, str(path)),
    )
    return path.read_bytes()


def upload(client: TestClient, content: bytes, **fields: str | int):
    data = {"section": "fun", "title": "Наш офис"} | fields
    return client.post(VIDEOS, data=data, files={"file": ("video.mov", content)})


def probe(path: Path) -> str:
    return subprocess.run(  # noqa: S603
        ["ffprobe", "-v", "error", "-show_format", "-show_streams", str(path)],  # noqa: S607
        capture_output=True,
        text=True,
        check=True,
    ).stdout


def test_admin_uploads_a_fun_video(client: TestClient, admin: User, clip: bytes, media: Path):
    login(client, admin.email)
    response = upload(client, clip)
    assert response.status_code == 201, response.text
    video = response.json()
    assert (video["author"], video["topic"], video["positions"]) == ("Тест", "", [])
    assert video["duration_seconds"] == pytest.approx(0.4, abs=0.1)
    assert titles(client, FUN) == ["Наш офис"]
    assert client.get(video["video_url"]).headers["content-type"] == "video/mp4"
    assert client.get(video["cover_url"]).content.startswith(b"\xff\xd8")
    assert "+43" not in probe(next(media.glob("*.mp4")))


def test_other_formats_are_converted(client: TestClient, admin: User, tmp_path: Path, media: Path):
    login(client, admin.email)
    content = make_clip(tmp_path / "phone.mkv", "-c:v", "mpeg4", size="1200x2200")
    assert upload(client, content).status_code == 201
    result = probe(next(media.glob("*.mp4")))
    assert "codec_name=h264" in result
    assert "height=1920" in result


def test_unusable_files_are_refused(client: TestClient, admin: User, tmp_path: Path, media: Path):
    login(client, admin.email)
    playlist = b"#EXTM3U\n#EXTINF:1,\nfile:///etc/hosts\n"
    too_long = make_clip(tmp_path / "long.mp4", "-c:v", "libx264", seconds="181", size="16x16")
    for content in (b"not a video", playlist, too_long):
        assert upload(client, content).status_code == 422
    assert titles(client, FUN) == []
    assert not list(media.glob("*"))


def test_expert_uploads_only_for_their_position(
    client: TestClient, db: Session, expert: User, clip: bytes
):
    other = Position(name="Кладовщик", has_physical_risk=True)
    db.add(other)
    db.commit()
    login(client, expert.email)
    lesson = {"section": "learning", "topic": "Кабель"}
    assert upload(client, clip).status_code == 403
    assert upload(client, clip, **lesson).status_code == 403
    assert upload(client, clip, **lesson, position_id=other.id).status_code == 403
    assert upload(client, clip, **lesson, position_id=expert.position_id).status_code == 201
    assert titles(client, LEARNING) == ["Наш офис"]


def test_employee_cannot_upload(client: TestClient, employee: User, clip: bytes):
    login(client, employee.email)
    assert upload(client, clip).status_code == 403
    assert client.get(VIDEOS).status_code == 403


def test_learning_needs_a_topic_and_fun_has_no_position(
    client: TestClient, admin: User, clip: bytes
):
    login(client, admin.email)
    assert upload(client, clip, section="learning").status_code == 422
    assert upload(client, clip, position_id=admin.position_id).status_code == 422
    assert upload(client, clip, title=" ").status_code == 422


def test_fifth_fun_video_of_the_day_is_refused(
    client: TestClient, db: Session, admin: User, clip: bytes, media: Path
):
    for number in range(4):
        add_video(db, f"fun-{number}", Section.fun)
    login(client, admin.email)
    assert upload(client, clip).status_code == 409
    assert not list(media.glob("*"))


def test_experts_manage_only_their_own_videos(
    client: TestClient, db: Session, expert: User, clip: bytes, media: Path
):
    foreign = add_video(db, "foreign", position=expert.position)
    login(client, expert.email)
    own = upload(
        client, clip, section="learning", topic="Кабель", position_id=expert.position_id
    ).json()
    assert titles(client, VIDEOS) == ["Наш офис"]
    assert client.delete(f"{VIDEOS}/{foreign.id}").status_code == 404
    assert client.delete(f"{VIDEOS}/{own['id']}").status_code == 204
    assert titles(client, VIDEOS) == []
    assert not list(media.glob("*"))


def test_admin_deletes_an_ai_video(client: TestClient, db: Session, admin: User):
    video = add_video(db, "ai", Section.fun)
    job = ProductionJob(
        section=Section.fun, request="x", status=JobStatus.published, video_id=video.id
    )
    db.add(job)
    db.commit()
    login(client, admin.email)
    assert client.delete(f"{VIDEOS}/{video.id}").status_code == 204
    db.refresh(job)
    assert (job.video_id, job.status) == (None, JobStatus.rejected)
