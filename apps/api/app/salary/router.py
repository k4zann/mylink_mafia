from typing import Annotated

from fastapi import APIRouter, Depends, Header, HTTPException, status

from app.core.deps import CurrentUser, error_responses
from app.db import Db
from app.salary import service
from app.salary.clock import Clock
from app.salary.models import SalaryProfile, Withdrawal
from app.salary.schemas import CardOut, SalaryOut, WithdrawalIn, WithdrawalOut


def get_profile(db: Db, user: CurrentUser) -> SalaryProfile:
    profile = db.get(SalaryProfile, user.id)
    if profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Для вас нет данных о зарплате")
    return profile


Profile = Annotated[SalaryProfile, Depends(get_profile)]

router = APIRouter(prefix="/salary", tags=["salary"], responses=error_responses(401, 404))


@router.get("/current", operation_id="currentSalary")
def current_salary(db: Db, profile: Profile, clock: Clock) -> SalaryOut:
    return service.get_current(db, profile, clock())


@router.post(
    "/withdrawals",
    operation_id="withdrawSalary",
    status_code=status.HTTP_201_CREATED,
    response_model=WithdrawalOut,
    responses=error_responses(409, 422),
)
def withdraw(
    db: Db,
    profile: Profile,
    clock: Clock,
    data: WithdrawalIn,
    idempotency_key: Annotated[str, Header(min_length=1, max_length=255)],
) -> Withdrawal:
    """Repeating a key with the same body returns the first withdrawal and takes nothing more."""
    return service.withdraw(db, profile, idempotency_key, data, clock)


@router.post("/card/wallet", operation_id="addSalaryCardToWallet")
def add_card_to_wallet(db: Db, profile: Profile, clock: Clock) -> CardOut:
    """Simulation: only sets `in_wallet`. No card is issued and no wallet provider is called."""
    return service.add_card_to_wallet(db, profile, clock())
