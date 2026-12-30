from collections.abc import Callable
from datetime import UTC, datetime, timedelta
from time import monotonic
from typing import Annotated

from fastapi import Depends

from app.config import settings

_started = monotonic()


def now() -> datetime:
    if settings.salary_demo_now is None:
        return datetime.now(UTC)
    return settings.salary_demo_now.astimezone(UTC) + timedelta(seconds=monotonic() - _started)


def get_clock() -> Callable[[], datetime]:
    return now


Clock = Annotated[Callable[[], datetime], Depends(get_clock)]
