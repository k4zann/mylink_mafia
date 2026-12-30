import os
from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.config import settings
from app.core.models import Position, Role, User
from app.db import SessionLocal
from app.feed.models import JobStatus, ProductionJob, Section, Video
from app.feed.production import assembly, pipeline, queue
from tests.conftest import add_user
from tests.test_auth import login
from tests.test_feed import add_video

JOBS = "/api/feed/studio/jobs"
ACTIONS = ("publish", "reject", "retry", "regenerate", "continue", "drawings/hero/redraw")
STORY = {
    "title": "Проверка кабеля",
    "topic": "Кабель",
    "visual_style": "Soft clay.",
    "drawings": [
        {"id": "room", "kind": "place", "name": "Цех", "description": "A room", "based_on": None},
        {"id": "hero", "kind": "figure", "name": "Ерлан", "description": "A man", "based_on": None},
    ],
    "shots": [
        {
            "line": "Отключите ток.",
            "headline": "Стоп",
            "place": "room",
            "figures": [
                {
                    "drawing": "hero",
                    "side": "center",
                    "size": "medium",
                    "entrance": "pop",
                    "action": "breathe",
                }
            ],
            "camera": "push_in",
            "effect": "none",
        }
    ],
}
LEGACY = {
    "title": "Проверка кабеля",
    "scenes": [{"headline": "Стоп", "narration": "Отключите ток.", "picture": "A cable"}],
}


@pytest.fixture(autouse=True)
def enqueued(monkeypatch: pytest.MonkeyPatch) -> list[int]:
    """The ids given to the worker. Each job must already be committed as queued."""
    ids: list[int] = []

    def enqueue(job_id: int) -> None:
        with SessionLocal() as other:
            assert other.get_one(ProductionJob, job_id).status == JobStatus.queued
        ids.append(job_id)

    monkeypatch.setattr(queue, "enqueue", enqueue)
    return ids


@pytest.fixture(autouse=True)
def folders(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(settings, "production_dir", tmp_path / "production")
    monkeypatch.setattr(settings, "media_dir", tmp_path)


@pytest.fixture
def expert(db: Session, position: Position) -> User:
    return add_user(db, position, "expert@example.com", Role.expert)


def add_job(
    db: Session,
    section: Section = Section.learning,
    safety: bool = False,
    position: Position | None = None,
    status: JobStatus = JobStatus.review,
    step: str | None = None,
    script: dict | None = None,
    results: dict | None = None,
) -> ProductionJob:
    """A job with a story, and with an unpublished video when it is in review."""
    job = ProductionJob(
        section=section,
        position=position,
        request="Как проверить кабель",
        status=status,
        step=step,
        results={"script": (script or STORY) | {"is_safety_lesson": safety, "edited": False}}
        | (results or {}),
    )
    db.add(job)
    db.flush()
    if status == JobStatus.review:
        job.video_id = add_video(db, f"ai-{job.id}", section, position, published_at=None).id
    db.commit()
    return job


def add_animated_job(db: Session, **options) -> ProductionJob:
    """A job whose pictures and voice are ready."""
    voice = {"times": [[0.0, 2.5]]}
    lines = {"lines": ["Токты өшіріңіз."]}
    job = add_job(db, results={"pictures": {}, "translation": lines, "voice": voice}, **options)
    for name in ("room", "hero"):
        draw(job, name)
    pipeline.voice_file(job, 0).write_bytes(b"voice")
    return job


def draw(job: ProductionJob, name: str) -> Path:
    path = pipeline.drawing_file(job, name)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(name.encode())
    return path


def act(client: TestClient, job: ProductionJob, action: str) -> int:
    body = {} if action.endswith("redraw") else None
    return client.post(f"{JOBS}/{job.id}/{action}", json=body).status_code


def save(client: TestClient, job: ProductionJob, **changes) -> int:
    return client.put(f"{JOBS}/{job.id}/story", json=STORY | changes).status_code


def test_employee_is_refused_everywhere(client: TestClient, db: Session, employee: User):
    job = add_job(db, safety=True)
    login(client, employee.email)
    body = {"section": "fun", "request": "Шутка"}
    assert client.post(JOBS, json=body).status_code == 403
    files = ("", "/video", "/cover", "/drawings/hero", "/preview/index.html")
    for path in ("", *(f"/{job.id}{file}" for file in files)):
        assert client.get(JOBS + path).status_code == 403
    assert save(client, job) == 403
    for action in ACTIONS:
        assert act(client, job, action) == 403


def test_admin_creates_a_job(
    client: TestClient, admin: User, position: Position, enqueued: list[int]
):
    login(client, admin.email)
    body = {"section": "learning", "request": " Кабель ", "position_id": position.id}

    response = client.post(JOBS, json=body)

    assert response.status_code == 201
    job = response.json()
    assert (job["status"], job["request"]) == ("queued", "Кабель")
    assert job["position"]["id"] == position.id
    assert job["title"] is job["is_safety_lesson"] is job["video_id"] is None
    assert job["can_publish"] is False
    assert enqueued == [job["id"]]
    detail = client.get(f"{JOBS}/{job['id']}").json()
    assert detail == job | {
        "story": None,
        "translation": None,
        "drawings": [],
        "preview_url": None,
        "video_url": None,
        "cover_url": None,
    }


@pytest.mark.parametrize(("section", "position_id"), [("fun", 1), ("learning", 999)])
def test_create_rejects_a_wrong_position(
    client: TestClient, admin: User, enqueued: list[int], section: str, position_id: int
):
    login(client, admin.email)
    body = {"section": section, "request": "Кабель", "position_id": position_id}
    response = client.post(JOBS, json=body)
    assert response.status_code == 422
    assert isinstance(response.json()["detail"], str)
    assert enqueued == []


def test_expert_sees_only_safety_lessons_they_may_approve(
    client: TestClient, db: Session, admin: User, expert: User, position: Position
):
    other = Position(name="Кладовщик", has_physical_risk=True)
    own = add_job(db, safety=True, position=position)
    general = add_job(db, safety=True)
    hidden = [
        add_job(db, safety=True, position=other),
        add_job(db, safety=True, position=position, status=JobStatus.published),
        add_job(db, position=position),
        add_job(db, Section.fun),
    ]

    login(client, expert.email)
    jobs = client.get(JOBS).json()
    assert [job["id"] for job in jobs] == [general.id, own.id]
    assert all(job["can_publish"] for job in jobs)
    for job in hidden:
        for path in ("", "/video", "/cover", "/drawings/hero", "/preview/index.html"):
            assert client.get(f"{JOBS}/{job.id}{path}").status_code == 404
        assert act(client, job, "publish") == act(client, job, "reject") == 404
    assert client.post(JOBS, json={"section": "fun", "request": "Шутка"}).status_code == 403
    for action in ("retry", "regenerate", "continue", "drawings/hero/redraw"):
        assert act(client, own, action) == 403
    assert save(client, own) == 403

    login(client, admin.email)
    can_publish = {job["id"]: job["can_publish"] for job in client.get(JOBS).json()}
    assert len(can_publish) == 6
    assert [id for id, allowed in can_publish.items() if allowed] == [hidden[3].id, hidden[2].id]


def test_safety_lesson_needs_an_expert(
    client: TestClient, db: Session, admin: User, expert: User, position: Position
):
    job = add_job(db, safety=True, position=position)
    video_url = f"/api/feed/videos/{job.video_id}"

    login(client, admin.email)
    assert act(client, job, "publish") == 403
    assert client.get(video_url).status_code == 404

    login(client, expert.email)
    response = client.post(f"{JOBS}/{job.id}/publish")
    assert response.status_code == 200
    assert (response.json()["status"], response.json()["can_publish"]) == ("published", False)
    assert client.get(video_url).status_code == 200


@pytest.mark.parametrize("role", [Role.admin, Role.expert])
def test_rejected_video_stays_unpublished(
    client: TestClient, db: Session, position: Position, role: Role
):
    user = add_user(db, position, "reviewer@example.com", role)
    job = add_job(db, safety=True, position=position)
    login(client, user.email)
    assert act(client, job, "reject") == 200
    db.refresh(job)
    assert job.status == JobStatus.rejected
    assert db.get_one(Video, job.video_id).published_at is None


def test_fifth_fun_video_of_the_day_is_refused(client: TestClient, db: Session, admin: User):
    now = datetime.now(UTC)
    add_video(db, "yesterday", Section.fun, published_at=now - timedelta(days=1))
    for i in range(3):
        add_video(db, f"today-{i}", Section.fun, published_at=now)
    jobs = [add_job(db, Section.fun) for _ in range(3)]
    login(client, admin.email)

    with ThreadPoolExecutor() as pool:
        codes = list(pool.map(lambda job: act(client, job, "publish"), jobs))

    assert sorted(codes) == [200, 409, 409]
    assert act(client, add_job(db), "publish") == 200  # Learning has no limit


def test_only_one_of_simultaneous_actions_succeeds(client: TestClient, db: Session, admin: User):
    job = add_job(db, Section.fun)
    login(client, admin.email)
    with ThreadPoolExecutor() as pool:
        codes = list(pool.map(lambda action: act(client, job, action), ["publish", "reject"] * 2))
    assert sorted(codes) == [200, 409, 409, 409]


@pytest.mark.parametrize(
    ("status", "refused"),
    [
        (JobStatus.queued, ACTIONS),
        (JobStatus.producing, ACTIONS),
        (JobStatus.published, ACTIONS),
        (JobStatus.draft, ("publish", "retry")),
        (JobStatus.review, ("retry", "continue")),
        (JobStatus.rejected, tuple(action for action in ACTIONS if action != "regenerate")),
        (JobStatus.failed, ("publish", "reject", "continue")),
    ],
)
def test_wrong_status_is_a_conflict(
    client: TestClient, db: Session, admin: User, status: JobStatus, refused: tuple[str, ...]
):
    job = add_job(db, status=status)
    login(client, admin.email)
    for action in refused:
        assert act(client, job, action) == 409, action
    if "drawings/hero/redraw" in refused:
        assert save(client, job, title="Другое") == 409


def test_retry_keeps_saved_results(
    client: TestClient, db: Session, admin: User, enqueued: list[int]
):
    job = add_job(db, status=JobStatus.failed)
    job.step, job.error = "voice", "Нет голоса"
    db.commit()
    results = job.results
    login(client, admin.email)

    response = client.post(f"{JOBS}/{job.id}/retry")

    assert response.status_code == 200
    assert (response.json()["status"], response.json()["error"]) == ("queued", None)
    assert response.json()["step"] == "voice"  # the studio shows where it will continue
    assert enqueued == [job.id]
    db.refresh(job)
    assert job.results == results


@pytest.mark.parametrize(
    ("before", "after"),
    [
        (JobStatus.draft, JobStatus.rejected),
        (JobStatus.review, JobStatus.rejected),
        (JobStatus.rejected, JobStatus.rejected),
        (JobStatus.failed, JobStatus.failed),
    ],
)
def test_regenerate_starts_a_new_job(
    client: TestClient,
    db: Session,
    admin: User,
    position: Position,
    enqueued: list[int],
    before: JobStatus,
    after: JobStatus,
):
    old = add_job(db, safety=True, position=position, status=before)
    login(client, admin.email)

    response = client.post(f"{JOBS}/{old.id}/regenerate")

    assert response.status_code == 201
    new = response.json()
    assert new["id"] != old.id
    assert (new["section"], new["request"]) == (old.section, old.request)
    assert new["position"]["id"] == position.id
    assert (new["status"], new["title"], new["video_id"]) == ("queued", None, None)
    assert enqueued == [new["id"]]
    db.refresh(old)
    assert old.status == after


def test_finished_video_can_be_watched_before_publishing(
    client: TestClient, db: Session, admin: User
):
    job = add_job(db, Section.fun)
    (settings.media_dir / f"ai-{job.id}.mp4").write_bytes(b"video")
    (settings.media_dir / f"ai-{job.id}.jpg").write_bytes(b"cover")
    login(client, admin.email)

    detail = client.get(f"{JOBS}/{job.id}").json()

    assert client.get(detail["video_url"]).content == b"video"
    assert client.get(detail["cover_url"]).content == b"cover"
    assert client.get(f"{JOBS}/{add_job(db, status=JobStatus.failed).id}/video").status_code == 404


def test_detail_grows_with_each_stage(client: TestClient, db: Session, admin: User):
    job = add_job(db, status=JobStatus.producing, step="pictures")
    login(client, admin.email)

    def detail() -> dict:
        return client.get(f"{JOBS}/{job.id}").json()

    assert detail()["story"] == STORY
    assert detail()["drawings"] == [{"id": "room", "url": None}, {"id": "hero", "url": None}]
    assert client.get(f"{JOBS}/{job.id}/drawings/hero").status_code == 404

    draw(job, "room")
    room, hero = detail()["drawings"]
    assert client.get(room["url"]).content == b"room"
    assert hero["url"] is detail()["preview_url"] is detail()["translation"] is None
    assert client.get(f"{JOBS}/{job.id}/preview/index.html").status_code == 404

    ready = client.get(f"{JOBS}/{add_animated_job(db, status=JobStatus.draft).id}").json()
    assert ready["translation"] == ["Токты өшіріңіз."]
    assert client.get(ready["preview_url"]).status_code == 200
    assert ready["video_url"] is ready["cover_url"] is None


def test_redrawn_picture_gets_a_new_address(client: TestClient, db: Session, admin: User):
    job = add_job(db, status=JobStatus.draft)
    path = draw(job, "hero")
    login(client, admin.email)
    urls = set()
    for time in (1_000, 2_000):
        os.utime(path, (time, time))
        urls.add(client.get(f"{JOBS}/{job.id}").json()["drawings"][1]["url"])
    assert len(urls) == 2


def test_video_made_before_stories_still_opens(client: TestClient, db: Session, admin: User):
    job = add_job(db, script=LEGACY)
    login(client, admin.email)
    detail = client.get(f"{JOBS}/{job.id}").json()
    assert detail["title"] == "Проверка кабеля"
    assert (detail["story"], detail["drawings"], detail["preview_url"]) == (None, [], None)
    assert detail["video_url"]
    for path in ("drawings/hero", "preview/index.html"):
        assert client.get(f"{JOBS}/{job.id}/{path}").status_code == 404
    assert save(client, job) == act(client, job, "drawings/hero/redraw") == 409
    assert act(client, job, "publish") == 200


@pytest.mark.parametrize("step", ["script", "pictures", "voice"])
def test_continue_accepts_the_current_step(
    client: TestClient, db: Session, admin: User, enqueued: list[int], step: str
):
    job = add_job(db, status=JobStatus.draft, step=step)
    before = job.results
    login(client, admin.email)
    assert act(client, job, "continue") == 200
    assert act(client, job, "continue") == 409
    assert enqueued == [job.id]
    db.refresh(job)
    assert job.results == before | {"accepted": step}


@pytest.mark.parametrize("status", [JobStatus.draft, JobStatus.failed, JobStatus.review])
def test_changed_story_becomes_a_draft(
    client: TestClient, db: Session, admin: User, enqueued: list[int], status: JobStatus
):
    job = add_animated_job(db, status=status)
    login(client, admin.email)

    response = client.put(f"{JOBS}/{job.id}/story", json=STORY | {"title": "Новое"})

    assert response.status_code == 200
    detail = response.json()
    assert (detail["status"], detail["title"], detail["video_id"]) == ("draft", "Новое", None)
    assert detail["story"]["title"] == "Новое"
    assert enqueued == []


def test_unchanged_story_keeps_the_finished_video(client: TestClient, db: Session, admin: User):
    job = add_animated_job(db)
    before = (job.status, job.results, job.video_id)
    login(client, admin.email)
    assert save(client, job) == 200
    db.refresh(job)
    assert (job.status, job.results, job.video_id) == before


def test_redraw_sends_the_job_to_the_worker(
    client: TestClient, db: Session, admin: User, enqueued: list[int]
):
    job = add_animated_job(db)
    login(client, admin.email)
    assert act(client, job, "drawings/nobody/redraw") == 404
    assert enqueued == []

    response = client.post(
        f"{JOBS}/{job.id}/drawings/hero/redraw", json={"description": "A tall man"}
    )

    assert response.status_code == 200
    detail = response.json()
    assert (detail["status"], detail["preview_url"]) == ("queued", None)
    assert detail["story"]["drawings"][1]["description"] == "A tall man"
    assert detail["drawings"][0]["url"]
    assert enqueued == [job.id]


def test_expert_checks_the_pictures_and_animation(client: TestClient, db: Session, expert: User):
    job = add_animated_job(db, safety=True)
    login(client, expert.email)
    detail = client.get(f"{JOBS}/{job.id}").json()
    assert client.get(detail["preview_url"]).status_code == 200
    assert client.get(detail["drawings"][1]["url"]).content == b"hero"


def test_preview_files(client: TestClient, db: Session, admin: User, monkeypatch):
    job = add_animated_job(db)
    calls = []
    monkeypatch.setattr(
        assembly, "page", lambda *args, **options: calls.append((args, options)) or "<p>Страница"
    )
    login(client, admin.email)
    preview = f"{JOBS}/{job.id}/preview"

    page = client.get(f"{preview}/index.html")
    assert page.text == "<p>Страница"
    assert page.headers["content-type"].startswith("text/html")
    assert page.headers["cache-control"] == "no-store"
    assert "script-src 'self';" in page.headers["content-security-policy"]
    assert "default-src 'none'" in page.headers["content-security-policy"]
    assert "frame-ancestors 'self'" in page.headers["content-security-policy"]
    assert calls == [((pipeline.story_of(job), [(0.0, 2.5)]), {"preview": True})]

    for name, content in (("hero.png", b"hero"), ("voice-0.wav", b"voice")):
        file = client.get(f"{preview}/{name}")
        assert (file.content, file.headers["cache-control"]) == (content, "private, no-cache")
        assert file.headers["etag"]


@pytest.mark.parametrize(
    "name", ["secret.txt", "..%2Fsecret.txt", "%2E%2E%2Fsecret.txt", "..%5Csecret.txt", "video.mp4"]
)
def test_preview_serves_only_its_own_files(client: TestClient, db: Session, admin: User, name: str):
    job = add_animated_job(db)
    folder = pipeline.drawing_file(job, "hero").parent
    for path in (folder / "secret.txt", folder.parent / "secret.txt", folder / "video.mp4"):
        path.write_bytes(b"secret")
    login(client, admin.email)
    assert client.get(f"{JOBS}/{job.id}/preview/{name}").status_code == 404
