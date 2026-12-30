import secrets
from datetime import UTC, datetime, timedelta

from fastapi import APIRouter, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError

from app.config import settings
from app.core.deps import SESSION_COOKIE, CurrentSession, CurrentUser, error_responses
from app.core.models import AuthSession, Position, Role, User
from app.core.schemas import LoginIn, RegisterIn, SessionOut, UserOut
from app.core.security import hash_password, hash_token, verify_password
from app.db import Db

SESSION_LIFETIME = timedelta(days=30)

router = APIRouter(prefix="/auth", tags=["auth"])


def start_session(db: Db, user: User, response: Response) -> SessionOut:
    token = secrets.token_urlsafe(32)
    db.add(
        AuthSession(
            token_hash=hash_token(token),
            user_id=user.id,
            expires_at=datetime.now(UTC) + SESSION_LIFETIME,
        )
    )
    db.commit()
    response.set_cookie(
        SESSION_COOKIE,
        token,
        max_age=int(SESSION_LIFETIME.total_seconds()),
        httponly=True,
        samesite="lax",
        secure=settings.cookie_secure,
    )
    return SessionOut(
        access_token=token,
        token_type="bearer",  # noqa: S106
        user=UserOut.model_validate(user),
    )


@router.post(
    "/register",
    operation_id="register",
    status_code=status.HTTP_201_CREATED,
    responses=error_responses(409, 422),
)
def register(data: RegisterIn, response: Response, db: Db) -> SessionOut:
    position = db.get(Position, data.position_id)
    if position is None:
        raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Такой должности нет")
    user = User(
        email=data.email,
        password_hash=hash_password(data.password),
        name=data.name,
        role=Role.employee,
        position=position,
    )
    db.add(user)
    try:
        db.flush()
    except IntegrityError:
        raise HTTPException(
            status.HTTP_409_CONFLICT, "Пользователь с такой почтой уже есть"
        ) from None
    return start_session(db, user, response)


@router.post("/login", operation_id="login", responses=error_responses(401, 422))
def login(data: LoginIn, response: Response, db: Db) -> SessionOut:
    user = db.scalar(select(User).where(User.email == data.email))
    password_ok = verify_password(user.password_hash if user else None, data.password)
    if user is None or not password_ok:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Неверная почта или пароль")
    return start_session(db, user, response)


@router.post(
    "/logout",
    operation_id="logout",
    status_code=status.HTTP_204_NO_CONTENT,
    responses=error_responses(401),
)
def logout(session: CurrentSession, response: Response, db: Db) -> None:
    db.delete(session)
    db.commit()
    response.delete_cookie(
        SESSION_COOKIE, httponly=True, samesite="lax", secure=settings.cookie_secure
    )


@router.get("/me", operation_id="me", responses=error_responses(401))
def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)
