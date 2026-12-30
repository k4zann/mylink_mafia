from collections.abc import Iterator
from threading import Event, Thread

import pytest
from procrastinate.testing import InMemoryConnector
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db import engine
from app.feed.models import JobStatus, ProductionJob, Section
from app.feed.production import queue
from app.feed.production.pipeline import INTERRUPTED, only_producer


@pytest.fixture
def messages() -> Iterator[InMemoryConnector]:
    connector = InMemoryConnector()
    with queue.app.replace_connector(connector):
        yield connector


@pytest.fixture
def produced(monkeypatch: pytest.MonkeyPatch) -> list[int]:
    """Replaces the pipeline, and lists the jobs it was given."""
    jobs: list[int] = []

    def produce(db: Session, job: ProductionJob) -> None:
        assert job.status == JobStatus.producing
        jobs.append(job.id)
        job.status = JobStatus.review
        db.commit()

    monkeypatch.setattr(queue, "produce", produce)
    return jobs


def add_job(db: Session, status: JobStatus = JobStatus.queued) -> ProductionJob:
    job = ProductionJob(section=Section.fun, request="Тема", status=status, results={})
    db.add(job)
    db.commit()
    return job


def run_worker() -> None:
    queue.app.run_worker(wait=False, install_signal_handlers=False)


def test_worker_makes_a_queued_video_once(
    db: Session, messages: InMemoryConnector, produced: list[int]
):
    job = add_job(db)
    queue.enqueue(job.id)
    queue.enqueue(job.id)
    run_worker()
    assert produced == [job.id]
    assert [message["status"] for message in messages.jobs.values()] == ["succeeded"] * 2


@pytest.mark.parametrize("status", [s for s in JobStatus if s != JobStatus.queued])
def test_job_that_is_not_queued_is_skipped(db: Session, produced: list[int], status: JobStatus):
    queue.make_video(add_job(db, status).id)
    queue.make_video(999)
    assert produced == []


def test_recover_fails_interrupted_jobs_and_keeps_queued_ones(
    db: Session, messages: InMemoryConnector, produced: list[int]
):
    interrupted, queued = add_job(db, JobStatus.producing), add_job(db)
    queue.recover()
    run_worker()
    db.expire_all()
    assert (interrupted.status, interrupted.error) == (JobStatus.failed, INTERRUPTED)
    assert produced == [queued.id]


def test_only_one_video_is_made_at_a_time(db: Session):
    entered = Event()

    def second() -> None:
        with only_producer():
            entered.set()

    thread = Thread(target=second)
    with only_producer():
        job = add_job(db, JobStatus.producing)
        thread.start()
        assert not entered.wait(0.2)
        db.refresh(job)
        assert job.status == JobStatus.producing  # the waiting one must not mark it as failed
    thread.join(5)
    assert entered.is_set()


def test_enqueue_works_without_opening_procrastinate(db: Session):
    thread = Thread(target=queue.enqueue, args=[7])
    thread.start()
    thread.join()
    with engine.begin() as connection:
        rows = connection.execute(
            text("DELETE FROM procrastinate_jobs RETURNING task_name, args, status::text")
        ).all()
    assert [tuple(row) for row in rows] == [("make_video", {"job_id": 7}, "todo")]
