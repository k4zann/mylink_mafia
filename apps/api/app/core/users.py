from collections.abc import Sequence

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, select

from app.core.deps import error_responses, require_admin
from app.core.models import AuthSession, User
from app.core.schemas import PasswordResetIn, UserOut
from app.core.security import hash_password
from app.db import Db

router = APIRouter(
    prefix="/users",
    tags=["users"],
    dependencies=[Depends(require_admin)],
    responses=error_responses(401, 403),
)


@router.get("", operation_id="listUsers", response_model=list[UserOut])
def list_users(db: Db) -> Sequence[User]:
    return db.scalars(select(User).order_by(User.id)).all()


@router.put(
    "/{user_id}/password",
    operation_id="resetPassword",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses(404, 422),
)
def reset_password(user_id: int, data: PasswordResetIn, db: Db) -> None:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Пользователь не найден")
    user.password_hash = hash_password(data.password)
    db.execute(delete(AuthSession).where(AuthSession.user_id == user.id))
    db.commit()
