# Grading progress: product spec

A hackathon demo: grades, tasks and links are invented and do not change anyone's real pay or contract.

Items marked **(default)** were chosen while writing this spec and not discussed with the product owner. They can be changed without affecting the rest.

## 1. Problem and goal

Employees do not know what they must do to reach the next grade, and their growth is invisible to them and to the company.

**Goal:** an employee sees their grade, the tasks that lead to the next one and the links they earned for them. The links are the same ones [MyCity](my-city.md) uses: a person's links count towards the company's goal there, or wait for the next goal when none is open.

Grading is the career track. In the web app it takes the place of MyCity's skills and growth steps, which are no longer shown; MyCity's API, level, score and awards are unchanged.

## 2. Users

| Who | Can do |
|---|---|
| Team member | See their grade, progress, tasks and links earned; submit tasks |
| Team lead | Everything a member can, plus edit the plans, review the tasks and confirm the grades of people in the teams they lead |
| Admin | Everything a lead can, for every team. Edits the ladders and sets a grade directly. Plays HR |

- A lead is the lead of a team, as in MyCity. There is no lead role.
- Grading is for people in a team. A user without a team sees a note that it is not available to them.
- Nobody reviews their own task or confirms their own grade. For a lead, only an admin does it.

## 3. Features

### 3.1 Ladders (admin)

- Each position has a ladder: grades in order, and for each grade except the lowest, the tasks required to reach it.
- An admin chooses a position and edits its ladder: adds a grade at the end, renames a grade, and adds, edits and deletes a grade's tasks.
- The last grade can be deleted while nobody is on it or heading to it. Grades cannot be reordered **(default)**.
- Editing a ladder changes nobody's current plan. It is used the next time someone starts on, or moves to, that grade.
- «Предложить задачи» asks Claude to draft the tasks for one grade. The admin edits, adds or discards each draft; nothing is saved before that.
- The seed loads starting ladders, which an admin can then change.

**Done when:** an admin adds a task to a grade, a worker already heading to that grade does not get it, and the next worker to reach that step does.

### 3.2 Personal plan

- A worker starts at the lowest grade of their position, with a copy of the next grade's tasks as their own plan.
- Each task in a plan is either required for the next grade or extra. Both pay links; only required tasks move the grade bar.
- The team lead and an admin add tasks to the plan, choosing required or extra, edit a task while it is open, and delete a task until it is approved.
- An admin can set a worker's grade directly, such as for a new hire who is already Middle. It pays nothing. Required tasks not yet approved are replaced by the tasks of the grade after the new one **(default)**; extra tasks stay.
- A position without a ladder has no grading until an admin creates one.

**Done when:** two workers in the same position can have different tasks for the same grade.

### 3.3 Home card and progress page

- The home page has a card with the grade, the next grade and the bar. It opens the progress page, `/growth`.
- The page shows the grade, the next grade and the bar: approved required tasks out of all required tasks.
- It follows the look MyCity's «Рост» tab had: the grade on top, then two cards, one for required and one for extra tasks, each with a count and a bar. Choosing a card lists its tasks with title, description, type, links and status.
- A round button on an open task opens the optional comment and submits it. A submitted task shows «Ждёт подтверждения»; an approved one shows a tick.
- It shows the links earned from grading so far. The balance itself is MyCity's.
- At the top grade the bar is replaced by «Максимальный грейд». Extra tasks still appear and still pay.
- The page follows MyCity's light, rounded look.

**Done when:** after a lead approves a required task, the bar and the task status change, and the links appear in MyCity.

### 3.4 Doing a task

- A task is **open**, **submitted** or **approved**.
- The worker submits an open task with an optional comment.
- The reviewer approves it or sends it back with a comment. A sent-back task is open again, shows the comment and can be submitted any number of times.
- An approved task is final. It cannot be reopened, edited or deleted, and its links are never taken back.

**Done when:** a worker cannot get links without a review, and approving the same task twice pays once.

### 3.5 AI drafts for one worker

- On a worker's page the lead presses «Предложить задачи». Claude proposes a few tasks from the position, the grade and the tasks already in the plan.
- Drafts are shown to the lead only, and are lost on leaving the page **(default)**. The lead edits, adds or discards each one.
- If Claude fails, the lead sees an error in Russian and can still write a task by hand.

**Done when:** a discarded draft never appears in the worker's plan, and the page works with Claude switched off.

### 3.6 New grade

- A worker is «Готов к следующему грейду» when there is a next grade and every required task is approved, with at least one of them **(default)**.
- The lead confirms. The grade changes, the links are paid, and the following grade's tasks are copied into the plan.
- Confirming is refused while the worker is not ready.

**Done when:** a grade never changes without a confirmation, and confirming twice moves one grade and pays once.

### 3.7 Team pages (lead and admin)

- `/growth/team` lists the people the user may review, with grade, progress, and marks for tasks waiting and for those ready for the next grade. A lead sees the teams they lead; an admin sees everyone in a team.
- A person's page shows their plan with the review buttons, the task form, the AI drafts and the confirm button. An admin also sees the control that sets the grade.
- Both are reached from the progress page. Nothing is added to the top bar **(default)**.

## 4. Link rules

| Event | Links |
|---|---|
| Small task approved | 5 to the person |
| Medium task approved | 10 to the person |
| Large task approved | 20 to the person |
| New grade confirmed | 50 to the person and 50 to their team |

- Amounts are fixed in code. Whoever creates a task chooses only its size.
- Every payment is one entry in the shared links ledger with a unique key, so it cannot be paid twice.
- Grading only adds links. Spending them stays in MyCity.

## 5. Demo data

- Starting ladders for the five first positions and for «Продуктовый дизайнер», Алия's position **(default: Стажёр → Junior → Middle → Senior, 4 tasks per grade; «Новый сотрудник» has a short onboarding ladder)**.
- The demo runs as Алия (worker) and Асель (her team lead), the two MyCity accounts that can sign in, and the sample admin.

## 6. How it is built

- **API:** the slice `apps/api/app/grading`, under `/api/grading`. It enforces every rule in sections 2 to 4.
- **Shared ledger:** the links ledger moves from the city slice to `core`, because two slices now pay links. The table keeps its data; its owner columns point to users and teams instead of the city's own tables. The city reads and writes it through `core`. This changes the other developer's slice and is agreed with them first.
- **Teams and leads** are read from `core`, where they already live.
- **Removed from the first version:** the `lead` role, coins and their history, the coin totals endpoint, and the «Развитие» and «Команда» items in the top bar.
- **Tables:** grades and their tasks per position; each worker's current grade; each worker's tasks with status, comments and whether they are required.
- **Paying once:** approving a task and confirming a grade change the status and add the ledger entries in one transaction, guarded by the current status and by the entry's unique key.
- **Claude:** one call per press of a draft button, returning structured task drafts. It is the only online service.
- **Web:** the slice `apps/web/src/features/grading`: the home card, `/growth`, `/growth/team`, `/growth/team/[id]` and `/growth/ladders`. It uses shared components, never the city's own. Role and lead checks in the web app only steer navigation.
- **Tests:** unit tests for payment on approval, paying once, no self-review, team-lead permissions, ladder edits not touching current plans, setting a grade, and readiness. Pages are checked in the browser.

## 7. Not included

- Changes to MyCity's API, level, score or awards. Its skills and steps are only hidden from the web: `/city/growth` shows the character, the wardrobe and a link to `/growth`
- Mobile screens
- Per-task or admin-set link amounts
- Applying a ladder edit to current plans, and reordering grades
- Deadlines, attachments and links to courses
- A separate HR role
- Grading for people without a team, and moving a user to another position or team
- Taking links back, penalties and other bonuses
- Notifications
