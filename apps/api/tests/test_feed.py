from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position, Role, User
from app.feed.models import Language, Section, SubtitleTrack, Video
from tests.conftest import add_user
from tests.test_auth import login

NOW = datetime.now(UTC)
FUN = "/api/feed/fun"
LEARNING = "/api/feed/learning"


def add_video(
    db: Session,
    title: str,
    section: Section = Section.learning,
    position: Position | None = None,
    published_at: datetime | None = NOW,
    topic: str = "Общение",
) -> Video:
    video = Video(
        section=section,
        title=title,
        topic=topic,
        positions=[position] if position else [],
        video_file=f"{title}.mp4",
        cover_file=f"{title}.jpg",
        duration_seconds=12,
        published_at=published_at,
        subtitles=[
            SubtitleTrack(language=language, lines=[{"start": 0, "end": 4, "text": title}])
            for language in Language
        ],
    )
    db.add(video)
    db.commit()
    return video


def titles(client: TestClient, url: str, **params: str | int) -> list[str]:
    response = client.get(url, params=params)
    assert response.status_code == 200, response.text
    return [video["title"] for video in response.json()]


@pytest.fixture
def developer(db: Session) -> User:
    position = Position(name="Фронтенд-разработчик", has_physical_risk=False)
    return add_user(db, position, "developer@example.com", Role.employee)


def test_feed_needs_sign_in(client: TestClient, db: Session):
    video = add_video(db, "clip")
    for path in ("fun", "learning", "topics", f"videos/{video.id}", f"videos/{video.id}/file"):
        assert client.get(f"/api/feed/{path}").status_code == 401


def test_fun_is_the_latest_set_and_the_same_for_everyone(
    client: TestClient, db: Session, employee: User, developer: User
):
    add_video(db, "older", Section.fun, published_at=NOW - timedelta(days=5))
    add_video(db, "first", Section.fun, published_at=NOW - timedelta(days=2))
    add_video(db, "second", Section.fun, published_at=NOW - timedelta(days=2))
    add_video(db, "draft", Section.fun, published_at=None)
    add_video(db, "planned", Section.fun, published_at=NOW + timedelta(days=1))
    add_video(db, "lesson")

    for user in (employee, developer):
        login(client, user.email)
        assert titles(client, FUN) == ["first", "second"]


def test_learning_shows_own_position_and_general_videos(
    client: TestClient, db: Session, employee: User, developer: User
):
    add_video(db, "general")
    add_video(db, "electrician", position=employee.position)
    add_video(db, "frontend", position=developer.position)
    add_video(db, "draft", published_at=None)

    login(client, employee.email)
    assert titles(client, LEARNING) == ["electrician", "general"]
    login(client, developer.email)
    assert titles(client, LEARNING) == ["frontend", "general"]
    # Browsing reaches the other position's videos.
    assert titles(client, LEARNING, position_id=employee.position_id) == ["electrician"]


def test_learning_search_and_topics(
    client: TestClient, db: Session, employee: User, developer: User
):
    add_video(db, "Кнопка или ссылка", position=developer.position, topic="Код")
    add_video(db, "Письмо 100%")
    login(client, employee.email)

    assert titles(client, LEARNING, q="ССЫЛКА кнопка") == ["Кнопка или ссылка"]
    assert titles(client, LEARNING, q="код") == ["Кнопка или ссылка"]
    assert titles(client, LEARNING, q="%") == ["Письмо 100%"]
    assert titles(client, LEARNING, topic="Общение") == ["Письмо 100%"]
    assert client.get("/api/feed/topics").json() == ["Код", "Общение"]


def test_watched_videos_move_to_the_end(client: TestClient, db: Session, employee: User):
    add_video(db, "old", published_at=NOW - timedelta(days=1))
    new = add_video(db, "new")
    login(client, employee.email)
    assert titles(client, LEARNING) == ["new", "old"]

    for _ in range(2):  # watching again is not an error
        assert client.put(f"/api/feed/videos/{new.id}/view").status_code == 204

    assert titles(client, LEARNING) == ["old", "new"]
    assert client.get(f"/api/feed/videos/{new.id}").json()["watched"] is True


def test_unpublished_video_is_not_found(client: TestClient, db: Session, employee: User):
    video = add_video(db, "draft", published_at=None)
    login(client, employee.email)
    for path in ("", "/file", "/cover"):
        assert client.get(f"/api/feed/videos/{video.id}{path}").status_code == 404
    assert client.put(f"/api/feed/videos/{video.id}/view").status_code == 404


def test_video_file_supports_seeking(
    client: TestClient,
    db: Session,
    employee: User,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr(settings, "media_dir", tmp_path)
    (tmp_path / "clip.mp4").write_bytes(b"0123456789")
    video = add_video(db, "clip")
    login(client, employee.email)

    response = client.get(f"/api/feed/videos/{video.id}/file", headers={"Range": "bytes=2-4"})

    assert response.status_code == 206
    assert response.content == b"234"
