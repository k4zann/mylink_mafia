"""Loads the city and turns it into what the API returns. Changes nothing."""

from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date, datetime
from typing import Literal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.city import catalog, rules
from app.city.clock import city_now, get_state
from app.city.models import (
    Attendance,
    Award,
    CityEmployee,
    CityState,
    CityTask,
    CityTeam,
    CompanyGoal,
    GrowthStep,
    Notification,
    Skill,
    StepStatus,
    TeamItem,
    Thanks,
    Vote,
    WorkStatus,
)
from app.city.rules import ALMATY, Arrival, TeamStatus
from app.city.schemas import (
    AppearanceOut,
    AttendanceOut,
    AwardOut,
    CityOut,
    ClothingOut,
    CompanyGoalOut,
    EmployeeOfMonthOut,
    GoalKey,
    GoalOut,
    LookOut,
    MeOut,
    PersonOut,
    ScoreOut,
    ShopItemOut,
    ShopOut,
    SkillOut,
    StepOut,
    TaskOut,
    TeamDetailsOut,
    TeamOut,
    ThanksOut,
)
from app.config import settings
from app.core.models import LinkEntry, Team

ON_LEAVE = {WorkStatus.vacation, WorkStatus.off_work}
IN_OFFICE = {WorkStatus.working, WorkStatus.meeting}
THANKS_A_DAY = 3
GOAL_LINKS: dict[GoalKey, int] = {"on_time": 50, "tasks": 60, "project": 100}


def goal_link_key(goal: GoalKey, team_id: int, today: date) -> str:
    """The ledger key of a weekly goal, so each goal pays once a week."""
    return f"goal:{goal}:{team_id}:{rules.week_key(today)}"


@dataclass
class City:
    """Everything needed to answer any question about teams, read once per request."""

    now: datetime
    state: CityState
    teams: dict[int, Team]
    city_teams: dict[int, CityTeam]
    employees: dict[int, CityEmployee]
    attendance: dict[int, dict[date, Attendance]]
    overdue: Counter[int]  # by user
    team_links: dict[int, int]
    paid_keys: set[str]  # weekly goals already collected
    items: dict[int, list[str]]
    votes: dict[int, str]
    awards: list[Award]
    goal: CompanyGoal | None  # the current one, or the last one given
    goal_links: int

    @property
    def today(self) -> date:
        return self.now.date()

    @property
    def people_in_teams(self) -> int:
        """Those who can bring links to the company's goal."""
        return sum(e.user.team_id is not None for e in self.employees.values())

    def members(self, team_id: int) -> list[CityEmployee]:
        return [e for e in self.employees.values() if e.user.team_id == team_id]

    def arrivals(self, team_id: int, day: date) -> list[Arrival]:
        rows = [self.attendance[e.user_id].get(day) for e in self.members(team_id)]
        return [
            Arrival(row.expected_at.astimezone(ALMATY), row.check_in)
            for row in rows
            if row and row.expected_at
        ]

    def late(self, team_id: int) -> int:
        return sum(rules.is_late(a, self.now) for a in self.arrivals(team_id, self.today))

    def overdue_tasks(self, team_id: int) -> int:
        return sum(self.overdue[e.user_id] for e in self.members(team_id))

    def status(self, team_id: int) -> TeamStatus:
        return rules.team_status(self.late(team_id), self.overdue_tasks(team_id))

    def on_time_days(self, team_id: int) -> int:
        return sum(
            rules.is_day_on_time(self.arrivals(team_id, day), self.now)
            for day in rules.last_workdays(self.today)
        )

    def score(self, team_id: int) -> rules.Score:
        team = self.city_teams[team_id]
        return rules.score(
            self.on_time_days(team_id),
            self.overdue_tasks(team_id),
            team.project_done,
            team.project_total,
            team.learned,
        )

    def confirmer(self, employee: CityEmployee) -> CityEmployee | None:
        """The lead who confirms the person's steps, if there is one who can sign in to do it."""
        team = self.teams.get(employee.user.team_id or 0)
        lead = self.employees.get(team.lead_id or 0) if team else None
        if lead is None or lead is employee or lead.user.email not in catalog.PASSWORDS:
            return None
        return lead

    def ready_links(self, team_id: int) -> int:
        return sum(goal.links for goal in self.goals(team_id) if goal.state == "ready")

    def goals(self, team_id: int) -> list[GoalOut]:
        team = self.city_teams[team_id]
        days, overdue = self.on_time_days(team_id), self.overdue_tasks(team_id)
        progress: list[tuple[GoalKey, str, int, int, str | None]] = [
            ("on_time", "Неделя без опозданий", days, 5, None),
            (
                "tasks",
                "Все задачи в срок",
                int(overdue == 0),
                1,
                f"Осталось закрыть: {overdue}" if overdue else None,
            ),
            ("project", team.project_title, team.project_done, team.project_total, None),
        ]
        meanings = catalog.GOAL_MEANINGS | {
            "project": catalog.PROJECT_MEANINGS[self.teams[team_id].key]
        }
        return [
            GoalOut(
                key=key,
                title=title,
                meaning=meanings[key],
                links=GOAL_LINKS[key],
                done=done,
                total=total,
                note=note,
                state="collected"
                if goal_link_key(key, team_id, self.today) in self.paid_keys
                else "ready"
                if done >= total
                else "in_progress",
            )
            for key, title, done, total, note in progress
        ]


def load_city(db: Session) -> City:
    state = get_state(db)
    now = city_now(state)
    employees = {
        e.user_id: e for e in db.scalars(select(CityEmployee).order_by(CityEmployee.user_id))
    }
    attendance: dict[int, dict[date, Attendance]] = defaultdict(dict)
    first_day = rules.last_workdays(now.date())[0]
    for row in db.scalars(select(Attendance).where(Attendance.day >= first_day)):
        attendance[row.user_id][row.day] = row
    items: dict[int, list[str]] = defaultdict(list)
    for item in db.scalars(select(TeamItem).order_by(TeamItem.item)):
        items[item.team_id].append(item.item)
    overdue = db.execute(
        select(CityTask.user_id, func.count())
        .where(CityTask.completed_at.is_(None), CityTask.due < now.date())
        .group_by(CityTask.user_id)
    )
    links = db.execute(
        select(LinkEntry.team_id, func.sum(LinkEntry.amount))
        .where(LinkEntry.team_id.is_not(None))
        .group_by(LinkEntry.team_id)
    )
    goal = db.scalar(select(CompanyGoal).order_by(CompanyGoal.id.desc()).limit(1))
    collected = select(func.sum(LinkEntry.amount)).where(
        LinkEntry.goal_id == (goal.id if goal else None)
    )
    city_teams = {t.team_id: t for t in db.scalars(select(CityTeam).order_by(CityTeam.team_id))}
    return City(
        now=now,
        state=state,
        teams={t.id: t for t in db.scalars(select(Team)) if t.id in city_teams},
        city_teams=city_teams,
        employees=employees,
        attendance=attendance,
        overdue=Counter({user_id: count for user_id, count in overdue}),
        team_links={team_id: total for team_id, total in links if team_id},
        goal=goal,
        goal_links=db.scalar(collected) or 0 if goal else 0,
        paid_keys=set(db.scalars(select(LinkEntry.key).where(LinkEntry.key.startswith("goal:")))),
        items=items,
        votes={v.user_id: v.item for v in db.scalars(select(Vote))},
        awards=list(db.scalars(select(Award).order_by(Award.id))),
    )


# --- Shared by several answers ---


def person_out(city: City, employee: CityEmployee, viewer_id: int | None) -> PersonOut:
    user = employee.user
    received = [
        a for a in city.awards if a.user_id == employee.user_id and a.collected_at is not None
    ]
    received.sort(key=lambda a: (a.collected_at, a.id))
    visible = employee.shares_status or employee.user_id == viewer_id
    team = city.teams.get(user.team_id or 0)
    return PersonOut(
        id=user.id,
        name=user.name,
        position=user.position.name,
        team_id=team.id if team else None,
        is_lead=team is not None and team.lead_id == user.id,
        status=employee.status if visible else None,
        level=employee.experience // rules.LEVEL_EXPERIENCE,
        award_count=len(received),
        last_award=catalog.AWARDS[received[-1].key].name if received else None,
        occasion=occasion(city, employee) if visible else None,
        appearance=AppearanceOut.model_validate(employee.appearance),
        look=LookOut(
            outfit=employee.outfit,
            accessories=employee.accessories,
            color=employee.color,
            pants=employee.pants,
        ),
    )


def occasion(city: City, employee: CityEmployee) -> Literal["birthday", "anniversary"] | None:
    """Why colleagues can congratulate the person today."""
    days = rules.new_days(city.today)
    if rules.is_anniversary(employee.birthday, days):
        return "birthday"
    if employee.started_on not in days and rules.is_anniversary(employee.started_on, days):
        return "anniversary"
    return None


def teams_out(city: City) -> list[TeamOut]:
    scores = {team_id: city.score(team_id) for team_id in city.city_teams}
    place = rules.places({team_id: score.total for team_id, score in scores.items()})
    result = []
    for team_id, row in city.city_teams.items():
        team, score, members = city.teams[team_id], scores[team_id], city.members(team_id)
        items = city.items[team_id]
        result.append(
            TeamOut(
                id=team_id,
                key=team.key,
                name=team.name,
                description=team.description,
                status=city.status(team_id),
                late=city.late(team_id),
                overdue=city.overdue_tasks(team_id),
                in_office=sum(e.status in IN_OFFICE for e in members),
                members=len(members),
                level=row.level,
                level_name=catalog.LEVEL_NAMES[row.level],
                level_progress=1 if row.level == catalog.MAX_LEVEL else len(items) % 3 / 3,
                score=score.total,
                score_parts=ScoreOut(
                    on_time=score.on_time,
                    tasks=score.tasks,
                    goal=score.goal,
                    learning=score.learning,
                ),
                place=place[team_id],
                growth=score.total - row.last_score,
                links=city.team_links.get(team_id, 0),
                ready_links=city.ready_links(team_id),
                items=items,
                awards=[
                    a.key
                    for a in city.awards
                    if a.team_id == team_id and a.collected_at is not None
                ],
            )
        )
    return result


# --- Answers ---


def get_city(db: Session, user_id: int) -> CityOut:
    city = load_city(db)
    viewer = city.employees.get(user_id)
    return CityOut(
        now=city.now,
        celebration=city.state.celebration,
        demo=settings.city_demo,
        viewer_id=viewer.user_id if viewer else None,
        viewer_team_id=viewer.user.team_id if viewer else None,
        residents=len(city.employees),
        residents_goal=catalog.AWARDS["fifty_people"].goal,
        company_awards=[
            a.key
            for a in city.awards
            if a.team_id is None and a.user_id is None and a.collected_at is not None
        ],
        employee_of_month=_employee_of_month(city),
        goal=goal_out(city.goal, city.goal_links, city.people_in_teams) if city.goal else None,
        teams=teams_out(city),
        people=[person_out(city, e, user_id) for e in city.employees.values()],
    )


MONTHS = (
    "январь", "февраль", "март", "апрель", "май", "июнь",
    "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь",
)  # fmt: skip


def _employee_of_month(city: City) -> EmployeeOfMonthOut | None:
    state = city.state
    if not (state.month_person_id and state.month_key):
        return None
    return EmployeeOfMonthOut(
        person_id=state.month_person_id,
        month=MONTHS[int(state.month_key[-2:]) - 1],
        reason=state.month_reason or "",
    )


def voters(city: City, team_id: int) -> list[CityEmployee]:
    """Who the team waits for. People without fixed hours count once they come today or vote."""
    return [
        e
        for e in city.members(team_id)
        if e.status not in ON_LEAVE
        and (
            e.shift_start
            or e.user_id in city.votes
            or ((row := city.attendance[e.user_id].get(city.today)) and row.check_in)
        )
    ]


def winning_item(city: City, team_id: int) -> str | None:
    """The team's choice, once everyone available has voted. In a tie, the cheaper item wins."""
    if any(e.user_id not in city.votes for e in voters(city, team_id)):
        return None
    votes = Counter(city.votes[e.user_id] for e in city.members(team_id) if e.user_id in city.votes)
    if not votes:
        return None
    return min(votes, key=lambda item: (-votes[item], catalog.SHOP[item].price))


def help_key(user_id: int, today: date) -> str:
    return f"help:{user_id}:{today}"


def get_team(db: Session, team_id: int, user_id: int) -> TeamDetailsOut | None:
    city = load_city(db)
    team = next((t for t in teams_out(city) if t.id == team_id), None)
    if team is None:
        return None
    viewer = city.employees.get(user_id)
    own = viewer is not None and viewer.user.team_id == team_id
    winner = winning_item(city, team_id)
    votes = Counter(city.votes.get(e.user_id) for e in city.members(team_id))
    helped = viewer is not None and (
        db.scalar(
            select(LinkEntry.id).where(LinkEntry.key == help_key(user_id, city.today) + ":helper")
        )
        is not None
    )
    in_a_team = viewer is not None and viewer.user.team_id is not None
    can_help = in_a_team and not own and team.status == TeamStatus.red and team.overdue > 0
    return TeamDetailsOut(
        team=team,
        goals=city.goals(team_id),
        shop=ShopOut(
            items=[
                ShopItemOut(
                    key=item.key,
                    name=item.name,
                    price=item.price,
                    votes=votes[item.key],
                    owned=item.key in team.items,
                )
                for item in catalog.SHOP.values()
            ],
            voted=sum(e.user_id in city.votes for e in voters(city, team_id)),
            voters=len(voters(city, team_id)),
            my_vote=city.votes.get(user_id) if own else None,
            winner=winner,
            can_vote=own and viewer is not None and viewer.status not in ON_LEAVE,
            can_buy=own and winner is not None and team.links >= catalog.SHOP[winner].price,
        ),
        help="helped" if helped and not own else "available" if can_help else "unavailable",
    )


def get_me(db: Session, user_id: int) -> MeOut | None:
    city = load_city(db)
    employee = city.employees.get(user_id)
    if employee is None:
        return None
    team_id = employee.user.team_id or 0
    today = city.attendance[user_id].get(city.today)
    sent = _sent_today(db, city, user_id)
    return MeOut(
        person=person_out(city, employee, user_id),
        email=employee.user.email,
        shares_status=employee.shares_status,
        level_experience=employee.experience % rules.LEVEL_EXPERIENCE,
        contribution=_contribution(db, city, user_id),
        thanks_left=THANKS_A_DAY - len(sent["thanks"]),
        thanked_today=sent["thanks"],
        wished_today=sent["wish"],
        thanks=_received(db, user_id),
        team_ready_links=city.ready_links(team_id) if team_id in city.teams else 0,
        attendance=AttendanceOut(
            expected_at=today.expected_at if today else None,
            check_in=today.check_in if today else None,
            check_out=today.check_out if today else None,
            late=bool(
                today
                and today.expected_at
                and rules.is_late(Arrival(today.expected_at, today.check_in), city.now)
            ),
        ),
        tasks=_tasks(db, city, user_id),
        skills=_skills(db, city, employee),
        clothes=clothes_out(city, employee.user_id),
        awards=_awards(city, user_id),
        unread=db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.user_id == user_id, Notification.read_at.is_(None))
        )
        or 0,
    )


def _contribution(db: Session, city: City, user_id: int) -> int:
    if city.goal is None:
        return 0
    own = select(func.sum(LinkEntry.amount)).where(
        LinkEntry.user_id == user_id, LinkEntry.goal_id == city.goal.id
    )
    return db.scalar(own) or 0


def goal_out(goal: CompanyGoal, links: int, people: int) -> CompanyGoalOut:
    reward = catalog.REWARDS[goal.reward]
    return CompanyGoalOut(
        id=goal.id,
        key=reward.key,
        name=reward.name,
        text=reward.text,
        target=goal.target,
        links=min(links, goal.target),
        workdays_left=0
        if goal.reached_at
        else rules.goal_workdays_left(goal.target - links, people),
        started_on=goal.started_on,
        state="given" if goal.given_at else "reached" if goal.reached_at else "active",
        given_at=goal.given_at,
    )


def _sent_today(db: Session, city: City, user_id: int) -> dict[str, list[int]]:
    sent: dict[str, list[int]] = {"thanks": [], "wish": []}
    for row in db.scalars(
        select(Thanks)
        .where(Thanks.from_id == user_id, Thanks.day == city.today)
        .order_by(Thanks.id)
    ):
        sent[row.kind].append(row.to_id)
    return sent


def _received(db: Session, user_id: int) -> list[ThanksOut]:
    rows = db.scalars(
        select(Thanks).where(Thanks.to_id == user_id).order_by(Thanks.id.desc()).limit(5)
    )
    return [ThanksOut.model_validate(row, from_attributes=True) for row in rows]


def _tasks(db: Session, city: City, user_id: int) -> list[TaskOut]:
    rows = db.scalars(
        select(CityTask).where(CityTask.user_id == user_id).order_by(CityTask.due, CityTask.id)
    )
    return [
        TaskOut(
            id=task.id,
            title=task.title,
            kind=task.kind,
            detail=task.detail,
            action=task.action,
            due=task.due,
            overdue_days=max(0, (city.today - task.due).days) if not task.completed_at else 0,
            completed=task.completed_at is not None,
        )
        for task in rows
    ]


def _skills(db: Session, city: City, employee: CityEmployee) -> list[SkillOut]:
    experience = {
        s.key: s.experience
        for s in db.scalars(select(Skill).where(Skill.user_id == employee.user_id))
    }
    steps = {
        s.key: s.status
        for s in db.scalars(select(GrowthStep).where(GrowthStep.user_id == employee.user_id))
    }
    lead = city.confirmer(employee)
    confirmed_by = "Отметьте сами, когда сделаете"
    if lead:
        confirmed_by = f"Подтвердит {lead.user.name.split()[0]}"
    return [
        SkillOut(
            key=skill.key,
            name=skill.name,
            description=skill.description,
            level=experience.get(skill.key, 0) // rules.LEVEL_EXPERIENCE,
            experience=experience.get(skill.key, 0) % rules.LEVEL_EXPERIENCE,
            steps=[
                StepOut(
                    key=step.key,
                    title=step.title,
                    kind=step.kind,
                    note=step.note
                    if step.kind != "confirmed"
                    # The lead who was asked confirms it, even after a move to another team.
                    else "Ждёт подтверждения"
                    if steps.get(step.key) == StepStatus.waiting
                    else confirmed_by,
                    experience=step.experience,
                    state=steps[step.key].value if step.key in steps else "open",
                )
                for step in skill.steps
            ],
        )
        for skill in catalog.skills_for(employee.user.position.name)
    ]


def clothes_out(city: City, user_id: int) -> list[ClothingOut]:
    """Basic clothes belong to everyone. The others open with an award of the person,
    of their team or of the company."""
    employee = city.employees.get(user_id)
    owners = {(None, None), (None, user_id), (employee and employee.user.team_id, None)}
    awards = {a.key for a in city.awards if a.collected_at and (a.team_id, a.user_id) in owners}
    return [
        ClothingOut(
            key=item.key,
            slot=item.slot,
            name=item.name,
            owned=item.award is None or item.award in awards,
            award=catalog.AWARDS[item.award].name if item.award else None,
        )
        for item in catalog.CLOTHES.values()
    ]


def _awards(city: City, user_id: int) -> list[AwardOut]:
    order = list(catalog.AWARDS)
    rows = [a for a in city.awards if a.user_id in (None, user_id)]
    result = []
    for award in sorted(rows, key=lambda a: (order.index(a.key), a.id)):
        info = catalog.AWARDS[award.key]
        result.append(
            AwardOut(
                id=award.id,
                key=award.key,
                level=info.level,
                name=info.name,
                effect=info.effect,
                reason=info.reason,
                progress=award.progress,
                goal=info.goal,
                team_id=award.team_id,
                state="received"
                if award.collected_at
                else "ready"
                if award.progress >= info.goal
                else "in_progress",
            )
        )
    return result
