import logging

from procrastinate import App, PsycopgConnector
from sqlalchemy import make_url

from app.config import settings

logger = logging.getLogger(__name__)

# Procrastinate takes a plain libpq URL, without SQLAlchemy's "+psycopg".
conninfo = (
    make_url(settings.database_url)
    .set(drivername="postgresql")
    .render_as_string(hide_password=False)
)
app = App(connector=PsycopgConnector(conninfo=conninfo))


@app.task(name="ping")
def ping() -> str:
    """Check that the worker runs: `uv run procrastinate --app=app.worker.app defer ping`."""
    logger.info("pong")
    return "pong"
