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
    GrowthStep,
    LinkEntry,
    Notification,
    Skill,
    TeamItem,
    Vote,
    WorkStatus,
)
from app.city.seed import ALIYA, ASEL, FIRST_DAY, seed_city
from app.config import settings
from app.core.models import AuthSession, User
from app.core.security import hash_token
from app.main import app
from tests.test_auth import bearer, login

CITY = "/api/city"
ME = "/api/city/me"
SignIn = Callable[[str], TestClient]


@pytest.fixture
def sign_in(db: Session, monkeypatch: pytest.MonkeyPatch) -> SignIn:
    """The seeded city. Returns a client for any resident, by name."""
    monkeypatch.setattr(city_seed, "hash_password", lambda _: "slow and not needed here")
    seed_city(db)
    db.commit()

    def for_person(name: str) -> TestClient:
        user = db.scalars(select(User).where(User.name == name)).one()
        expires = datetime.now(UTC) + timedelta(days=1)
        token = f"token-{user.id}"
        db.merge(AuthSession(token_hash=hash_token(token), user_id=user.id, expires_at=expires))
        db.commit()
        return TestClient(app, headers=bearer(token))

    return for_person


@pytest.fixture
def aliya(sign_in: SignIn) -> TestClient:
    return sign_in("Алия Сериккызы")


@pytest.fixture
def asel(sign_in: SignIn) -> TestClient:
    """Алия's team lead."""
    return sign_in("Асель Муратова")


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


def overdue_task(client: TestClient) -> dict:
    return next(t for t in me(client)["tasks"] if t["overdue_days"])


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


def play_scenario(aliya: TestClient) -> None:
    """Section 3 of the spec, step by step."""
    start = me(aliya)
    assert (start["links"], start["level_experience"]) == (25, 74)
    assert [q["answer"] for q in start["quests"]] == [None] * 3
    assert sum(not t["completed"] for t in start["tasks"]) == 4
    assert sum(t["overdue_days"] > 0 for t in start["tasks"]) == 1

    result = act(aliya, "check-in")
    assert (result["message"], result["detail"]) == ("Вовремя", "+50 линков команде")
    assert find(details(aliya)["goals"], "on_time")["state"] == "ready"

    result = act(aliya, f"tasks/{overdue_task(aliya)['id']}/complete")
    assert result["detail"] == "+60 линков команде. Всего можно забрать 110"
    assert sum(not t["completed"] for t in me(aliya)["tasks"]) == 3
    assert (team(aliya)["status"], team(aliya)["ready_links"]) == ("green", 110)

    result = act(aliya, "quests/coffee/answer", option=0)
    assert (result["links"], me(aliya)["links"]) == (5, 30)
    assert sum(q["answer"] is not None for q in me(aliya)["quests"]) == 1

    assert team(aliya)["links"] == 70
    assert act(aliya, "goals/on_time/collect")["team_links"] == 50
    assert act(aliya, "goals/tasks/collect")["team_links"] == 60
    assert (team(aliya)["links"], team(aliya)["ready_links"]) == (180, 0)

    act(aliya, "vote", "PUT", item="aquarium")
    assert details(aliya)["shop"]["winner"] == "aquarium"
    assert act(aliya, "shop/aquarium/buy")["team_links"] == -120
    assert team(aliya)["links"] == 60
    assert "aquarium" in team(aliya)["items"]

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
    assert act(aliya, "clothes/hoodie/buy")["links"] == -20
    assert (me(aliya)["links"], me(aliya)["person"]["look"]["outfit"]) == (10, "hoodie")

    act(aliya, "demo/celebrate")
    assert aliya.get(CITY).json()["celebration"] is True
    spirit = find(me(aliya)["awards"], "team_spirit")
    assert (spirit["progress"], spirit["goal"], spirit["state"]) == (8, 8, "ready")


def test_demo_scenario_passes_again_after_a_reset(aliya):
    play_scenario(aliya)
    act(aliya, "demo/reset")
    play_scenario(aliya)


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
    assert me(aliya)["links"] == 25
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


# --- Quests ---


def test_quests_pay_once_and_give_extra_for_all_three(aliya, sign_in):
    quest = find(me(aliya)["quests"], "coffee")
    assert quest["explanation"] is None
    result = act(aliya, "quests/coffee/answer", option=1)
    assert result["detail"].startswith("Приглашение отправлено")
    assert refusal(aliya, "quests/coffee/answer", option=1)[0] == 409
    assert act(aliya, "quests/question/answer", option=2)["links"] == 5  # any answer counts
    last = act(aliya, "quests/role/answer", option=0)
    assert (last["links"], last["team_links"]) == (15, 20)
    assert (me(aliya)["links"], team(aliya)["links"]) == (50, 90)

    people = aliya.get(CITY).json()["people"]
    colleague = next(p for p in people if p["id"] == quest["colleague_id"])
    assert colleague["team_id"] != team(aliya)["id"]
    assert notices(sign_in(colleague["name"]), "coffee") == [
        "Алия Сериккызы зовёт вас на кофе: сегодня после обеда"
    ]


def test_quest_refusals(aliya):
    assert refusal(aliya, "quests/coffee/answer", option=3) == (422, "Такого варианта нет")
    assert aliya.post(f"{CITY}/quests/coffee/answer", json={"option": -1}).status_code == 422
    assert aliya.post(f"{CITY}/quests/other/answer", json={"option": 0}).status_code == 422
    assert me(aliya)["links"] == 25


def test_a_full_week_of_quests_gives_more(aliya):
    given = []
    for day in range(3):  # the seed has Monday and Tuesday done
        if day:
            act(aliya, "demo/next-day")
        for quest in ("coffee", "question", "role"):
            given.append(act(aliya, f"quests/{quest}/answer", option=0)["links"])
    assert given == [5, 5, 15, 5, 5, 15, 5, 5, 35]
    assert [d["state"] for d in me(aliya)["quest_week"]] == ["done"] * 5
    assert me(aliya)["links"] == 25 + sum(given)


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


def test_a_lead_who_cannot_sign_in_confirms_nothing(guest):
    join(guest, "mytime")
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
    act(aliya, "me/look", "PUT", item="graduation_cap")
    assert me(aliya)["person"]["look"]["accessory"] == "graduation_cap"


def test_clothes(aliya):
    assert refusal(aliya, "clothes/suit/buy") == (409, "Вам не хватает линков: 10")
    assert refusal(aliya, "clothes/hero/buy")[0] == 409  # opened by an award
    assert refusal(aliya, "clothes/crown/buy") == (404, "Такой вещи нет")
    assert refusal(aliya, "clothes/vest/buy") == (409, "Эта вещь у вас уже есть")
    assert refusal(aliya, "me/look", "PUT", item="hoodie")[0] == 409
    assert refusal(aliya, "me/look", "PUT", item="hero")[0] == 409
    assert refusal(aliya, "me/look", "PUT", item="crown")[0] == 422
    act(aliya, "clothes/hoodie/buy")
    assert refusal(aliya, "clothes/hoodie/buy")[0] == 409
    for item in ("vest", "medal", "coral"):
        act(aliya, "me/look", "PUT", item=item)
    look = me(aliya)["person"]["look"]
    assert look == {"outfit": "vest", "accessory": "medal", "color": "coral"}
    assert me(aliya)["links"] == 5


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
        "last_award", "appearance", "look",
    }  # fmt: skip
    assert all(set(person) == allowed for person in city["people"])
    assert late_person not in str(city["teams"]) + str(details(aliya, "mytime"))
    assert "Разобрать отклики" not in str(city) + str(details(aliya, "myhunt"))


def test_notifications(aliya):
    act(aliya, "demo/celebrate")
    rows = aliya.get(f"{CITY}/notifications").json()
    assert (rows[0]["kind"], rows[0]["read"], me(aliya)["unread"]) == ("celebration", False, 2)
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
    ("POST", "quests/coffee/answer", {"option": 0}),
    ("POST", "steps/research-1/complete", None),
    ("POST", "awards/1/collect", None),
    ("POST", "clothes/hoodie/buy", None),
    ("PUT", "me/look", {"item": "green"}),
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


def test_skill_names_only_what_its_next_level_opens(aliya, db):
    assert find(me(aliya)["skills"], "research")["unlocks"] == "Очки"
    db.execute(update(Skill).where(Skill.key == "research").values(experience=300))
    db.commit()
    assert find(me(aliya)["skills"], "research")["unlocks"] is None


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

APPEARANCE = {"hair": "curly", "hair_color": "#a8452c", "skin": "#cf9668"}
CHARACTER: dict[str, Any] = {"appearance": APPEARANCE, "color": "green"}


def join(client: TestClient, key: str = "myteam") -> dict:
    return act(client, "me", **CHARACTER, team_id=team(client, key)["id"])


def test_a_guest_makes_a_character(guest, asel):
    assert join(guest)["links"] == 25
    mine, city = me(guest), guest.get(CITY).json()
    assert mine["person"]["appearance"] == APPEARANCE
    assert mine["person"]["look"] == {"outfit": "tshirt", "accessory": "none", "color": "green"}
    assert (mine["links"], mine["person"]["level"], mine["person"]["status"]) == (25, 1, "away")
    assert (city["viewer_team_id"], city["residents"]) == (team(guest)["id"], 41)
    assert find(mine["awards"], "fifty_people")["progress"] == 41
    assert find(mine["awards"], "first_day")["state"] == "ready"
    assert len(mine["skills"]) == 4
    assert notices(asel, "city")[0] == f"Новый человек в команде: {mine['person']['name']}"
    act(guest, "clothes/hoodie/buy")
    act(guest, "quests/coffee/answer", option=0)
    assert me(guest)["links"] == 10


def test_character_refusals(guest, aliya):
    assert refusal(guest, "me", team_id=999, **CHARACTER) == (422, "Такой команды нет")
    own = team(guest)["id"]
    odd: dict[str, Any] = CHARACTER | {"appearance": APPEARANCE | {"skin": "#00ff00"}}
    assert refusal(guest, "me", **odd, team_id=own)[0] == 422
    assert refusal(aliya, "me", team_id=own, **CHARACTER) == (409, "Персонаж у вас уже есть")
    assert refusal(guest, "me/appearance", "PUT", **APPEARANCE)[0] == 403


def test_changing_the_appearance_keeps_the_clothes(aliya):
    act(aliya, "me/appearance", "PUT", **APPEARANCE)
    person = me(aliya)["person"]
    assert person["appearance"] == APPEARANCE
    assert person["look"]["color"] == "blue"


def test_a_new_person_does_not_hold_the_team_back(guest, aliya):
    join(guest)
    act(aliya, "vote", "PUT", item="aquarium")
    assert details(aliya)["shop"]["winner"] == "aquarium"  # not waiting for who is not here
    act(guest, "vote", "PUT", item="aquarium")
    shop = details(aliya)["shop"]
    assert (shop["voted"], shop["voters"]) == (6, 6)
    act(aliya, "demo/next-day")
    assert (team(aliya)["late"], me(guest)["attendance"]["expected_at"]) == (0, None)
    assert act(guest, "check-in")["message"] == "Вовремя"
    assert me(guest)["person"]["status"] == "working"


def test_a_reset_keeps_own_characters_as_beginners(guest, aliya):
    join(guest)
    act(guest, "clothes/hoodie/buy")
    for _ in range(2):
        act(aliya, "demo/reset")
        mine = me(guest)
        assert mine["person"]["appearance"] == APPEARANCE
        assert mine["person"]["look"] == {"outfit": "tshirt", "accessory": "none", "color": "green"}
        assert (mine["links"], len(aliya.get(CITY).json()["people"])) == (25, 41)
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
    body = CHARACTER | {"team_id": team(guest)["id"]}
    codes, detail = together((guest, "me", body), (guest, "me", body))
    assert (codes, detail) == ([200, 409], "Персонаж у вас уже есть")
    assert me(guest)["links"] == 25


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


def test_links_cannot_be_spent_twice(aliya, together):
    # Different things have different ledger keys, so only the lock protects the balance.
    codes, detail = together((aliya, "clothes/hoodie/buy"), (aliya, "clothes/dress/buy"))
    assert codes == [200, 409]
    assert detail.startswith("Вам не хватает линков")
    assert me(aliya)["links"] in (0, 5)


def test_two_teams_collect_a_company_award_at_once(aliya, sign_in, db, together):
    award = award_id(aliya, "record_year")
    other = sign_in("Вера Пак")
    codes, detail = together((aliya, f"awards/{award}/collect"), (other, f"awards/{award}/collect"))
    assert (codes, detail) == ([200, 409], "Эта награда уже получена")
    news = select(func.count()).where(Notification.text.startswith("Компания получает"))
    assert db.scalar(news) == 39


def test_a_repeated_ledger_key_is_a_polite_refusal(aliya, db):
    user_id = me(aliya)["person"]["id"]
    now = datetime.now(UTC)
    key = f"quest:{user_id}:{FIRST_DAY}:coffee"
    db.add(LinkEntry(user_id=user_id, amount=5, key=key, created_at=now))
    db.commit()
    assert refusal(aliya, "quests/coffee/answer", option=0) == (
        409,
        "Это уже сделано. Обновите страницу",
    )
    assert find(me(aliya)["quests"], "coffee")["answer"] is None  # nothing was saved


def test_real_passwords_work(db, client):
    """Only this test pays for hashing."""
    seed_city(db)
    db.commit()
    for email in (ALIYA, ASEL):
        assert login(client, email, city_seed.PASSWORDS[email]).status_code == 200
