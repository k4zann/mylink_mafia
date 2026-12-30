from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.city.models import CityState
from app.city.rules import ALMATY, DAY_END, DAY_START, at


def get_state(db: Session) -> CityState:
    state = db.get(CityState, 1)
    if state is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Город ещё не построен")
    return state


def city_now(state: CityState) -> datetime:
    """Demo time. It stops at the end of the workday, so a day changes only on request."""
    moment = state.clock_start + (datetime.now(UTC) - state.started_at)
    moment = moment.astimezone(ALMATY)
    day_end = at(state.clock_start.astimezone(ALMATY).date(), DAY_END)
    return min(moment, day_end)


def start_day(state: CityState, day: datetime) -> None:
    state.clock_start = at(day.astimezone(ALMATY).date(), DAY_START)
    state.started_at = datetime.now(UTC)
