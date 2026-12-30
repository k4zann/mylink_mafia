from datetime import datetime

from sqlalchemy.orm import Session

from app.core.models import LinkEntry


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
