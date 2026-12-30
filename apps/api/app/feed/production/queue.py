"""Hands production jobs to the worker."""

import logging

from procrastinate import App, PsycopgConnector
from sqlalchemy import make_url, select, update

from app.config import settings
from app.db import SessionLocal, engine
from app.feed.models import JobStatus, ProductionJob
from app.feed.production.pipeline import only_producer, produce

logger = logging.getLogger(__name__)

# Procrastinate takes a plain libpq URL, without SQLAlchemy's "+psycopg".
conninfo = (
    make_url(settings.database_url)
    .set(drivername="postgresql")
    .render_as_string(hide_password=False)
)
app = App(connector=PsycopgConnector(conninfo=conninfo))


def enqueue(job_id: int) -> None:
    """Asks the worker to run the job's remaining steps. Call it after committing the job."""
    # Lending our own connection means the web app never has to open Procrastinate's.
    with engine.begin() as connection:
        make_video.configure(connection=connection.connection.driver_connection).defer(
            job_id=job_id
        )


@app.task(name="make_video")
def make_video(job_id: int) -> None:
    """Procrastinate runs this in a thread, so the worker's heartbeat continues."""
    with only_producer(), SessionLocal() as db:
        taken = db.scalar(
            update(ProductionJob)
            .where(ProductionJob.id == job_id, ProductionJob.status == JobStatus.queued)
            .values(status=JobStatus.producing)
            .returning(ProductionJob.id)
        )
        db.commit()
        if taken is None:
            logger.info("Job %s is not queued; skipping it", job_id)
            return
        produce(db, db.get_one(ProductionJob, job_id))


def recover() -> None:
    """Cleans up after a worker that was stopped. Call it before starting the worker."""
    with only_producer():
        pass  # taking the turn marks interrupted jobs as failed
    # A message can be lost between creating a job and starting it. Extra messages are skipped.
    with SessionLocal() as db:
        queued = db.scalars(
            select(ProductionJob.id)
            .where(ProductionJob.status == JobStatus.queued)
            .order_by(ProductionJob.id)
        ).all()
    for job_id in queued:
        enqueue(job_id)
