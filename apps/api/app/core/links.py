from datetime import datetime

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.models import LinkEntry

# MyCity's company goal that is still being collected, if there is one.
OPEN_GOAL = text(
    "SELECT id FROM city_company_goals WHERE reached_at IS NULL ORDER BY id DESC LIMIT 1"
)


def pay(
    db: Session,
    now: datetime,
    key: str,
    amount: int,
    *,
    team_id: int | None = None,
    user_id: int | None = None,
) -> int:
    """Adds one ledger entry, negative when spending. The unique key allows it only once.

    A person's links count towards the company's open goal, or wait for the next one.
    """
    goal_id = db.scalar(OPEN_GOAL) if user_id is not None else None
    db.add(
        LinkEntry(
            team_id=team_id,
            user_id=user_id,
            goal_id=goal_id,
            amount=amount,
            key=key,
            created_at=now,
        )
    )
    return amount
