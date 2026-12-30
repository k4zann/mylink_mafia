from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, EmailStr, StringConstraints

from app.core.models import Role

Email = Annotated[EmailStr, AfterValidator(str.lower)]
NewPassword = Annotated[str, StringConstraints(min_length=8, max_length=128)]
PersonName = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)
]


class ErrorResponse(BaseModel):
    detail: str


class PositionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    has_physical_risk: bool


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: EmailStr
    name: str
    role: Role
    position: PositionOut


class SessionOut(BaseModel):
    access_token: str
    token_type: Literal["bearer"]
    user: UserOut


class RegisterIn(BaseModel):
    email: Email
    password: NewPassword
    name: PersonName
    position_id: int


class LoginIn(BaseModel):
    email: Email
    password: str


class PasswordResetIn(BaseModel):
    password: NewPassword
