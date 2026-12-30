from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Header
from fastapi.security import APIKeyHeader

from app.clock import Clock
from app.config import settings
from app.db import Db
from app.errors import ProblemError, problem_responses
from app.salary import service
from app.salary.models import Employee, Withdrawal
from app.salary.schemas import CardOut, SalaryOut, WithdrawalIn, WithdrawalOut

_employee_header = APIKeyHeader(
    name=settings.employee_header,
    auto_error=False,
    description="Employee id (UUID), set by the gateway after it authenticates the user.",
)


async def get_employee(
    db: Db, header: Annotated[str | None, Depends(_employee_header)]
) -> Employee:
    try:
        employee_id = UUID(header or "")
    except ValueError:
        raise ProblemError(401, "unauthenticated", "Missing or invalid employee header") from None
    employee = await db.get(Employee, employee_id)
    if employee is None:
        raise ProblemError(404, "employee_not_found", "Unknown employee")
    return employee


CurrentEmployee = Annotated[Employee, Depends(get_employee)]

router = APIRouter(prefix="/salary", tags=["salary"], responses=problem_responses(401, 404))


@router.get("/current")
async def current_salary(db: Db, employee: CurrentEmployee, clock: Clock) -> SalaryOut:
    return await service.get_current(db, employee, clock())


@router.post(
    "/withdrawals",
    status_code=201,
    response_model=WithdrawalOut,
    responses=problem_responses(409, 422),
)
async def withdraw(
    db: Db,
    employee: CurrentEmployee,
    clock: Clock,
    body: WithdrawalIn,
    idempotency_key: Annotated[str, Header(min_length=1, max_length=255)],
) -> Withdrawal:
    """Repeating a key with the same body returns the first withdrawal and takes nothing more."""
    return await service.withdraw(db, employee, idempotency_key, body, clock)


@router.post("/card/wallet")
async def add_card_to_wallet(db: Db, employee: CurrentEmployee, clock: Clock) -> CardOut:
    """Simulation: only sets `in_wallet`. No card is issued and no wallet provider is called."""
    await service.add_card_to_wallet(db, employee)
    return (await service.get_current(db, employee, clock())).card
