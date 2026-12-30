"""Thanks for work, and wishes on birthdays and work anniversaries. Neither gives links."""

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.city.catalog import THANKS_REASONS
from app.city.models import CityEmployee, Thanks
from app.city.reads import THANKS_A_DAY, City, occasion
from app.city.schemas import ResultOut, ThanksIn, WishIn
from app.city.writes import action, conflict, invalid, lock_city, not_found, notify, sentence


@action
def thank(db: Session, employee: CityEmployee, data: ThanksIn) -> ResultOut:
    city = lock_city(db)
    receiver = _receiver(city, employee, data.to_id)
    today = select(func.count()).where(
        Thanks.kind == "thanks", Thanks.from_id == employee.user_id, Thanks.day == city.today
    )
    if db.scalar(today.where(Thanks.to_id == receiver.user_id)):
        raise conflict("Сегодня вы уже благодарили этого человека")
    left = THANKS_A_DAY - (db.scalar(today) or 0)
    if left <= 0:
        raise conflict("Сегодня вы уже сказали три спасибо. Завтра можно снова")
    db.add(
        Thanks(
            kind="thanks",
            from_id=employee.user_id,
            to_id=receiver.user_id,
            day=city.today,
            reason=data.reason,
            text=data.text,
        )
    )
    text = f"{employee.user.name} благодарит вас {THANKS_REASONS[data.reason]}"
    _tell(db, city, employee, receiver, "thanks", text, data.text)
    return ResultOut(
        message="Спасибо отправлено",
        detail=f"Сегодня можно поблагодарить ещё {left - 1}" if left > 1 else None,
    )


@action
def wish(db: Session, employee: CityEmployee, data: WishIn) -> ResultOut:
    city = lock_city(db)
    receiver = _receiver(city, employee, data.to_id)
    if not (receiver.shares_status and occasion(city, receiver)):
        raise conflict("Сегодня у этого человека нет праздника")
    sent = select(Thanks.id).where(
        Thanks.kind == "wish",
        Thanks.from_id == employee.user_id,
        Thanks.to_id == receiver.user_id,
        Thanks.day == city.today,
    )
    if db.scalar(sent):
        raise conflict("Вы уже поздравили этого человека")
    db.add(
        Thanks(
            kind="wish",
            from_id=employee.user_id,
            to_id=receiver.user_id,
            day=city.today,
            text=data.text,
        )
    )
    _tell(db, city, employee, receiver, "wish", f"{employee.user.name} поздравляет вас", data.text)
    return ResultOut(message="Поздравление отправлено")


def _receiver(city: City, sender: CityEmployee, user_id: int) -> CityEmployee:
    if user_id == sender.user_id:
        raise invalid("Выберите коллегу, а не себя")
    receiver = city.employees.get(user_id)
    if receiver is None:
        raise not_found("Такого человека в городе нет")
    return receiver


def _tell(
    db: Session,
    city: City,
    sender: CityEmployee,
    receiver: CityEmployee,
    kind: str,
    text: str,
    words: str,
) -> None:
    full = sentence(text, f"«{words}»" if words else None) or text
    notify(db, city.now, [receiver.user_id], kind, full, f"/city?person={sender.user_id}")
