from fastapi import APIRouter
from sqlalchemy import select

from app.core.models import Position
from app.core.schemas import PositionOut
from app.db import Db

router = APIRouter(prefix="/positions", tags=["positions"])


@router.get("", operation_id="listPositions")
def list_positions(db: Db) -> list[PositionOut]:
    return db.scalars(select(Position).order_by(Position.id)).all()
