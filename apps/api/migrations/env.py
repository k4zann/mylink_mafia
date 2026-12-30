from collections.abc import MutableMapping
from typing import Any

from alembic import context

import app.city.models  # noqa: F401
import app.core.models  # noqa: F401  registers the tables on Base.metadata
import app.feed.models  # noqa: F401
import app.grading.models  # noqa: F401
import app.salary.models  # noqa: F401
from app.db import Base, engine


def include_name(
    name: str | None, type_: str, parent_names: MutableMapping[Any, str | None]
) -> bool:
    # Procrastinate's tables have no models; without this, autogenerate would drop them.
    return not (type_ == "table" and name and name.startswith("procrastinate_"))


with engine.connect() as connection:
    context.configure(
        connection=connection, target_metadata=Base.metadata, include_name=include_name
    )
    with context.begin_transaction():
        context.run_migrations()
