from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from contextlib import suppress
from datetime import UTC, date, datetime, time, timedelta
from threading import Barrier, BrokenBarrierError
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, func, select, update
from sqlalchemy.orm import Session

from app.city import rules, writes
from app.city import seed as city_seed
from app.city.catalog import SHOP
from app.city.models import (
    Attendance,
    CityEmployee,
    CityState,
    CityTask,
    CompanyGoal,
    GrowthStep,
    Notification,
    Skill,
    TeamItem,
    Vote,
    WorkStatus,
)
from app.city.seed import ALIYA, ASEL, FIRST_DAY, seed_city
from app.config import settings
from app.core.models import AuthSession, LinkEntry, User
from app.core.security import hash_token
from app.main import app
from tests.test_auth import bearer, login

CITY = "/api/city"
ME = "/api/city/me"
SignIn = Callable[[str], TestClient]


def client_of(db: Session, user: User) -> TestClient:
    expires = datetime.now(UTC) + timedelta(days=1)
    token = f"token-{user.id}"
    db.merge(AuthSession(token_hash=hash_token(token), user_id=user.id, expires_at=expires))
    db.commit()
    return TestClient(app, headers=bearer(token))


@pytest.fixture
def sign_in(db: Session, monkeypatch: pytest.MonkeyPatch) -> SignIn:
    """The seeded city. Returns a client for any resident, by name."""
    monkeypatch.setattr(city_seed, "hash_password", lambda _: "slow and not needed here")
    seed_city(db)
    db.commit()

    def for_person(name: str) -> TestClient:
        return client_of(db, db.scalars(select(User).where(User.name == name)).one())

    return for_person


@pytest.fixture
def aliya(sign_in: SignIn) -> TestClient:
    return sign_in("Алия Сериккызы")


@pytest.fixture
def asel(sign_in: SignIn) -> TestClient:
    """Алия's team lead."""
    return sign_in("Асель Муратова")


@pytest.fixture
def busy(db: Session, sign_in: SignIn, aliya: TestClient) -> TestClient:
    """Someone else with an open task."""
    owner = select(User.name).join(CityTask, CityTask.user_id == User.id).order_by(CityTask.id)
    return sign_in(db.scalars(owner.where(User.email != ALIYA)).first() or "")


@pytest.fixture
def boss(db: Session, admin: User, aliya: TestClient) -> TestClient:
    """An admin, who does not live in the city."""
    return client_of(db, admin)


@pytest.fixture
def guest(db: Session, client: TestClient, employee: User, aliya: TestClient) -> TestClient:
    """Signed in, but does not live in the city."""
    login(client, employee.email)
    return client


def act(client: TestClient, path: str, method: str = "POST", **body) -> dict:
    response = client.request(method, f"{CITY}/{path}", json=body or None)
    assert response.status_code == 200, response.text
    return response.json()


def refusal(client: TestClient, path: str, method: str = "POST", **body) -> tuple[int, str]:
    response = client.request(method, f"{CITY}/{path}", json=body or None)
    assert response.status_code >= 400, response.text
    return response.status_code, response.json()["detail"]


def me(client: TestClient) -> dict:
    return client.get(ME).json()


def team(client: TestClient, key: str = "myteam") -> dict:
    return next(t for t in client.get(CITY).json()["teams"] if t["key"] == key)


def details(client: TestClient, key: str = "myteam") -> dict:
    return client.get(f"{CITY}/teams/{team(client, key)['id']}").json()


def find(rows: list[dict], key: str) -> dict:
    return next(row for row in rows if row["key"] == key)


def award_id(client: TestClient, key: str) -> int:
    return find(me(client)["awards"], key)["id"]


def person_id(client: TestClient, name: str) -> int:
    return next(p["id"] for p in client.get(CITY).json()["people"] if p["name"] == name)


def overdue_task(client: TestClient) -> dict:
    return next(t for t in me(client)["tasks"] if t["overdue_days"])


def goal(client: TestClient) -> dict:
    """The one goal of the whole company."""
    return client.get(CITY).json()["goal"]


def nearly_reach_the_goal(db: Session, missing: int) -> None:
    """Changes the size of the goal, so that this many links are left."""
    collected = db.scalar(select(func.sum(LinkEntry.amount)).where(LinkEntry.goal_id.is_not(None)))
    db.execute(update(CompanyGoal).values(target=(collected or 0) + missing))
    db.commit()


def finish_goals(client: TestClient) -> None:
    act(client, "check-in")
    act(client, f"tasks/{overdue_task(client)['id']}/complete")


def notices(client: TestClient, kind: str) -> list[str]:
    rows = client.get(f"{CITY}/notifications").json()
    return [row["text"] for row in rows if row["kind"] == kind]


def set_time(db: Session, moment: time, day: date = FIRST_DAY) -> None:
    db.execute(update(CityState).values(clock_start=rules.at(day, moment)))
    db.commit()


def give_links(db: Session, amount: int, **owner: int) -> None:
    db.add(LinkEntry(amount=amount, key=f"test:{owner}", created_at=datetime.now(UTC), **owner))
    db.commit()


# --- The start and the demo scenario ---


def test_starting_numbers(aliya):
    teams = sorted(aliya.get(CITY).json()["teams"], key=lambda t: t["place"])
    assert [
        (t["name"], t["place"], t["score"], t["growth"], t["status"], t["late"], t["overdue"])
        for t in teams
    ] == [
        ("MyDocs", 1, 98, 3, "green", 0, 0),
        ("Бухгалтерия", 2, 83, -1, "green", 0, 0),
        ("Охрана", 3, 82, 8, "green", 0, 0),
        ("MyTeam", 4, 78, 12, "yellow", 0, 1),
        ("HR", 5, 73, 3, "yellow", 0, 2),
        ("Лиды", 6, 71, -1, "green", 0, 0),
        ("MyTime", 7, 60, -3, "red", 2, 1),
        ("MyHunt", 8, 43, 12, "red", 0, 5),
    ]
    links = {t["key"]: t["links"] for t in teams}
    assert (links["myteam"], links["mytime"], links["myhunt"]) == (70, 85, 40)
    assert find(teams, "mydocs")["ready_links"] and find(teams, "security")["ready_links"]
    assert all(t["members"] == 5 for t in teams)


def test_seed_is_safe_to_repeat(aliya, db):
    act(aliya, "check-in")
    seed_city(db)
    db.commit()
    assert me(aliya)["attendance"]["check_in"]


def play_scenario(aliya: TestClient, boss: TestClient) -> None:
    """Section 3 of the spec, step by step."""
    start = me(aliya)
    assert (start["contribution"], start["level_experience"]) == (116, 74)
    common = goal(aliya)
    assert (common["key"], common["state"], common["workdays_left"]) == ("lunch", "active", 1)
    assert (common["links"], common["target"]) == (4792, 4800)
    assert sum(not t["completed"] for t in start["tasks"]) == 4
    assert sum(t["overdue_days"] > 0 for t in start["tasks"]) == 1

    result = act(aliya, "check-in")
    assert (result["message"], result["detail"]) == (
        "Вовремя",
        "+3 линка в общую цель. +50 линков команде",
    )
    assert find(details(aliya)["goals"], "on_time")["state"] == "ready"

    result = act(aliya, f"tasks/{overdue_task(aliya)['id']}/complete")
    assert result["detail"] == (
        "+5 линков в общую цель. Цель компании достигнута: обед для всей компании. "
        "+60 линков команде. Всего можно забрать 110"
    )
    assert sum(not t["completed"] for t in me(aliya)["tasks"]) == 3
    assert (team(aliya)["status"], team(aliya)["ready_links"]) == ("green", 110)

    assert (goal(aliya)["links"], goal(aliya)["state"]) == (4800, "reached")
    assert me(aliya)["contribution"] == 124
    reached, birthday = aliya.get(f"{CITY}/news").json()["items"][:2]
    assert reached["title"] == "Цель компании достигнута: обед для всей компании"
    assert birthday["title"] == "День рождения: Камила Ермек"
    act(aliya, "wishes", to_id=birthday["person_id"], text="С днём рождения!")
    assert me(aliya)["wished_today"] == [birthday["person_id"]]
    assert me(aliya)["thanks_left"] == 3
    act(aliya, "thanks", to_id=person_id(aliya, "Илья Воронов"), reason="helped")
    assert me(aliya)["thanks_left"] == 2

    assert team(aliya)["links"] == 70
    assert act(aliya, "goals/on_time/collect")["team_links"] == 50
    assert act(aliya, "goals/tasks/collect")["team_links"] == 60
    assert (team(aliya)["links"], team(aliya)["ready_links"]) == (180, 0)

    act(aliya, "vote", "PUT", item="aquarium")
    assert details(aliya)["shop"]["winner"] == "aquarium"
    assert act(aliya, "shop/aquarium/buy")["team_links"] == -120
    assert team(aliya)["links"] == 60
    assert "aquarium" in team(aliya)["items"]
    assert news(aliya)["Новое в офисе MyTeam: аквариум"] == "purchase"

    hunt = details(aliya, "myhunt")
    assert (hunt["team"]["status"], hunt["team"]["overdue"], hunt["help"]) == (
        "red",
        5,
        "available",
    )
    assert (team(aliya)["place"], team(aliya)["score"]) == (2, 90)

    assert act(aliya, "steps/research-1/complete")["experience"] == 15
    after = me(aliya)
    assert (after["person"]["level"], after["level_experience"]) == (7, 82)
    assert find(after["skills"], "research")["experience"] == 75
    wear(aliya, outfit="hoodie")
    assert me(aliya)["person"]["look"]["outfit"] == "hoodie"

    act(boss, "admin/goal/give")
    act(boss, "admin/goal", reward="coffee")
    assert (goal(aliya)["name"], goal(aliya)["links"]) == ("Кофе и выпечка для всех", 0)
    aliya_id = me(aliya)["person"]["id"]
    act(boss, "admin/employee-of-month", "PUT", person_id=aliya_id, reason="Новая главная")
    wear(aliya, outfit="gold_jacket")

    act(aliya, "demo/celebrate")
    assert aliya.get(CITY).json()["celebration"] is True
    spirit = find(me(aliya)["awards"], "team_spirit")
    assert (spirit["progress"], spirit["goal"], spirit["state"]) == (8, 8, "ready")


def test_demo_scenario_passes_again_after_a_reset(aliya, boss):
    play_scenario(aliya, boss)
    act(aliya, "demo/reset")
    play_scenario(aliya, boss)


# --- Attendance and tasks ---


def test_second_check_in_changes_nothing(aliya, db):
    act(aliya, "check-in")
    before = me(aliya)["attendance"]
    set_time(db, time(11))
    assert act(aliya, "check-in")["message"] == "Вы уже отметились сегодня"
    assert me(aliya)["attendance"] == before


def test_late_check_in_is_told_only_to_the_person(aliya, asel, db):
    set_time(db, time(10, 5))
    result = act(aliya, "check-in")
    assert (result["message"], result["detail"]) == ("Опоздание", None)
    assert me(aliya)["attendance"]["late"] is True
    assert team(asel)["late"] == 1
    assert notices(asel, "links") == []


def test_check_in_without_an_expected_arrival(sign_in):
    remote = sign_in("Руслан Каримов")
    assert me(remote)["attendance"]["expected_at"] is None
    assert act(remote, "check-in")["message"] == "Вовремя"
    assert me(remote)["person"]["status"] == "working"


def test_check_out(aliya):
    assert refusal(aliya, "check-out") == (409, "Сначала отметьте приход")
    act(aliya, "check-in")
    act(aliya, "check-out")
    assert me(aliya)["person"]["status"] == "away"
    assert refusal(aliya, "check-out") == (409, "Вы уже отметили уход")


def test_only_own_open_tasks(aliya, asel):
    task = overdue_task(aliya)["id"]
    assert refusal(asel, f"tasks/{task}/complete") == (404, "Такой задачи нет")
    assert refusal(aliya, "tasks/999999/complete") == (404, "Такой задачи нет")
    act(aliya, f"tasks/{task}/complete")
    assert refusal(aliya, f"tasks/{task}/complete") == (409, "Эта задача уже закрыта")


# --- Goals and shop ---


def test_goal_pays_once_and_only_when_ready(aliya, asel):
    assert refusal(aliya, "goals/tasks/collect") == (409, "Эта цель ещё не выполнена")
    finish_goals(aliya)
    act(aliya, "goals/tasks/collect")
    assert refusal(asel, "goals/tasks/collect") == (409, "Линки за эту цель уже получены")
    assert team(aliya)["links"] == 130
    assert notices(asel, "links")[0] == "+60 линков команде за цель «Все задачи в срок»"
    assert aliya.post(f"{CITY}/goals/other/collect").status_code == 422


def test_vote_can_change_until_the_purchase(aliya):
    act(aliya, "vote", "PUT", item="garden")
    # Aquarium 2, garden 2: the cheaper one wins.
    assert details(aliya)["shop"]["winner"] == "aquarium"
    act(aliya, "vote", "PUT", item="tennis_table")
    shop = details(aliya)["shop"]
    assert (shop["my_vote"], shop["voted"], shop["winner"]) == ("tennis_table", 5, "aquarium")


def test_vote_refusals(aliya, sign_in):
    assert refusal(aliya, "vote", "PUT", item="castle")[0] == 422
    assert refusal(aliya, "vote", "PUT", item="garlands") == (
        409,
        "Этот предмет у команды уже есть",
    )
    on_holiday = sign_in("Игорь Лебедев")
    assert refusal(on_holiday, "vote", "PUT", item="garlands")[0] == 409
    assert details(on_holiday, "security")["shop"]["can_vote"] is False


def test_purchase_refusals(aliya):
    assert refusal(aliya, "shop/aquarium/buy")[0] == 409  # Алия has not voted
    act(aliya, "vote", "PUT", item="aquarium")
    assert refusal(aliya, "shop/garden/buy") == (409, "Голоса изменились, теперь выбрали: Аквариум")
    assert refusal(aliya, "shop/aquarium/buy") == (409, "Команде не хватает линков: 50")
    assert team(aliya)["links"] == 70


def test_every_third_item_raises_the_level_up_to_the_maximum(aliya, asel, db):
    team_id = team(aliya)["id"]
    give_links(db, 1000, team_id=team_id)
    members = [e["id"] for e in aliya.get(CITY).json()["people"] if e["team_id"] == team_id]
    levels = []
    for item in SHOP:
        if item == "garlands":
            continue
        for member in members:
            db.merge(Vote(user_id=member, item=item))
        db.commit()
        act(aliya, f"shop/{item}/buy")
        levels.append(team(aliya)["level"])
        assert details(aliya)["shop"]["voted"] == 0
    assert levels == [3, 4, 4, 4, 4, 4, 4]
    assert team(aliya)["links"] == 70 + 1000 - (sum(i.price for i in SHOP.values()) - 80)
    assert len(notices(asel, "purchase")) == 7


def test_purchase_keeps_other_teams_votes(aliya, db):
    finish_goals(aliya)
    act(aliya, "goals/on_time/collect")
    act(aliya, "vote", "PUT", item="aquarium")
    act(aliya, "shop/aquarium/buy")
    assert db.scalar(select(func.count()).select_from(Vote)) == 5  # MyHunt's


# --- Helping ---


def test_help_pays_both_teams_and_not_the_person(aliya, db):
    hunt = team(aliya, "myhunt")
    result = act(aliya, f"teams/{hunt['id']}/help")
    assert (result["links"], result["team_links"]) == (0, 5)
    assert (team(aliya)["links"], team(aliya, "myhunt")["links"]) == (75, 45)
    assert me(aliya)["contribution"] == 116
    assert team(aliya, "myhunt")["overdue"] == 4
    assert details(aliya, "myhunt")["help"] == "helped"
    done = db.scalars(select(CityTask).where(CityTask.completed_at.is_not(None))).one()
    assert done.completed_by_id == me(aliya)["person"]["id"]
    assert done.due == db.scalar(select(func.min(CityTask.due)))  # the oldest one
    assert find(me(aliya)["awards"], "best_cooperation")["state"] == "ready"
    # Nobody is named for a problem.
    assert done.title not in str(result)


def test_help_once_a_day_and_the_award_stops_at_its_goal(aliya):
    hunt, time_team = team(aliya, "myhunt")["id"], team(aliya, "mytime")["id"]
    act(aliya, f"teams/{hunt}/help")
    assert refusal(aliya, f"teams/{time_team}/help")[0] == 409
    act(aliya, "demo/next-day")
    act(aliya, f"teams/{hunt}/help")
    assert find(me(aliya)["awards"], "best_cooperation")["progress"] == 4


def test_help_refusals(aliya):
    assert refusal(aliya, f"teams/{team(aliya)['id']}/help")[0] == 403
    assert refusal(aliya, f"teams/{team(aliya, 'hr')['id']}/help")[0] == 409  # yellow
    assert refusal(aliya, "teams/999/help") == (404, "Такой команды нет")


# --- The company's goal ---


def test_links_come_from_work_with_limits(aliya, asel):
    act(aliya, "check-in")
    act(aliya, "check-out")
    act(aliya, "check-in")
    assert me(aliya)["contribution"] == 119  # once a day
    paid = [act(aliya, f"tasks/{task['id']}/complete")["links"] for task in me(aliya)["tasks"]]
    assert paid == [5, 5, 0, 0]
    act(aliya, "steps/research-2/complete")
    task = next(t for t in me(asel)["tasks"] if t["kind"] == "Рост")
    assert act(asel, f"tasks/{task['id']}/complete")["links"] == 0  # or two people could farm it


def test_a_late_arrival_pays_nothing(aliya, db):
    set_time(db, time(10, 30))
    assert act(aliya, "check-in")["links"] == 0
    assert (me(aliya)["contribution"], goal(aliya)["links"]) == (116, 4792)


def test_everyone_fills_one_goal(aliya, busy, boss, db):
    assert refusal(boss, "admin/goal", reward="coffee")[0] == 409  # one at a time
    assert refusal(boss, "admin/goal/give") == (409, "Эта цель ещё не достигнута")
    nearly_reach_the_goal(db, 5)
    act(busy, f"tasks/{me(busy)['tasks'][0]['id']}/complete")
    text = "Цель компании достигнута: обед для всей компании"
    assert notices(aliya, "reward") == notices(busy, "reward") == [text]
    assert (goal(aliya)["state"], goal(aliya)["workdays_left"]) == ("reached", 0)

    act(aliya, "check-in")  # waits for the next goal
    assert goal(aliya)["links"] == goal(aliya)["target"]
    assert refusal(boss, "admin/goal", reward="coffee")[0] == 409  # the lunch comes first
    act(boss, "admin/goal/give")
    assert goal(aliya)["state"] == "given"
    assert refusal(boss, "admin/goal/give")[0] == 409
    assert refusal(boss, "admin/goal", reward="yacht")[0] == 422

    act(boss, "admin/goal", reward="coffee")
    now = goal(aliya)
    assert (now["links"], now["target"], now["workdays_left"]) == (3, 2400, 10)
    assert (me(aliya)["contribution"], me(busy)["contribution"]) == (3, 0)
    assert news(aliya)["Новая цель компании: кофе и выпечка для всех"] == "goal"
    given = boss.get(f"{CITY}/admin").json()["given_goals"]
    assert [g["key"] for g in given] == ["lunch"]


def test_every_goal_costs_the_same_for_a_day_of_work(boss):
    for reward in boss.get(f"{CITY}/admin").json()["rewards"]:
        assert reward["target"] == 40 * 6 * reward["workdays"]
        assert reward["cost"] / 40 / reward["workdays"] == pytest.approx(172, abs=4)


def test_a_city_without_a_goal(aliya, boss, db):
    db.execute(update(LinkEntry).values(goal_id=None))
    db.execute(delete(CompanyGoal))
    db.commit()
    assert goal(aliya) is None
    assert me(aliya)["contribution"] == 0
    act(aliya, "check-in")
    assert refusal(boss, "admin/goal/give")[0] == 409
    act(boss, "admin/goal", reward="evening")  # with the links that waited
    assert goal(aliya)["links"] == 4795


# --- Thanks and wishes ---


def test_three_thanks_a_day_to_different_people(aliya, asel, db):
    names = ["Асель Муратова", "Илья Воронов", "Анна Ким", "Вера Пак"]
    ids = [person_id(aliya, name) for name in names]
    act(aliya, "thanks", to_id=ids[0], reason="support", text=" Вы меня выручили ")
    text = "Алия Сериккызы благодарит вас за поддержку. «Вы меня выручили»"
    assert notices(asel, "thanks") == [text]
    assert me(asel)["thanks"][0]["text"] == "Вы меня выручили"
    assert refusal(aliya, "thanks", to_id=ids[0], reason="helped")[0] == 409
    act(aliya, "thanks", to_id=ids[1], reason="helped")
    act(aliya, "thanks", to_id=ids[2], reason="urgent")
    assert refusal(aliya, "thanks", to_id=ids[3], reason="helped") == (
        409,
        "Сегодня вы уже сказали три спасибо. Завтра можно снова",
    )
    assert (me(aliya)["thanks_left"], me(aliya)["thanked_today"]) == (0, ids[:3])
    assert goal(aliya)["links"] == 4792  # thanks never bring links
    act(aliya, "demo/next-day")
    act(aliya, "thanks", to_id=ids[0], reason="helped")


def test_thanks_and_wish_refusals(aliya):
    own = me(aliya)["person"]["id"]
    ilya = person_id(aliya, "Илья Воронов")
    assert refusal(aliya, "thanks", to_id=own, reason="helped")[0] == 422
    assert refusal(aliya, "thanks", to_id=9999, reason="helped")[0] == 404
    assert refusal(aliya, "thanks", to_id=ilya, reason="money")[0] == 422
    assert refusal(aliya, "wishes", to_id=ilya, text="Ура") == (
        409,
        "Сегодня у этого человека нет праздника",
    )
    kamila = person_id(aliya, "Камила Ермек")
    assert refusal(aliya, "wishes", to_id=kamila, text="  ")[0] == 422
    act(aliya, "wishes", to_id=kamila, text="С днём рождения!")
    assert refusal(aliya, "wishes", to_id=kamila, text="Ещё раз")[0] == 409
    act(aliya, "thanks", to_id=kamila, reason="helped")  # a wish does not count


# --- Today ---


def news(client: TestClient) -> dict[str, str]:
    return {item["title"]: item["kind"] for item in client.get(f"{CITY}/news").json()["items"]}


def test_news_of_today_and_yesterday(aliya, boss):
    first = aliya.get(f"{CITY}/news").json()
    assert 30 <= first["seconds"] <= 60
    assert first["items"][-1]["title"] == "За прошлый рабочий день: 12 спасибо"
    assert "Охрана показала пропуск в телефоне" in news(aliya)
    act(boss, "admin/news", title="Новый лифт", text="Он работает со вторника.")
    finish_goals(aliya)
    act(aliya, "goals/tasks/collect")
    today = news(aliya)
    assert today["Новый лифт"] == "company"
    assert today["MyTeam: цель «Все задачи в срок» выполнена"] == "team"
    assert len(today) <= 8

    act(aliya, "demo/next-day")
    after = news(aliya)
    assert after["Илья Воронов в компании уже год"] == "anniversary"
    assert after["День рождения: Сауле Нургали"] == "birthday"
    assert "Охрана показала пропуск в телефоне" not in after


def test_monday_has_the_weekends_birthdays_and_hidden_people_are_left_out(aliya, asel, db):
    asel_id = me(asel)["person"]["id"]
    saturday = date(1990, 1, 2)
    db.execute(
        update(CityEmployee).where(CityEmployee.user_id == asel_id).values(birthday=saturday)
    )
    set_time(db, time(9), date(2027, 1, 4))
    assert "День рождения: Асель Муратова" in news(aliya)
    act(asel, "me/sharing", "PUT", shares_status=False)
    assert "День рождения: Асель Муратова" not in news(aliya)
    assert refusal(aliya, "wishes", to_id=asel_id, text="Ура")[0] == 409


def test_the_first_year_brings_its_award(aliya, sign_in):
    ilya = sign_in("Илья Воронов")
    assert refusal(ilya, "me/appearance", "PUT", **CHARACTER | {"accessories": ["medal"]}) == (
        409,
        "«Медаль» откроется с наградой «Год вместе»",
    )
    act(aliya, "demo/next-day")
    assert find(me(ilya)["awards"], "year_together")["state"] == "received"
    wear(ilya, accessories=["medal"])
    assert len(notices(ilya, "award")) == 1


# --- The admin ---


def test_only_an_admin_manages_the_city(aliya, guest):
    for client in (aliya, guest):
        for method, path, body in (
            ("GET", "admin", None),
            ("PUT", "admin/people/1/team", {"team_id": 1}),
            ("POST", "admin/goal", {"reward": "coffee"}),
            ("POST", "admin/goal/give", None),
            ("PUT", "admin/employee-of-month", {"person_id": 1, "reason": "Да"}),
            ("POST", "admin/news", {"title": "Я", "text": ""}),
        ):
            assert client.request(method, f"{CITY}/{path}", json=body).status_code == 403, path


def test_an_admin_moves_people(aliya, asel, boss):
    act(aliya, "vote", "PUT", item="garden")
    aliya_id, hr = me(aliya)["person"]["id"], team(aliya, "hr")["id"]
    act(boss, f"admin/people/{aliya_id}/team", "PUT", team_id=hr)
    assert me(aliya)["person"]["team_id"] == hr
    assert (me(aliya)["contribution"], details(aliya, "hr")["shop"]["my_vote"]) == (116, None)
    assert notices(aliya, "team") == ["Теперь вы в команде HR. Осмотритесь!"]
    assert news(aliya)["Алия Сериккызы теперь в команде HR"] == "newcomer"
    path = f"admin/people/{aliya_id}/team"
    assert refusal(boss, path, "PUT", team_id=hr)[0] == 409
    assert refusal(boss, path, "PUT", team_id=999)[0] == 422
    assert refusal(boss, "admin/people/9999/team", "PUT", team_id=hr)[0] == 404
    lead = me(asel)["person"]["id"]
    assert refusal(boss, f"admin/people/{lead}/team", "PUT", team_id=hr)[0] == 409


def test_employee_of_the_month(aliya, boss):
    aliya_id = me(aliya)["person"]["id"]
    choice = {"person_id": aliya_id, "reason": "Собрала новую главную"}
    act(boss, "admin/employee-of-month", "PUT", **choice)
    assert aliya.get(CITY).json()["employee_of_month"] == {
        "person_id": aliya_id,
        "month": "декабрь",
        "reason": "Собрала новую главную",
    }
    wear(aliya, outfit="gold_jacket")
    assert news(aliya)["Сотрудник месяца, декабрь: Алия Сериккызы"] == "employee_of_month"
    assert refusal(boss, "admin/employee-of-month", "PUT", **choice)[0] == 409
    assert boss.get(f"{CITY}/admin").json()["can_name_employee"] is False
    act(aliya, "demo/next-day")
    act(aliya, "demo/next-day")  # January
    act(boss, "admin/employee-of-month", "PUT", **choice)


# --- Growth ---


def test_confirmed_step_waits_for_the_lead(aliya, asel):
    before = team(aliya)["score_parts"]["learning"]
    result = act(aliya, "steps/research-2/complete")
    assert (result["experience"], team(aliya)["score_parts"]["learning"]) == (0, before)
    steps = find(me(aliya)["skills"], "research")["steps"]
    assert find(steps, "research-2")["state"] == "waiting"
    assert refusal(aliya, "steps/research-2/complete")[0] == 409

    task = next(t for t in me(asel)["tasks"] if t["kind"] == "Рост")
    act(asel, f"tasks/{task['id']}/complete")
    after = me(aliya)
    assert find(after["skills"], "research")["experience"] == 85
    assert after["level_experience"] == 74 + 13
    assert team(aliya)["score_parts"]["learning"] == before + 1
    assert len(notices(aliya, "growth")) == 1
    assert me(asel)["level_experience"] == 30  # the lead's own experience does not change


def test_a_lead_who_cannot_sign_in_confirms_nothing(guest, boss):
    join(guest, boss, "mytime")
    steps = [s for skill in me(guest)["skills"] for s in skill["steps"]]
    step = next(s for s in steps if s["kind"] == "confirmed")
    assert act(guest, f"steps/{step['key']}/complete")["experience"] > 0


def test_the_lead_needs_no_confirmation(asel):
    assert act(asel, "steps/communication-2/complete")["experience"] == 25


def test_steps_open_again_at_a_new_level(aliya, db):
    act(aliya, "steps/communication-2/complete")  # waits for the lead
    for step in ("communication-1", "communication-3"):
        act(aliya, f"steps/{step}/complete")
    assert find(me(aliya)["skills"], "communication")["experience"] == 85
    assert refusal(aliya, "steps/communication-1/complete") == (409, "Этот шаг уже пройден")

    user_id = me(aliya)["person"]["id"]
    db.execute(
        update(Skill)
        .where(Skill.user_id == user_id, Skill.key == "communication")
        .values(experience=395)
    )
    db.execute(delete(GrowthStep).where(GrowthStep.key == "communication-1"))
    db.commit()
    result = act(aliya, "steps/communication-1/complete")
    assert result["detail"] == "Новый уровень навыка: 4"
    skill = find(me(aliya)["skills"], "communication")
    assert (skill["level"], skill["experience"]) == (4, 10)
    # The waiting step stays: its task still exists, so it must not start twice.
    assert [s["state"] for s in skill["steps"]] == ["open", "waiting", "open"]


def test_steps_of_other_positions_do_not_exist(aliya):
    assert refusal(aliya, "steps/expertise-1/complete") == (404, "Такого шага нет")


# --- Awards, clothes, privacy ---


def test_company_award_is_for_everyone_and_collected_once(aliya, sign_in):
    award = award_id(aliya, "record_year")
    other = sign_in("Вера Пак")
    act(other, f"awards/{award}/collect")
    assert "record_year" in aliya.get(CITY).json()["company_awards"]
    assert refusal(aliya, f"awards/{award}/collect") == (409, "Эта награда уже получена")
    assert "Компания получает награду «Рекордный год»" in notices(aliya, "award")


def test_team_awards_change_the_building(aliya, asel):
    act(aliya, f"awards/{award_id(aliya, 'project_done')}/collect")
    act(aliya, f"awards/{award_id(aliya, 'best_idea')}/collect")  # belongs to Охрана
    assert (team(aliya)["level"], team(aliya, "security")["level"]) == (4, 2)
    assert notices(asel, "award") == ["Команда MyTeam получает награду «Проект завершён»"]


def test_award_refusals(aliya, asel):
    assert refusal(aliya, f"awards/{award_id(aliya, 'fifty_people')}/collect")[0] == 409
    assert refusal(aliya, "awards/999999/collect") == (404, "Такой награды нет")
    act(aliya, "steps/research-1/complete")  # makes the personal award ready
    personal = award_id(aliya, "learning_master")
    assert refusal(asel, f"awards/{personal}/collect") == (404, "Такой награды нет")
    act(aliya, f"awards/{personal}/collect")


def test_clothes(aliya):
    look = {
        "outfit": "vest",
        "accessories": ["glasses", "graduation_cap", "tie", "badge", "backpack"],
        "color": "#cf6470",
        "pants": "#7a6a5a",
    }
    wear(aliya, **look)
    assert me(aliya)["person"]["look"] == look
    assert goal(aliya)["links"] == 4792  # clothes cost nothing
    for locked in ({"outfit": "hero"}, {"outfit": "gold_jacket"}, {"accessories": ["jetpack"]}):
        assert refusal(aliya, "me/appearance", "PUT", **CHARACTER | locked)[0] == 409
    for odd in (
        {"outfit": "crown"},
        {"accessories": ["cap", "headphones"]},
        {"accessories": ["scarf", "tie"]},
        {"accessories": ["badge", "badge"]},
        {"pants": "#ffffff"},
    ):
        assert refusal(aliya, "me/appearance", "PUT", **CHARACTER | odd)[0] == 422


def test_awards_of_the_team_and_the_company_open_clothes(aliya, asel, sign_in):
    def owned(client: TestClient, key: str) -> bool:
        return find(me(client)["clothes"], key)["owned"]

    assert not owned(aliya, "hero")
    act(aliya, f"teams/{team(aliya, 'myhunt')['id']}/help")  # the fourth time for MyTeam
    act(aliya, f"awards/{award_id(aliya, 'best_cooperation')}/collect")
    assert owned(asel, "hero")  # the whole team wears it
    assert not owned(sign_in("Данияр Сейтов"), "hero")
    wear(asel, outfit="hero")

    assert not owned(aliya, "jetpack")
    act(aliya, "demo/celebrate")
    act(aliya, f"awards/{award_id(aliya, 'team_spirit')}/collect")
    wear(sign_in("Данияр Сейтов"), accessories=["jetpack"])


def test_hidden_status(aliya, asel):
    act(aliya, "check-in")
    in_office = team(asel)["in_office"]
    act(aliya, "me/sharing", "PUT", shares_status=False)
    aliya_id = me(aliya)["person"]["id"]

    def status(client):
        people = client.get(CITY).json()["people"]
        return next(p["status"] for p in people if p["id"] == aliya_id)

    assert (status(asel), status(aliya)) == (None, "working")
    assert team(asel)["in_office"] == in_office  # still counted
    act(aliya, "me/sharing", "PUT", shares_status=True)
    assert status(asel) == "working"


def test_the_city_never_says_who_is_late_or_overdue(aliya):
    late_person = "Олжас Бекенов"
    city = aliya.get(CITY).json()
    allowed = {
        "id", "name", "position", "team_id", "is_lead", "status", "level", "award_count",
        "last_award", "occasion", "appearance", "look",
    }  # fmt: skip
    assert all(set(person) == allowed for person in city["people"])
    assert late_person not in str(city["teams"]) + str(details(aliya, "mytime"))
    assert "birthday" not in city["people"][0] and "1996" not in str(city)
    assert "Разобрать отклики" not in str(city) + str(details(aliya, "myhunt"))


def test_notifications(aliya):
    act(aliya, "demo/celebrate")
    rows = aliya.get(f"{CITY}/notifications").json()
    assert (rows[0]["kind"], rows[0]["read"], me(aliya)["unread"]) == ("celebration", False, 3)
    act(aliya, "notifications/read")
    assert me(aliya)["unread"] == 0
    assert all(row["read"] for row in aliya.get(f"{CITY}/notifications").json())


def test_only_the_latest_30_notifications(aliya, db):
    user_id = me(aliya)["person"]["id"]
    moment = rules.at(FIRST_DAY, time(9))
    db.add_all(
        Notification(user_id=user_id, kind="city", text=str(n), created_at=moment)
        for n in range(40)
    )
    db.commit()
    rows = aliya.get(f"{CITY}/notifications").json()
    assert [row["text"] for row in rows] == [str(n) for n in range(39, 9, -1)]


# --- People outside the city ---

ACTIONS = [
    ("POST", "check-in", None),
    ("POST", "check-out", None),
    ("POST", "tasks/1/complete", None),
    ("POST", "goals/tasks/collect", None),
    ("PUT", "vote", {"item": "garden"}),
    ("POST", "shop/garden/buy", None),
    ("POST", "teams/1/help", None),
    ("POST", "thanks", {"to_id": 1, "reason": "helped"}),
    ("POST", "wishes", {"to_id": 1, "text": "Ура"}),
    ("POST", "steps/research-1/complete", None),
    ("POST", "awards/1/collect", None),
    ("PUT", "me/sharing", {"shares_status": False}),
]


def test_a_guest_can_only_look(guest):
    assert guest.get(ME).json() is None
    city = guest.get(CITY).json()
    assert (city["viewer_id"], len(city["teams"]), len(city["people"])) == (None, 8, 40)
    assert details(guest)["shop"]["can_vote"] is False
    for method, path, body in ACTIONS:
        response = guest.request(method, f"{CITY}/{path}", json=body)
        assert response.status_code == 403, path
        assert response.json() == {"detail": "Это могут делать только жители города"}
    assert guest.get(f"{CITY}/notifications").json() == []
    act(guest, "notifications/read")


def test_needs_signing_in(client, db):
    for method, path, body in [*ACTIONS, ("GET", "notifications", None), ("GET", "me", None)]:
        assert client.request(method, f"{CITY}/{path}", json=body).status_code == 401, path
    assert client.post(f"{CITY}/demo/reset").status_code == 401


# --- Demo controls ---


def test_demo_off(aliya, monkeypatch):
    monkeypatch.setattr(settings, "city_demo", False)
    assert aliya.get(CITY).json()["demo"] is False
    for action in ("celebrate", "end-celebration", "next-day", "late", "overdue", "reset"):
        assert refusal(aliya, f"demo/{action}", team_id=1) == (404, "Демо-режим выключен")
    assert aliya.get(CITY).json()["celebration"] is False


def test_celebration_counts_once_while_it_lasts(aliya):
    for _ in range(2):
        act(aliya, "demo/celebrate")
    assert len(notices(aliya, "celebration")) == 1
    act(aliya, "demo/end-celebration")
    assert aliya.get(CITY).json()["celebration"] is False
    act(aliya, "demo/celebrate")
    assert find(me(aliya)["awards"], "team_spirit")["progress"] == 8  # the goal is the limit


def test_next_day(aliya, db):
    act(aliya, "check-in")
    act(aliya, "demo/celebrate")
    act(aliya, "demo/next-day")
    city = aliya.get(CITY).json()
    assert city["now"].startswith("2026-12-31T08:50")
    assert city["celebration"] is False
    mine = me(aliya)
    assert mine["attendance"]["check_in"] is None
    assert mine["attendance"]["expected_at"].startswith("2026-12-31T")
    assert mine["person"]["status"] == "away"
    assert (team(aliya)["late"], team(aliya, "mytime")["late"]) == (0, 0)

    rows = db.execute(
        select(User.email, CityEmployee.status, Attendance)
        .join(CityEmployee, CityEmployee.user_id == User.id)
        .join(Attendance, Attendance.user_id == User.id)
        .where(Attendance.day == date(2026, 12, 31))
    ).all()
    assert len(rows) == 40
    nobody_expects = {WorkStatus.vacation, WorkStatus.off_work, WorkStatus.remote}
    for email, status, row in rows:
        assert (row.expected_at is None) == (status in nobody_expects)
        if row.expected_at and email != ALIYA:
            assert row.check_in <= rules.at(row.day, rules.DAY_START)
            assert row.check_in <= row.expected_at


def test_steps_open_again_the_next_day(aliya):
    for number in (1, 2, 3):
        act(aliya, f"steps/interfaces-{number}/complete")
    act(aliya, "demo/next-day")
    steps = find(me(aliya)["skills"], "interfaces")["steps"]
    # The second one still waits for the lead.
    assert [step["state"] for step in steps] == ["open", "waiting", "open"]


def test_the_clock_stops_at_the_end_of_the_day(aliya, db):
    db.execute(update(CityState).values(started_at=datetime.now(UTC) - timedelta(hours=20)))
    db.commit()
    assert aliya.get(CITY).json()["now"].startswith("2026-12-30T18:00")


def test_who_went_home_is_back_the_next_day(aliya, asel):
    act(asel, "check-out")
    act(aliya, "demo/next-day")
    assert me(asel)["person"]["status"] == "working"


def test_colleagues_hear_about_links_to_collect(aliya, asel):
    act(aliya, "check-in")
    assert notices(asel, "links") == ["Команда может забрать 50 линков"]


def test_ids_the_database_cannot_hold(aliya):
    for path in ("tasks/{}/complete", "awards/{}/collect", "teams/{}/help"):
        assert aliya.post(f"{CITY}/{path.format(10**11)}").status_code == 422


def test_a_new_week_starts_counting_again(aliya):
    finish_goals(aliya)
    act(aliya, "goals/tasks/collect")
    act(aliya, "demo/next-day")
    act(aliya, "demo/next-day")
    friday = {t["key"]: t for t in aliya.get(CITY).json()["teams"]}
    act(aliya, "demo/next-day")
    monday = {t["key"]: t for t in aliya.get(CITY).json()["teams"]}
    for key, before in friday.items():
        assert monday[key]["links"] == before["links"], key
        assert monday[key]["score_parts"]["learning"] == 0
        assert monday[key]["score"] - monday[key]["growth"] == before["score"]  # last week's
    assert find(details(aliya)["goals"], "tasks")["state"] == "ready"  # pays again


def test_late_and_overdue_change_the_team(aliya):
    docs = team(aliya, "mydocs")["id"]
    result = act(aliya, "demo/late", team_id=docs)
    assert result["detail"] == "MyDocs"  # no name
    assert (team(aliya, "mydocs")["status"], team(aliya, "mydocs")["late"]) == ("yellow", 1)
    act(aliya, "demo/late", team_id=docs)
    assert team(aliya, "mydocs")["status"] == "red"
    act(aliya, "demo/late", team_id=docs)
    act(aliya, "demo/late", team_id=docs)
    assert refusal(aliya, "demo/late", team_id=docs)[0] == 409  # one is remote

    for _ in range(3):
        act(aliya, "demo/overdue", team_id=team(aliya, "hr")["id"])
    assert (team(aliya, "hr")["overdue"], team(aliya, "hr")["status"]) == (5, "red")
    assert refusal(aliya, "demo/late") == (422, "Выберите команду")
    assert refusal(aliya, "demo/overdue", team_id=999) == (404, "Такой команды нет")


def test_reset_keeps_accounts_and_sessions(aliya, db):
    before = db.scalar(select(func.count()).select_from(User))
    act(aliya, "demo/reset")
    assert db.scalar(select(func.count()).select_from(User)) == before
    assert aliya.get(ME).status_code == 200


# --- Making a character ---

APPEARANCE = {
    "hair": "scarf",
    "hair_color": "#b4513a",
    "skin": "#dca57a",
    "face": "wink",
    "scarf_color": "#cf6470",
}
LOOK: dict[str, Any] = {
    "outfit": "hoodie",
    "color": "#6fae7a",
    "pants": "#5a6678",
    "accessories": ["glasses", "badge"],
}
CHARACTER: dict[str, Any] = {"appearance": APPEARANCE} | LOOK


def wear(client: TestClient, **change: Any) -> None:
    """Changes a part of the clothes and keeps the rest of the look."""
    person = me(client)["person"]
    act(
        client,
        "me/appearance",
        "PUT",
        **{"appearance": person["appearance"]} | person["look"] | change,
    )


def join(client: TestClient, boss: TestClient, key: str = "myteam") -> None:
    """Makes a character, then an admin adds it to the team."""
    act(client, "me", **CHARACTER)
    path = f"admin/people/{me(client)['person']['id']}/team"
    act(boss, path, "PUT", team_id=team(client, key)["id"])


def test_a_new_person_waits_for_a_team(guest, aliya, boss, asel):
    act(guest, "me", **CHARACTER)
    mine, city = me(guest), aliya.get(CITY).json()
    assert mine["person"]["appearance"] == APPEARANCE
    assert mine["person"]["look"] == LOOK
    assert (mine["contribution"], mine["person"]["level"]) == (0, 1)
    assert mine["person"]["team_id"] is None
    assert (len(city["people"]), city["residents"]) == (41, 41)
    assert find(mine["awards"], "first_day")["state"] == "ready"
    act(guest, "thanks", to_id=me(aliya)["person"]["id"], reason="support")
    wear(guest, outfit="suit")
    assert details(guest, "myhunt")["help"] != "available"
    for method, path, body in ACTIONS[:7] + [("POST", "steps/expertise-1/complete", None)]:
        response = guest.request(method, f"{CITY}/{path}", json=body)
        assert response.status_code == 403, path
        assert response.json()["detail"] == "Сначала администратор добавит вас в команду"
    act(aliya, "demo/next-day")  # works with someone who has no team

    own = mine["person"]["id"]
    act(boss, f"admin/people/{own}/team", "PUT", team_id=team(aliya)["id"])
    assert me(guest)["person"]["team_id"] == team(aliya)["id"]
    assert notices(asel, "team") == [f"Новый человек в команде: {mine['person']['name']}"]
    assert act(guest, "check-in")["links"] == 3


def test_character_refusals(guest, aliya):
    odd: dict[str, Any] = CHARACTER | {"appearance": APPEARANCE | {"skin": "#00ff00"}}
    assert refusal(guest, "me", **odd)[0] == 422
    assert refusal(aliya, "me", **CHARACTER) == (409, "Персонаж у вас уже есть")
    locks: list[dict[str, Any]] = [{"outfit": "hero"}, {"accessories": ["medal"]}]
    for locked in locks:
        assert refusal(guest, "me", **CHARACTER | locked)[0] == 409
    assert refusal(guest, "me/appearance", "PUT", **CHARACTER)[0] == 403


def test_changing_the_whole_look(aliya):
    act(aliya, "me/appearance", "PUT", **CHARACTER)
    person = me(aliya)["person"]
    assert (person["appearance"], person["look"]) == (APPEARANCE, LOOK)


def test_a_new_person_does_not_hold_the_team_back(guest, aliya, boss):
    join(guest, boss)
    act(aliya, "vote", "PUT", item="aquarium")
    assert details(aliya)["shop"]["winner"] == "aquarium"  # not waiting for who is not here
    act(guest, "vote", "PUT", item="aquarium")
    shop = details(aliya)["shop"]
    assert (shop["voted"], shop["voters"]) == (6, 6)
    act(aliya, "demo/next-day")
    assert (team(aliya)["late"], me(guest)["attendance"]["expected_at"]) == (0, None)
    assert act(guest, "check-in")["message"] == "Вовремя"
    assert me(guest)["person"]["status"] == "working"


def test_a_reset_keeps_own_characters_as_beginners(guest, aliya, boss):
    join(guest, boss)
    act(aliya, "demo/next-day")  # a year passes for nobody, but the admin can give an award
    act(boss, "admin/employee-of-month", "PUT", person_id=me(guest)["person"]["id"], reason="Ура")
    wear(guest, outfit="gold_jacket")
    for _ in range(2):
        act(aliya, "demo/reset")
        mine = me(guest)
        assert mine["person"]["appearance"] == APPEARANCE
        assert mine["person"]["look"] == LOOK | {"outfit": "tshirt"}  # awards are taken back
        assert (mine["contribution"], len(aliya.get(CITY).json()["people"])) == (0, 41)
        assert goal(aliya)["links"] == 4792
        assert mine["person"]["team_id"] == team(aliya)["id"]
        assert find(mine["awards"], "fifty_people")["progress"] == 41


# --- Two requests at once ---


@pytest.fixture
def together(monkeypatch: pytest.MonkeyPatch) -> Callable[..., tuple[list[int], str]]:
    """Sends two requests (client, path, maybe a body) at once. Returns their status codes and why one was refused.

    Each request reads the city after taking its locks. Without the locks both would meet there
    and act on the same old numbers; with them the first gives up waiting for the second.
    """
    load = writes.load_city

    def send(*requests: tuple[Any, ...]) -> tuple[list[int], str]:
        meeting = Barrier(2)

        def meet_and_load(db):
            with suppress(BrokenBarrierError):
                meeting.wait(timeout=0.5)
            return load(db)

        with monkeypatch.context() as patch, ThreadPoolExecutor(2) as pool:
            patch.setattr(writes, "load_city", meet_and_load)
            responses = list(
                pool.map(
                    lambda r: r[0].post(f"{CITY}/{r[1]}", json=r[2] if r[2:] else None), requests
                )
            )
        responses.sort(key=lambda r: r.status_code)
        return [r.status_code for r in responses], responses[1].json()["detail"]

    return send


def test_one_person_makes_two_characters_at_once(guest, together):
    codes, detail = together((guest, "me", CHARACTER), (guest, "me", CHARACTER))
    assert (codes, detail) == ([200, 409], "Персонаж у вас уже есть")


def test_two_members_collect_at_once(aliya, asel, together):
    finish_goals(aliya)
    codes, detail = together((aliya, "goals/tasks/collect"), (asel, "goals/tasks/collect"))
    assert (codes, detail) == ([200, 409], "Линки за эту цель уже получены")
    assert team(aliya)["links"] == 130


def test_two_members_buy_at_once(aliya, asel, db, together):
    give_links(db, 500, team_id=team(aliya)["id"])
    act(aliya, "vote", "PUT", item="aquarium")
    codes, detail = together((aliya, "shop/aquarium/buy"), (asel, "shop/aquarium/buy"))
    assert codes == [200, 409]
    assert detail.startswith("Сначала должны проголосовать")
    assert team(aliya)["links"] == 70 + 500 - 120
    assert db.scalar(select(func.count()).where(TeamItem.item == "aquarium")) == 2  # with Лиды


def test_two_people_reach_the_goal_at_once(aliya, busy, db, together):
    nearly_reach_the_goal(db, 3)
    tasks = [(c, f"tasks/{me(c)['tasks'][0]['id']}/complete") for c in (aliya, busy)]
    codes, _ = together(*tasks)
    assert codes == [200, 200]
    assert len(notices(aliya, "reward")) == 1


def test_two_admins_start_a_goal_at_once(aliya, boss, db, together):
    nearly_reach_the_goal(db, 1)
    act(aliya, "check-in")
    act(boss, "admin/goal/give")
    start = (boss, "admin/goal", {"reward": "coffee"})
    codes, detail = together(start, start)
    assert (codes, detail) == ([200, 409], "Сначала завершите нынешнюю цель")


def test_the_daily_limit_holds_for_requests_at_once(aliya, together):
    ids = [person_id(aliya, name) for name in ("Анна Ким", "Вера Пак", "Диана Ли", "Мира Тлеуова")]
    for person in ids[:2]:
        act(aliya, "thanks", to_id=person, reason="helped")
    codes, _ = together(
        *((aliya, "thanks", {"to_id": person, "reason": "helped"}) for person in ids[2:])
    )
    assert codes == [200, 409]
    assert me(aliya)["thanks_left"] == 0


def test_two_teams_collect_a_company_award_at_once(aliya, sign_in, db, together):
    award = award_id(aliya, "record_year")
    other = sign_in("Вера Пак")
    codes, detail = together((aliya, f"awards/{award}/collect"), (other, f"awards/{award}/collect"))
    assert (codes, detail) == ([200, 409], "Эта награда уже получена")
    news = select(func.count()).where(Notification.text.startswith("Компания получает"))
    assert db.scalar(news) == 39


def test_a_repeated_ledger_key_is_a_polite_refusal(aliya, db):
    user_id = me(aliya)["person"]["id"]
    key = f"checkin:{user_id}:{FIRST_DAY}"
    db.add(LinkEntry(user_id=user_id, amount=3, key=key, created_at=datetime.now(UTC)))
    db.commit()
    assert refusal(aliya, "check-in") == (409, "Это уже сделано. Обновите страницу")
    assert me(aliya)["attendance"]["check_in"] is None  # nothing was saved


def test_real_passwords_work(db, client):
    """Only this test pays for hashing."""
    seed_city(db)
    db.commit()
    for email in (ALIYA, ASEL):
        assert login(client, email, city_seed.PASSWORDS[email]).status_code == 200
