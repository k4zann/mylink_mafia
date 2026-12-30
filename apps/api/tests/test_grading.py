from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.city.seed import ALIYA, ASEL, PASSWORDS, reset_city, seed_city
from app.core.models import LinkEntry, Position, Role, Team, User
from app.grading import drafts
from app.grading.models import Grade, GradeTask, Size, TaskType
from app.grading.seed import LADDERS, seed_grading
from app.main import app
from tests.conftest import add_user
from tests.test_auth import login

ME = "/api/grading/me"
PEOPLE = "/api/grading/people"
TASKS = "/api/grading/tasks"
LADDER = "/api/grading/ladders"
GRADES = "/api/grading/grades"
GRADE_TASKS = "/api/grading/grade-tasks"
EXTRA = {"title": "Курс по Excel", "description": "", "type": "learning", "size": "medium"}
REQUIRED = EXTRA | {"title": "Сдать экзамен", "required": True}


def add_ladder(db: Session, position: Position, plan: dict[str, list[Size]]) -> None:
    """Grades in order; each has one task per size given."""
    for rank, (name, sizes) in enumerate(plan.items()):
        grade = Grade(position_id=position.id, rank=rank, name=name)
        db.add(grade)
        db.flush()
        for number, size in enumerate(sizes, start=1):
            db.add(
                GradeTask(
                    grade_id=grade.id,
                    title=f"{name}: задача {number}",
                    description="",
                    type=TaskType.practice,
                    size=size,
                )
            )
    db.commit()


def add_team(db: Session, key: str, lead: User, *members: User) -> Team:
    team = Team(key=key, name=f"Команда {key}", description="", lead_id=lead.id)
    db.add(team)
    db.flush()
    for user in (lead, *members):
        user.team_id = team.id
    db.commit()
    return team


@pytest.fixture
def ladder(db: Session, position: Position) -> None:
    add_ladder(
        db, position, {"Junior": [], "Middle": [Size.small, Size.large], "Senior": [Size.medium]}
    )


@pytest.fixture
def lead(db: Session, position: Position, ladder: None) -> User:
    return add_user(db, position, "lead@example.com", Role.employee)


@pytest.fixture
def team(db: Session, lead: User, employee: User) -> Team:
    return add_team(db, "one", lead, employee)


@pytest.fixture
def me(client: TestClient, employee: User, team: Team) -> TestClient:
    """The signed-in employee, a member of the lead's team."""
    login(client, employee.email)
    return client


def signed_in(email: str) -> TestClient:
    """A client of its own for one more person."""
    client = TestClient(app)
    assert login(client, email).status_code == 200
    return client


@pytest.fixture
def boss(lead: User, team: Team) -> TestClient:
    return signed_in(lead.email)


@pytest.fixture
def hr(admin: User) -> TestClient:
    return signed_in(admin.email)


def mine(client: TestClient) -> dict:
    return client.get(ME).json()["progress"]


def required(client: TestClient) -> list[dict]:
    return [task for task in mine(client)["tasks"] if task["required"]]


def submit(client: TestClient, task: dict, comment: str = ""):
    return client.post(f"{TASKS}/{task['id']}/submit", json={"comment": comment})


def approve(client: TestClient, task: dict):
    return client.post(f"{TASKS}/{task['id']}/approve")


def finish_required(me: TestClient, boss: TestClient) -> None:
    for task in required(me):
        assert submit(me, task).status_code == 200
        assert approve(boss, task).status_code == 200


def balance(db: Session, **owner: int) -> int:
    """What the shared ledger holds for a user or a team."""
    column = LinkEntry.user_id if "user_id" in owner else LinkEntry.team_id
    (value,) = owner.values()
    return db.scalar(select(func.sum(LinkEntry.amount)).where(column == value)) or 0


def ladder_of(hr: TestClient, position: Position) -> list[dict]:
    return hr.get(f"{LADDER}/{position.id}").json()["grades"]


# --- Progress ---


def test_new_member_starts_at_lowest_grade_with_a_copy_of_the_next_grades_tasks(me: TestClient):
    body = mine(me)

    assert body["grade"]["name"] == "Junior"
    assert body["next_grade"]["name"] == "Middle"
    assert (body["required_done"], body["required_total"], body["ready"]) == (0, 2, False)
    assert [(task["title"], task["links"], task["status"]) for task in body["tasks"]] == [
        ("Middle: задача 1", 5, "open"),
        ("Middle: задача 2", 20, "open"),
    ]
    assert body["earned"] == 0
    assert body["user"]["team"] == "Команда one"


def test_opening_progress_twice_does_not_repeat_tasks(me: TestClient):
    mine(me)

    assert len(mine(me)["tasks"]) == 2


def test_grading_is_only_for_people_in_a_team(
    client: TestClient, employee: User, ladder: None, hr: TestClient
):
    login(client, employee.email)

    assert client.get(ME).json() == {
        "progress": None,
        "note": "Грейды доступны участникам команд",
        "can_review": False,
    }
    assert hr.get(f"{PEOPLE}/{employee.id}").status_code == 403
    assert hr.get(PEOPLE).json() == []


def test_position_without_ladder_has_no_progress(db: Session, client: TestClient, employee: User):
    lead = add_user(db, employee.position, "lead@example.com", Role.employee)
    add_team(db, "one", lead, employee)
    login(client, employee.email)

    assert client.get(ME).json() == {
        "progress": None,
        "note": "Для этой должности пока нет грейдов",
        "can_review": False,
    }
    assert signed_in(lead.email).get(f"{PEOPLE}/{employee.id}").status_code == 404


def test_progress_needs_sign_in(client: TestClient):
    assert client.get(ME).status_code == 401


# --- Submit and review ---


def test_submitting_pays_nothing_until_reviewed(db: Session, me: TestClient, employee: User):
    task = required(me)[0]

    response = submit(me, task, "Готово, см. отчёт")

    assert response.status_code == 200
    assert response.json()["status"] == "submitted"
    assert response.json()["comment"] == "Готово, см. отчёт"
    assert balance(db, user_id=employee.id) == 0


def test_approval_pays_links_once_and_moves_progress(
    db: Session, me: TestClient, boss: TestClient, employee: User, team: Team
):
    task = required(me)[0]
    submit(me, task)

    first = approve(boss, task)
    second = approve(boss, task)

    assert first.status_code == 200
    assert first.json()["status"] == "approved"
    assert second.status_code == 409
    body = mine(me)
    assert body["earned"] == 5
    assert (body["required_done"], body["required_total"]) == (1, 2)
    assert balance(db, user_id=employee.id) == 5
    assert balance(db, team_id=team.id) == 0


def test_approvals_at_the_same_moment_pay_once(me: TestClient, lead: User):
    task = required(me)[0]
    submit(me, task)
    bosses = [signed_in(lead.email) for _ in range(4)]

    with ThreadPoolExecutor(4) as pool:
        codes = sorted(pool.map(lambda boss: approve(boss, task).status_code, bosses))

    assert codes == [200, 409, 409, 409]
    assert mine(me)["earned"] == 5


def test_task_that_was_not_submitted_cannot_be_approved(me: TestClient, boss: TestClient):
    response = approve(boss, required(me)[0])

    assert response.status_code == 409
    assert mine(me)["earned"] == 0


def test_sent_back_task_shows_the_comment_and_can_be_submitted_again(
    me: TestClient, boss: TestClient
):
    task = required(me)[0]
    submit(me, task)

    returned = boss.post(f"{TASKS}/{task['id']}/return", json={"comment": "Нет отчёта"})

    assert returned.status_code == 200
    assert (returned.json()["status"], returned.json()["review_comment"]) == ("open", "Нет отчёта")
    assert boss.post(f"{TASKS}/{task['id']}/return", json={"comment": "Ещё"}).status_code == 409
    assert submit(me, task).status_code == 200


def test_sending_back_needs_a_comment(me: TestClient, boss: TestClient):
    task = required(me)[0]
    submit(me, task)

    assert boss.post(f"{TASKS}/{task['id']}/return", json={"comment": ""}).status_code == 422


def test_approved_or_submitted_task_cannot_be_submitted(me: TestClient, boss: TestClient):
    task = required(me)[0]
    submit(me, task)
    assert submit(me, task).status_code == 409
    approve(boss, task)

    assert submit(me, task).status_code == 409


def test_someone_elses_task_cannot_be_submitted(me: TestClient, boss: TestClient):
    theirs = required(boss)[0]

    assert submit(me, theirs).status_code == 404


# --- Who may review ---


def test_only_the_teams_lead_or_an_admin_reviews(
    db: Session, me: TestClient, hr: TestClient, employee: User
):
    other_lead = add_user(db, employee.position, "other-lead@example.com", Role.employee)
    add_team(db, "two", other_lead)
    colleague = add_user(db, employee.position, "colleague@example.com", Role.employee)
    colleague.team_id = employee.team_id
    db.commit()
    add_user(db, employee.position, "expert@example.com", Role.expert)
    task = required(me)[0]
    submit(me, task)

    for email in ("other-lead@example.com", "colleague@example.com", "expert@example.com"):
        outsider = signed_in(email)
        assert approve(outsider, task).status_code == 403, email
        assert outsider.get(f"{PEOPLE}/{employee.id}").status_code == 403, email
        assert outsider.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA).status_code == 403, email
        assert outsider.put(f"{TASKS}/{task['id']}", json=EXTRA).status_code == 403, email
        assert outsider.post(f"{PEOPLE}/{employee.id}/grade").status_code == 403, email
    assert approve(me, task).status_code == 403
    assert approve(hr, task).status_code == 200


def test_a_leads_own_work_is_reviewed_only_by_an_admin(
    db: Session, boss: TestClient, lead: User, hr: TestClient
):
    other_lead = add_user(db, lead.position, "other-lead@example.com", Role.employee)
    add_team(db, "two", other_lead)
    task = required(boss)[0]
    submit(boss, task)

    assert approve(boss, task).status_code == 403
    assert approve(signed_in(other_lead.email), task).status_code == 403
    assert boss.post(f"{PEOPLE}/{lead.id}/grade").status_code == 403
    assert approve(hr, task).status_code == 200


def test_an_admin_does_not_review_themselves(db: Session, hr: TestClient, admin: User, team: Team):
    admin.team_id = team.id
    db.commit()
    task = required(hr)[0]
    submit(hr, task)

    assert approve(hr, task).status_code == 403
    assert hr.put(f"{PEOPLE}/{admin.id}/grade", json={"grade_id": 1}).status_code == 403


# --- Changing a plan ---


def test_extra_task_pays_links_but_does_not_move_the_grade(
    me: TestClient, boss: TestClient, employee: User
):
    created = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA)

    assert created.status_code == 201
    assert (created.json()["required"], created.json()["links"]) == (False, 10)
    submit(me, created.json())
    approve(boss, created.json())
    body = mine(me)
    assert body["earned"] == 10
    assert (body["required_done"], body["required_total"]) == (0, 2)


def test_two_people_in_one_position_can_have_different_required_tasks(
    db: Session, me: TestClient, boss: TestClient, employee: User
):
    colleague = add_user(db, employee.position, "colleague@example.com", Role.employee)
    colleague.team_id = employee.team_id
    db.commit()

    created = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=REQUIRED)

    assert (created.status_code, created.json()["required"]) == (201, True)
    assert mine(me)["required_total"] == 3
    assert mine(signed_in(colleague.email))["required_total"] == 2


def test_open_task_can_be_edited_and_turned_into_an_extra(me: TestClient, boss: TestClient):
    task = required(me)[0]

    edited = boss.put(f"{TASKS}/{task['id']}", json=EXTRA | {"size": "large"})

    assert edited.status_code == 200
    assert mine(me)["tasks"][0] == task | EXTRA | {"size": "large", "links": 20, "required": False}
    assert mine(me)["required_total"] == 1
    submit(me, task)
    assert boss.put(f"{TASKS}/{task['id']}", json=EXTRA).status_code == 409
    assert me.put(f"{TASKS}/{task['id']}", json=EXTRA).status_code == 403


def test_any_task_can_be_deleted_until_it_is_approved(
    me: TestClient, boss: TestClient, employee: User
):
    first, second = required(me)
    extra = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA).json()
    submit(me, second)
    approve(boss, second)

    assert boss.delete(f"{TASKS}/{first['id']}").status_code == 204
    assert boss.delete(f"{TASKS}/{extra['id']}").status_code == 204
    assert boss.delete(f"{TASKS}/{second['id']}").status_code == 409
    assert me.delete(f"{TASKS}/{second['id']}").status_code == 403
    assert [task["id"] for task in mine(me)["tasks"]] == [second["id"]]


def test_task_needs_a_title(boss: TestClient, employee: User):
    response = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA | {"title": " "})

    assert response.status_code == 422


# --- New grade ---


def test_grade_is_not_confirmed_while_a_required_task_is_open(
    me: TestClient, boss: TestClient, employee: User
):
    task = required(me)[0]
    submit(me, task)
    approve(boss, task)

    response = boss.post(f"{PEOPLE}/{employee.id}/grade")

    assert response.status_code == 409
    assert mine(me)["grade"]["name"] == "Junior"


def test_nobody_is_ready_without_a_required_task(me: TestClient, boss: TestClient, employee: User):
    for task in required(me):
        boss.delete(f"{TASKS}/{task['id']}")

    assert mine(me)["ready"] is False
    assert boss.post(f"{PEOPLE}/{employee.id}/grade").status_code == 409


def test_confirming_moves_one_grade_and_pays_the_person_and_the_team_once(
    db: Session, me: TestClient, boss: TestClient, employee: User, team: Team
):
    extra = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA).json()
    finish_required(me, boss)
    assert mine(me)["ready"] is True

    first = boss.post(f"{PEOPLE}/{employee.id}/grade")
    second = boss.post(f"{PEOPLE}/{employee.id}/grade")

    assert first.status_code == 200
    assert second.status_code == 409
    body = mine(me)
    assert body["grade"]["name"] == "Middle"
    assert body["next_grade"]["name"] == "Senior"
    assert body["earned"] == 5 + 20 + 50
    assert balance(db, user_id=employee.id) == 5 + 20 + 50
    assert balance(db, team_id=team.id) == 50
    assert (body["required_done"], body["required_total"], body["ready"]) == (0, 1, False)
    assert [task["title"] for task in body["tasks"]] == [extra["title"], "Senior: задача 1"]


def test_top_grade_has_no_next_grade_and_still_earns_from_extras(
    me: TestClient, boss: TestClient, employee: User
):
    for _ in range(2):
        finish_required(me, boss)
        assert boss.post(f"{PEOPLE}/{employee.id}/grade").status_code == 200
    extra = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA).json()
    submit(me, extra)
    approve(boss, extra)

    body = mine(me)

    assert body["grade"]["name"] == "Senior"
    assert body["next_grade"] is None
    assert body["ready"] is False
    assert body["earned"] == 5 + 20 + 50 + 10 + 50 + 10
    assert boss.post(f"{PEOPLE}/{employee.id}/grade").status_code == 409
    assert boss.post(f"{PEOPLE}/{employee.id}/tasks", json=REQUIRED).status_code == 409


def test_only_an_admin_sets_a_grade_and_it_pays_nothing(
    db: Session,
    me: TestClient,
    boss: TestClient,
    hr: TestClient,
    employee: User,
    position: Position,
    team: Team,
):
    first, second = required(me)
    submit(me, first)
    approve(boss, first)
    submit(me, second)
    extra = boss.post(f"{PEOPLE}/{employee.id}/tasks", json=EXTRA).json()
    middle = ladder_of(hr, position)[1]

    refused = boss.put(f"{PEOPLE}/{employee.id}/grade", json={"grade_id": middle["id"]})
    moved = hr.put(f"{PEOPLE}/{employee.id}/grade", json={"grade_id": middle["id"]})

    assert refused.status_code == 403
    assert moved.status_code == 200
    body = mine(me)
    assert (body["grade"]["name"], body["next_grade"]["name"]) == ("Middle", "Senior")
    assert [task["title"] for task in body["tasks"]] == [extra["title"], "Senior: задача 1"]
    assert body["earned"] == 5  # the task approved before; nothing for the grade
    assert balance(db, team_id=team.id) == 0
    assert hr.put(f"{PEOPLE}/{employee.id}/grade", json={"grade_id": 999}).status_code == 404


# --- Review pages ---


def test_lead_sees_their_teams_and_what_waits(
    db: Session, me: TestClient, boss: TestClient, employee: User, hr: TestClient, lead: User
):
    other_lead = add_user(db, employee.position, "other-lead@example.com", Role.employee)
    add_team(db, "two", other_lead)
    add_user(db, employee.position, "loner@example.com", Role.employee)
    task = required(me)[0]
    submit(me, task)

    people = boss.get(PEOPLE).json()
    everyone = hr.get(PEOPLE).json()

    assert [person["user"]["id"] for person in people] == [employee.id]
    assert (people[0]["grade"]["name"], people[0]["waiting"]) == ("Junior", 1)
    assert (people[0]["required_done"], people[0]["required_total"]) == (0, 2)
    assert {person["user"]["id"] for person in everyone} == {employee.id, lead.id, other_lead.id}
    assert me.get(PEOPLE).status_code == 403
    assert (me.get(ME).json()["can_review"], boss.get(ME).json()["can_review"]) == (False, True)
    assert hr.get(ME).json()["can_review"] is True
    page = boss.get(f"{PEOPLE}/{employee.id}").json()
    assert page["user"]["name"] == employee.name
    assert [item["status"] for item in page["tasks"]] == ["submitted", "open"]


# --- Ladders ---


def test_only_an_admin_sees_and_edits_ladders(
    me: TestClient, boss: TestClient, hr: TestClient, position: Position
):
    grades = ladder_of(hr, position)

    assert [(grade["name"], len(grade["tasks"])) for grade in grades] == [
        ("Junior", 0),
        ("Middle", 2),
        ("Senior", 1),
    ]
    assert grades[1]["tasks"][0]["links"] == 5
    for outsider in (me, boss):
        assert outsider.get(f"{LADDER}/{position.id}").status_code == 403
        assert (
            outsider.post(f"{LADDER}/{position.id}/grades", json={"name": "X"}).status_code == 403
        )
        assert outsider.put(f"{GRADES}/{grades[0]['id']}", json={"name": "X"}).status_code == 403
        assert outsider.delete(f"{GRADES}/{grades[2]['id']}").status_code == 403
        assert outsider.post(f"{GRADES}/{grades[1]['id']}/tasks", json=EXTRA).status_code == 403
        assert outsider.post(f"{GRADES}/{grades[1]['id']}/drafts").status_code == 403
    assert hr.get(f"{LADDER}/999").status_code == 404


def test_ladder_edit_reaches_only_those_who_head_to_the_grade_later(
    db: Session, me: TestClient, hr: TestClient, employee: User, position: Position
):
    mine(me)  # already heading to Middle
    middle = ladder_of(hr, position)[1]

    added = hr.post(f"{GRADES}/{middle['id']}/tasks", json=EXTRA)
    edited = hr.put(f"{GRADE_TASKS}/{middle['tasks'][0]['id']}", json=EXTRA | {"title": "Новая"})
    removed = hr.delete(f"{GRADE_TASKS}/{middle['tasks'][1]['id']}")

    assert (added.status_code, edited.status_code, removed.status_code) == (201, 200, 204)
    assert [task["title"] for task in mine(me)["tasks"]] == ["Middle: задача 1", "Middle: задача 2"]
    newcomer = add_user(db, position, "newcomer@example.com", Role.employee)
    newcomer.team_id = employee.team_id
    db.commit()
    assert [task["title"] for task in mine(signed_in(newcomer.email))["tasks"]] == [
        "Новая",
        "Курс по Excel",
    ]


def test_admin_adds_and_renames_grades_and_starts_a_ladder_for_a_new_position(
    db: Session, hr: TestClient, me: TestClient, position: Position
):
    other = Position(name="Работник склада", has_physical_risk=True)
    db.add(other)
    db.commit()

    started = hr.post(f"{LADDER}/{other.id}/grades", json={"name": "Стажёр"})
    hr.post(f"{LADDER}/{other.id}/grades", json={"name": "Junior"})
    first = started.json()["grades"][0]
    renamed = hr.put(f"{GRADES}/{first['id']}", json={"name": "Новичок"})

    assert started.status_code == 201
    assert [grade["name"] for grade in renamed.json()["grades"]] == ["Новичок", "Junior"]
    assert hr.post(f"{GRADES}/{first['id']}/tasks", json=EXTRA).status_code == 409  # the lowest
    assert hr.post(f"{LADDER}/{other.id}/grades", json={"name": " "}).status_code == 422
    junior = ladder_of(hr, position)[0]
    hr.put(f"{GRADES}/{junior['id']}", json={"name": "Младший"})
    assert mine(me)["grade"]["name"] == "Младший"  # a grade in use can be renamed


def test_only_the_last_grade_is_deleted_and_only_while_unused(
    me: TestClient, boss: TestClient, hr: TestClient, employee: User, position: Position
):
    mine(me)  # on Junior, heading to Middle
    junior, middle, senior = ladder_of(hr, position)

    assert (junior["can_delete"], middle["can_delete"], senior["can_delete"]) == (
        False,
        False,
        True,
    )
    assert hr.delete(f"{GRADES}/{middle['id']}").status_code == 409
    assert hr.delete(f"{GRADES}/{senior['id']}").status_code == 204
    assert ladder_of(hr, position)[-1]["can_delete"] is False
    assert hr.delete(f"{GRADES}/{middle['id']}").status_code == 409  # someone is heading to it
    assert mine(me)["next_grade"]["name"] == "Middle"


# --- AI drafts ---


def test_drafts_come_from_claude_and_are_not_given_to_the_employee(
    me: TestClient, boss: TestClient, employee: User, monkeypatch: pytest.MonkeyPatch
):
    asked: list[str] = []

    def ask(instructions: str, content: str, answer: type[drafts.Drafts]) -> drafts.Drafts:
        asked.append(content)
        return answer.model_validate({"tasks": [EXTRA]})

    monkeypatch.setattr(drafts, "ask", ask)

    response = boss.post(f"{PEOPLE}/{employee.id}/drafts")

    assert response.status_code == 200
    assert response.json() == [EXTRA]
    assert "Электрик" in asked[0]
    assert "Junior" in asked[0]
    assert "Middle: задача 1" in asked[0]
    assert len(mine(me)["tasks"]) == 2


def test_drafts_for_a_grade_are_not_saved_to_the_ladder(
    hr: TestClient, position: Position, ladder: None, monkeypatch: pytest.MonkeyPatch
):
    asked: list[str] = []

    def ask(instructions: str, content: str, answer: type[drafts.Drafts]) -> drafts.Drafts:
        asked.append(content)
        return answer.model_validate({"tasks": [EXTRA]})

    monkeypatch.setattr(drafts, "ask", ask)
    junior, middle, _ = ladder_of(hr, position)

    response = hr.post(f"{GRADES}/{middle['id']}/drafts")

    assert response.status_code == 200
    assert response.json() == [EXTRA]
    assert all(word in asked[0] for word in ("Электрик", "Junior", "Middle", "Middle: задача 1"))
    assert len(ladder_of(hr, position)[1]["tasks"]) == 2
    assert hr.post(f"{GRADES}/{junior['id']}/drafts").status_code == 409


def test_claude_failure_is_a_clear_error(
    boss: TestClient,
    hr: TestClient,
    employee: User,
    position: Position,
    monkeypatch: pytest.MonkeyPatch,
):
    def ask(*_: object) -> drafts.Drafts:
        raise drafts.ClaudeError

    monkeypatch.setattr(drafts, "ask", ask)
    middle = ladder_of(hr, position)[1]

    for response in (
        boss.post(f"{PEOPLE}/{employee.id}/drafts"),
        hr.post(f"{GRADES}/{middle['id']}/drafts"),
    ):
        assert response.status_code == 502
        assert response.json() == {"detail": "Claude не ответил. Добавьте задачу вручную."}


def test_employee_cannot_ask_for_drafts(me: TestClient, employee: User):
    assert me.post(f"{PEOPLE}/{employee.id}/drafts").status_code == 403


# --- With MyCity ---


def test_links_from_grading_show_in_the_city_and_survive_its_reset(db: Session):
    db.add(Position(name="Продуктовый дизайнер", has_physical_risk=False))
    db.commit()
    seed_city(db)
    seed_grading(db)
    db.commit()
    aliya, asel = (TestClient(app) for _ in range(2))
    assert login(aliya, ALIYA, PASSWORDS[ALIYA]).status_code == 200
    assert login(asel, ASEL, PASSWORDS[ASEL]).status_code == 200
    before = aliya.get("/api/city/me").json()["contribution"]
    task = required(aliya)[0]
    submit(aliya, task)

    assert approve(asel, task).status_code == 200

    assert aliya.get("/api/city/me").json()["contribution"] == before + task["links"]
    reset_city(db)
    db.commit()
    assert aliya.get("/api/city/me").json()["contribution"] == before + task["links"]
    assert mine(aliya)["earned"] == task["links"]


# --- Demo data ---


def test_seed_gives_each_starting_position_a_ladder_once(db: Session):
    db.add_all(Position(name=name, has_physical_risk=False) for name in LADDERS)
    db.commit()

    seed_grading(db)
    seed_grading(db)
    db.commit()

    assert db.scalar(select(func.count()).select_from(Grade)) == 5 * 4 + 2
    assert db.scalar(select(func.count()).select_from(GradeTask)) == 5 * 3 * 4 + 4
