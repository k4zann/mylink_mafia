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
from app.feed.production import queue
from tests.conftest import add_user
from tests.test_auth import login
from tests.test_feed import add_video

JOBS = "/api/feed/studio/jobs"
ACTIONS = ("publish", "reject", "retry", "regenerate")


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


@pytest.fixture
def expert(db: Session, position: Position) -> User:
    return add_user(db, position, "expert@example.com", Role.expert)


def add_job(
    db: Session,
    section: Section = Section.learning,
    safety: bool = False,
    position: Position | None = None,
    status: JobStatus = JobStatus.review,
) -> ProductionJob:
    """A job with a script, and with an unpublished video when it is in review."""
    script = {
        "title": "Проверка кабеля",
        "is_safety_lesson": safety,
        "scenes": [{"headline": "Стоп", "narration": "Отключите ток.", "picture": "A cable"}],
    }
    job = ProductionJob(
        section=section,
        position=position,
        request="Как проверить кабель",
        status=status,
        results={"script": script, "translation": {"lines": ["Токты өшіріңіз."]}},
    )
    db.add(job)
    db.flush()
    if status == JobStatus.review:
        job.video_id = add_video(db, f"ai-{job.id}", section, position, published_at=None).id
    db.commit()
    return job


def act(client: TestClient, job: ProductionJob, action: str) -> int:
    return client.post(f"{JOBS}/{job.id}/{action}").status_code


def test_employee_is_refused_everywhere(client: TestClient, db: Session, employee: User):
    job = add_job(db, safety=True)
    login(client, employee.email)
    body = {"section": "fun", "request": "Шутка"}
    assert client.post(JOBS, json=body).status_code == 403
    for path in ("", f"/{job.id}", f"/{job.id}/video", f"/{job.id}/cover"):
        assert client.get(JOBS + path).status_code == 403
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
    assert detail == job | {"scenes": [], "video_url": None, "cover_url": None}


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
        for path in ("", "/video", "/cover"):
            assert client.get(f"{JOBS}/{job.id}{path}").status_code == 404
        assert act(client, job, "publish") == act(client, job, "reject") == 404
    assert client.post(JOBS, json={"section": "fun", "request": "Шутка"}).status_code == 403
    assert act(client, own, "retry") == act(client, own, "regenerate") == 403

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
        (JobStatus.review, ("retry",)),
        (JobStatus.rejected, ("publish", "reject", "retry")),
        (JobStatus.failed, ("publish", "reject")),
    ],
)
def test_wrong_status_is_a_conflict(
    client: TestClient, db: Session, admin: User, status: JobStatus, refused: tuple[str, ...]
):
    job = add_job(db, status=status)
    login(client, admin.email)
    for action in refused:
        assert act(client, job, action) == 409, action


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


def test_preview_of_an_unpublished_video(
    client: TestClient,
    db: Session,
    admin: User,
    tmp_path: Path,
    monkeypatch: pytest.MonkeyPatch,
):
    monkeypatch.setattr(settings, "media_dir", tmp_path)
    job = add_job(db, Section.fun)
    (tmp_path / f"ai-{job.id}.mp4").write_bytes(b"video")
    (tmp_path / f"ai-{job.id}.jpg").write_bytes(b"cover")
    login(client, admin.email)

    detail = client.get(f"{JOBS}/{job.id}").json()

    assert detail["title"] == "Проверка кабеля"
    assert detail["scenes"] == [
        {"headline": "Стоп", "narration": "Отключите ток.", "translation": "Токты өшіріңіз."}
    ]
    assert client.get(detail["video_url"]).content == b"video"
    assert client.get(detail["cover_url"]).content == b"cover"
    assert client.get(f"{JOBS}/{add_job(db, status=JobStatus.failed).id}/video").status_code == 404
