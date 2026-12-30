from collections.abc import Sequence

from fastapi import APIRouter
from sqlalchemy import select

from app.core.models import Position
from app.core.schemas import PositionOut
from app.db import Db

router = APIRouter(prefix="/positions", tags=["positions"])


@router.get("", operation_id="listPositions", response_model=list[PositionOut])
def list_positions(db: Db) -> Sequence[Position]:
    return db.scalars(select(Position).order_by(Position.id)).all()
