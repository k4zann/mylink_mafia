"""What every change in the city shares: the lock, one commit, payments and notifications."""

from collections.abc import Callable, Iterable
from datetime import datetime
from functools import wraps
from typing import Concatenate

from fastapi import HTTPException, status
from sqlalchemy import func, insert, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.city import catalog
from app.city.models import (
    Award,
    LinkEntry,
    News,
    Notification,
)
from app.city.reads import City, load_city
from app.city.schemas import NewsKind, ResultOut

CITY_LOCK = 2026_12_30  # any number that no other code locks


def forbidden(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_403_FORBIDDEN, detail)


def not_found(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_404_NOT_FOUND, detail)


def conflict(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_409_CONFLICT, detail)


def invalid(detail: str) -> HTTPException:
    return HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, detail)


def action[**P](
    change: Callable[Concatenate[Session, P], ResultOut],
) -> Callable[Concatenate[Session, P], ResultOut]:
    """Saves everything the function changed, or nothing.

    The lock already makes repeated requests wait. A unique key is the last defence.
    """

    @wraps(change)
    def run(db: Session, /, *args: P.args, **kwargs: P.kwargs) -> ResultOut:
        try:
            result = change(db, *args, **kwargs)
            db.commit()
        except IntegrityError:
            db.rollback()
            raise conflict("Это уже сделано. Обновите страницу") from None
        return result

    return run


# --- The lock ---


def lock_city(db: Session) -> City:
    """Makes changes wait for each other until commit, then reads the city again.

    One lock is enough for one company. It is not a row lock, because a reset replaces every row.
    """
    db.execute(select(func.pg_advisory_xact_lock(CITY_LOCK)))
    db.expire_all()  # everything read before the lock may be old
    return load_city(db)


# --- Changes used by several actions ---


def pay(
    db: Session,
    now: datetime,
    key: str,
    amount: int,
    *,
    team_id: int | None = None,
    user_id: int | None = None,
) -> int:
    """Adds one ledger entry, negative when spending. The unique key allows it only once."""
    db.add(LinkEntry(team_id=team_id, user_id=user_id, amount=amount, key=key, created_at=now))
    return amount


def notify(
    db: Session, now: datetime, user_ids: Iterable[int], kind: str, text: str, href: str | None
) -> None:
    rows = [
        {"user_id": user_id, "kind": kind, "text": text, "href": href, "created_at": now}
        for user_id in user_ids
    ]
    if rows:
        db.execute(insert(Notification), rows)


def publish(
    db: Session,
    city: City,
    kind: NewsKind,
    title: str,
    text: str = "",
    *,
    team_id: int | None = None,
    user_id: int | None = None,
) -> None:
    """Adds a line to "Сегодня". It must never name a person for a problem."""
    db.add(
        News(day=city.today, kind=kind, title=title, text=text, team_id=team_id, user_id=user_id)
    )


def grant_award(db: Session, now: datetime, key: str, user_id: int) -> None:
    """Gives a personal award from the system, so nobody has to collect it."""
    award = db.scalar(select(Award).where(Award.key == key, Award.user_id == user_id))
    if award is None:
        award = Award(key=key, user_id=user_id, progress=0)
        db.add(award)
    award.progress = catalog.AWARDS[key].goal
    award.collected_at = award.collected_at or now


def advance_award(
    city: City, key: str, *, team_id: int | None = None, user_id: int | None = None
) -> str | None:
    """Adds 1 to an award up to its goal. Returns a message when that makes it ready."""
    award = next(
        (a for a in city.awards if (a.key, a.team_id, a.user_id) == (key, team_id, user_id)), None
    )
    info = catalog.AWARDS[key]
    if award is None or award.progress >= info.goal:
        return None
    award.progress += 1
    return f"Награду «{info.name}» можно забрать" if award.progress == info.goal else None


def sentence(*parts: str | None) -> str | None:
    """Joins the parts that exist into one detail."""
    return ". ".join(part for part in parts if part) or None
