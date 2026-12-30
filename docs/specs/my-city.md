# MyCity: product spec

A hackathon demo for the website. All people, teams and numbers are invented.

It follows the "MyCity для MyLink" prototype as it looked on 30 December 2026. The prototype keeps no data; this slice does. Items marked **(default)** were chosen while writing this spec and can be changed without affecting the rest.

## 1. Problem and goal

Employees open MyLink to check in and sign documents, then leave. They don't see how their team is doing, who is around, or what their work adds up to.

**Goal:** ordinary work actions visibly change a shared city, so people come back to see it and help each other.

The main loop: check in or close a task → the team's status and score improve → the team collects links → the team chooses something for its office.

## 2. Product principles

1. **Work first.** Links come from work, helping and one-minute quests, never from time spent in the app.
2. **Teams compete, people don't.** Only teams are ranked. There is no list of best or worst employees.
3. **Nobody is named for a problem.** A building says "2 опоздания", never who was late.
4. **Experience can't be bought.** Links buy looks. Only actions raise a skill or level.
5. **The person decides.** Anyone can hide their status without losing links or levels.

## 3. Demo scenario

This is the definition of done for the whole slice. Sign in as Алия after a reset and do each step by hand.

| # | Step | Expected result |
|---|---|---|
| 1 | Open the home page | City preview, 25 links, quests 0 of 3, 4 open tasks, one of them overdue |
| 2 | Check in | "Вовремя"; the goal "Неделя без опозданий" is complete; "+50 линков команде" |
| 3 | Approve the overdue mockups | 3 open tasks; MyTeam turns green; "+110 линков команде" |
| 4 | Enter the city | 8 team buildings with statuses; MyTeam is marked as "Ваша команда" |
| 5 | Do the quest "Кофе с коллегой" | Her character walks to the café; 30 links; quests 1 of 3 |
| 6 | Collect the team's links | The team's balance goes from 70 to 180 |
| 7 | Vote for the aquarium and buy it | Balance 60; the aquarium appears in the office |
| 8 | Open MyHunt | Red, "5 просроченных задач", with a button to take one task |
| 9 | Open the ranking | MyTeam has moved from 4th place (78 points) to 2nd (90) |
| 10 | Finish a growth step, then buy the hoodie | Исследования +15; level progress goes from 74 to 82; 10 links left; the character wears the hoodie |
| 11 | Start the celebration | Everyone gathers in the square with confetti; the award "Командный дух" reaches 8 of 8 |

After a page reload, every result is still there. After a reset, the scenario can be repeated.

## 4. Org structure

One company, My Startups, has 8 teams of 5 people. Each person has one team, and each team has one lead.

| Team | What it does | Status at the start | Score | Growth |
|---|---|---|---|---|
| MyDocs | Documents and signing | Green, has links to collect | 98 | +3 |
| Бухгалтерия | Payroll and reporting | Green | 83 | −1 |
| Охрана | Security and passes | Green, has links to collect | 82 | +8 |
| MyTeam | Employee app; the demo user's team | Yellow, 1 overdue task | 78 | +12 |
| HR | Hiring, onboarding and culture | Yellow, 2 overdue tasks | 73 | +3 |
| Лиды | Strategy and management | Green | 71 | −1 |
| MyTime | Working time | Red, 2 late today and 1 overdue task | 60 | −3 |
| MyHunt | Recruiting | Red, 5 overdue tasks | 43 | +12 |

- MyTeam: Асель Муратова (lead, product manager), Алия Сериккызы (product designer), Илья Воронов (frontend), Камила Ермек (QA), Санжар Абенов (backend). The seed invents the people the prototype doesn't show.
- Link balances at the start: MyTeam 70, MyTime 85, MyHunt 40. The seed chooses the others.
- **Accounts:** only Алия (employee) and Асель (employee, team lead) can sign in. The other 38 have no known password.
- The three existing sample accounts stay without a team. A user without a team can look at the city, but has no quests, votes or team links.
- "Lead" is a property of the team, not a new role. Roles stay employee, expert and admin.
- New positions are added where needed, such as product designer, product manager, QA, backend developer, accountant, security guard and HR specialist.

## 5. Features

### 5.1 Home page

The page follows the prototype's home screen.

- **Wide screens:** a menu at the left (Главная, MyCity, Рост, Видео, Студия for those who may open it, then the prototype's other items), a bar on top (language, support, company, the user's picture) and two columns: profile, city preview, services and the grading card at the left; attendance, news and "Мои задачи" at the right.
- **Phones:** a header with the logo and the user's picture, and four tabs at the bottom. Главная shows the workday card, the city preview, news, "Мои задачи" and the grading card; Приход shows attendance; Сервисы shows the service widgets; Профиль shows the profile and the sign-out button. On wide screens sign-out is behind the company button.
- **No check-in button.** The cards say "Приход отметит терминал Face ID". The round button "События и навигация" stands in for the terminal: it checks the user in and out through the same API as before. Checking in still shows "Вовремя" or "Опоздание" to that person only.
- **City preview:** the whole card opens the city. It shows the team's links, "Ждём вас сегодня" or "На месте с 9:42", and how many links the team can collect.
- **Attendance:** today's arrival and leaving are real. The share of days on time, the usual arrival time, the days of vacation and the past days of the calendar are invented by the web app, the same way every time, because the API keeps no history.
- **Invented content**, copied from the prototype and kept in the web app: the three news items, the service widgets "Анкеты", "База кандидатов", "Вакансии" and "Отпускные дни", the phone number, the status "Активный", the language switch and the menu items without a page. Selecting one of these says that the demo doesn't have it.
- Real data: name, position, team, email (hidden until the eye button is pressed), shift hours, the colleagues' pictures, and the numbers of teams and people.
- Each task has one button, such as "Согласовать" or "Подписать", which completes it.
- The list of colleagues with their statuses is gone from this page; the city shows it.

**Done when:** steps 1-3 work, and a second check-in on the same day changes nothing.

### 5.2 City

- An isometric 3D city with 8 team buildings and shared places: square, café, park, homes, lake, parking and the building site of a new district.
- Drag to move, scroll or pinch to zoom, and use buttons for zoom, whole city, night mode and help.
- Each building has a label with its team's name, status colour and reason. The user's own team has a blue label and outline.
- Selecting a building moves the camera to it, opens its office and shows its panel. The address keeps the selected team, so a link opens it.
- People stand or walk where their status puts them (section 6.2).
- Search finds a team or a visible person. Selecting a person shows their team, status, level and awards.
- Help explains the colours.

**Done when:** steps 4 and 8 work, and every team and visible person can also be opened with the keyboard.

### 5.3 Team panel

- **Сейчас:** late arrivals today, overdue tasks, people in the office, office level and members.
- **Цели:** three weekly goals with progress. When one is complete, any member can collect its links for the team.
- **Магазин:** members vote for one item. When everyone available has voted, any member can buy the winner if the team has enough links.
- **Help:** a red team's panel, when it isn't your own team, has "Взять одну задачу, +5 линков". It closes one overdue task and gives 5 links to both teams. The person gets none. Each person can help once a day.

**Done when:** steps 6-8 work, and two members pressing "Забрать" or "Купить" at once get one result.

### 5.4 Daily quests

Three quests a day, each under a minute and tied to a place:

| Quest | Place | Action |
|---|---|---|
| Кофе с коллегой | Café | Choose when to meet a colleague from another team, who gets a notification |
| Вопрос дня | Square | Answer a question about work, then read the explanation |
| Role quest | Team building | A small decision for the user's position |

- Each gives 5 links, whichever answer is chosen **(default)**. All three give 10 more to the person and 20 to the team.
- The character walks to the place when a quest opens.
- A strip shows the workweek. All quests on all five days give 20 more links **(default)**.

**Done when:** step 5 works, and answering the same quest twice pays once.

### 5.5 Ranking

- "Баллы недели" orders teams by score; "Кто вырос" orders them by change from last week.
- While the ranking is open, building labels show place and score. A board in the square shows the top three.
- The panel explains the user's team score by its four parts and says how many points separate it from the next place.
- On Friday, first place and the best growth get 50 links each. Teams that tie all get them **(default)**.

**Done when:** step 9 works without a reload.

### 5.6 Achievements

There are 12 awards, and 4 are already received at the start.

| Level | Award | Start | Effect in the city or wardrobe |
|---|---|---|---|
| Company | Рекордный год | Ready to collect | Golden arch and fireworks |
| Company | 7 лет вместе | Received | "Звенья" monument |
| Company | Нас 50 | 40 of 50 | New district with a Ferris wheel |
| Company | Командный дух | 7 of 8 | Garlands and a stage |
| Team | Проект завершён | Ready to collect | Level 4 building |
| Team | Премия за идею | Ready to collect | Level 2 building and a wind turbine |
| Team | Чемпионы обучения | Received | Greenhouse by the building |
| Team | Лучшее сотрудничество | 3 of 4 | "Вместе" art object |
| Personal | Первый день | Received | Badge |
| Personal | Год вместе | Received | Medal and vest |
| Personal | Мастер обучения | 4 of 5 | Graduation cap |
| Personal | Герой проекта | 2 of 3 | Hero costume |

- "Забрать" shows the award and why it was earned, then offers to show it in the city.
- A received award has a button that shows its result.
- Any employee who lives in the city can collect a ready company or team award, because everyone sees the result. Personal awards belong to one person **(default)**.
- "Проект завершён" and "Лучшее сотрудничество" belong to MyTeam, "Премия за идею" to Охрана, and "Чемпионы обучения" to HR.
- These actions add progress **(default)**: a celebration to Командный дух, helping a team to Лучшее сотрудничество, and a learning step to Мастер обучения. The rest change only through the seed.

**Done when:** collecting "Рекордный год" puts the arch in the city for every user.

### 5.7 My growth

> The «Рост» tab (skills and steps) is no longer shown in the web app: grades took its place, see [grading](grading.md). The API below still serves skills and steps.

- **Рост:** four skills for the user's position, each with a level and progress. Selecting one shows three steps to its next level and what that level unlocks.
- Finished steps open again at the skill's next level and on the next workday **(default)**.
- Steps are of three kinds: a lesson, a task the lead confirms, and a personal task. A step that needs confirmation becomes a task for the lead, and experience arrives when the lead completes it.
- **Гардероб:** clothes, accessories and colours. Some cost links, some are unlocked by awards or skills.
- "Показывать мой статус коллегам" turns the user's visible status on or off.
- Colleagues see a person's level. Only the person sees their skills, steps and links.

**Done when:** step 10 works, and the new look appears in the city and on the home page.

### 5.8 Notifications

A list with an unread count: coffee invitations, links to collect, purchases, awards and celebrations. Opening the list marks everything as read.

### 5.9 Demo controls

A panel for the presenter, available only when `MYLINK_CITY_DEMO` is on (the default for local development):

- Start and end a celebration
- Start the next workday
- Add a late arrival or an overdue task to a team
- Start over: return all city data to the beginning

The prototype's panel also performs the steps for the presenter. Here they are done by hand, because that shows the features are real.

**Done when:** "Start over" makes section 3 pass again, and with the setting off the API answers 404.

## 6. Rules

### 6.1 Team status

| Status | Rule |
|---|---|
| Red | 2 or more late today, or 3 or more overdue tasks |
| Yellow | 1 late today, or 1-2 overdue tasks |
| Green | None |

- A person is late when they check in after their own shift starts, or haven't checked in by then.
- Holiday, sick leave, remote work and an agreed later start never count as late.
- The label gives the reason that sets the colour. If both do, it shows late arrivals.

### 6.2 Employee status and place

| Status | Place |
|---|---|
| Работает | Desk in the team's building |
| На встрече | Meeting table in the team's building |
| Перерыв | Café. The prototype says "Обед", which is wrong for most of the day |
| Вне офиса | Park |
| Удалённо | Homes |
| В отпуске | Lake |
| Больничный | Not shown in the city; colleagues see only "Не на работе" |

- The seed sets everyone's status. Checking in makes the user "Работает".
- During a celebration, everyone who is working goes to the square.
- A person who hides their status has no character in others' view and is listed as "Статус скрыт". They still count in team totals.

### 6.3 Weekly goals

| Goal | Complete when | Links |
|---|---|---|
| Неделя без опозданий | 5 workdays in a row without a late arrival. Today counts once everyone expected has checked in | 50 |
| Все задачи в срок | The team has no overdue tasks | 60 |
| Project goal, such as "Собрать новую главную" | All its parts are done (MyTeam starts at 7 of 9) | 100 |

Each goal pays once per calendar week.

### 6.4 Team score

Up to 100 points a week. These formulas reproduce the prototype's numbers for MyTeam.

| Part | Points | MyTeam: start → after step 3 |
|---|---|---|
| Приходим вовремя | 6 for each of the last 5 workdays without a late arrival | 24 → 30 |
| Задачи в срок | 30, minus 6 for each overdue task, never below 0 | 24 → 30 |
| Цель команды | 25 × the share of the project goal done, rounded down | 19 → 19 |
| Обучение и рост | 1 for each growth step members finish this week, up to 15 | 11 → 11 |
| **Total** | | **78 → 90** |

Growth is this week's score minus last week's final score.

### 6.5 Links

- A balance is the sum of its ledger entries and is never edited directly. It cannot go below zero.
- Every reward has a unique key, such as goal + week or quest + person + day, so it cannot be paid twice.
- Collecting, buying and spending lock the balance they change.
- Links have no money value and cannot be sent to another person.

### 6.6 Shop

| Item | Links | Item | Links |
|---|---|---|---|
| Кофемашина | 40 | Аквариум | 120 |
| Велопарковка | 60 | Теннисный стол | 140 |
| Гирлянды (MyTeam has them) | 80 | Неоновая вывеска | 160 |
| Игровой автомат | 100 | Сад у здания | 180 |

- At the start, the other four MyTeam members have voted: aquarium 2, tennis table 1, garden 1.
- One vote per person, which can be changed until the purchase. A purchase clears the votes.
- Members on holiday or sick leave are not waited for. In a tie, the cheaper item wins **(default)**.
- Every third purchase raises the building one level, up to 4 **(default)**.

### 6.7 Growth

- A skill level takes 100 experience.
- The personal level also takes 100 and grows by half of the experience earned, rounded up. A 15-point step moves it from 74 to 82.
- Алия starts at level 7 with Исследования 2 (60 of 100), Интерфейсы 4 (35), Коммуникация 3 (50) and Наставничество 1 (80).
- Clothes: T-shirt and vest are owned; hoodie 20, dress 25, suit 35; the hero costume needs its award.
- Claude writes the steps for each position and skill ahead of time. They are reviewed and saved with the seed, so the demo never waits for Claude **(default)**.

### 6.8 Time

The city has its own demo clock. A reset sets it to Wednesday, 30 December 2026, 08:50 in Almaty, and it then runs in real time. It stops at 18:00, so a day never ends on its own. "Next workday" moves it to 08:50 on the next weekday; public holidays are ignored **(default)**.

Алия's shift starts at 10:00, so there is over an hour after a reset to check in on time. MyTime's shifts start at 08:00, which is why two people are already late.

## 7. How it is built

### 7.1 Where things live

| Part | Place |
|---|---|
| Teams, and each user's team | `apps/api/app/core`, because other slices will need them |
| Everything else in the API | A new slice, `apps/api/app/city`, under `/api/city` |
| Screens | `apps/web/src/features/city` |
| Pages | `/home`, `/city`, `/city/achievements`, `/city/growth`; the ranking and a selected team are part of the address of `/city` |
| Navigation | "Главная" and "MyCity" are added to the shared menu. The video feed stays at `/` **(default)** |

The salary slice has its own shifts for one employee and its own clock. Checking in here does not change salary, because slices cannot use each other. A shared timesheet in `core` could replace both later.

### 7.2 Data

| Entity | Key contents |
|---|---|
| Team (core) | Name, what it does, lead; users get an optional team |
| Employee state | Appearance, status, whether it is shared, shift start, experience, current look |
| Attendance | Person, day, check-in, check-out, agreed later start |
| Task | Person, team, title, kind, due date, completed by and when |
| Team state | Building, level, project goal and its progress, last week's score |
| Link entry | Team or person, amount, reason, unique key |
| Vote, team item | Team, person, shop item |
| Quest answer | Person, day, quest, answer |
| Award | Company, team or person, progress, when collected |
| Skill, growth step | Person, skill, experience, step status |
| Owned clothing | Person, item |
| Notification | Person, text, link, when read |
| City state | Demo clock, celebration on or off |

Shop items, awards, quests, skills and steps are fixed lists in code or JSON, not tables.

### 7.3 API

| Request under `/api/city` | Purpose |
|---|---|
| `GET /` | The whole city: teams, scores, visible people, awards, celebration |
| `GET /me` | Everything private: tasks, attendance, links, quests, skills, clothes |
| `GET /teams/{id}` | Team panel |
| `POST /check-in`, `POST /check-out` | Attendance |
| `POST /tasks/{id}/complete` | Finish an own task |
| `POST /goals/{id}/collect` | Collect links for the user's team |
| `PUT /vote`, `POST /shop/{item}/buy` | Shop |
| `POST /teams/{id}/help` | Take a task from a red team |
| `POST /quests/{id}/answer` | Daily quest |
| `POST /steps/{id}/complete` | Growth step |
| `POST /awards/{id}/collect` | Award |
| `POST /clothes/{id}/buy`, `PUT /me/look`, `PUT /me/sharing` | Character and privacy |
| `GET /notifications`, `POST /notifications/read` | Notifications |
| `POST /demo/{action}` | Demo controls |

- The API decides statuses, scores, prices and rewards. The website only displays them.
- `GET /` never says who was late, whose task is overdue, or the status of someone who hides it.
- The website refreshes the city every 10 seconds and after each action. There are no WebSockets.

### 7.4 City graphics

- three.js through React Three Fiber, with an orthographic camera. Both are free and MIT-licensed. Shapes are built in code, so no 3D files are needed.
- The scene is one component. It receives plain data (teams, people with places, items, awards, night, celebration, selection) and reports what was selected. It never calls the API, so it can be developed with sample data and replaced separately.
- Labels are HTML buttons above the picture, so text stays sharp and works with a keyboard and screen reader.
- People walk along a fixed graph of roads. With reduced motion switched on in the system, they appear at their place at once.
- If 3D is unavailable, a list of teams opens the same panels.
- On a phone, panels open from the bottom.

### 7.5 Check before building on them

| Check | If it fails |
|---|---|
| React Three Fiber works with this project's React 19.3 and Next.js 16.5 | Use three.js directly inside the scene component |
| The full city with 40 people moves smoothly on a normal work laptop | Draw repeated objects together, remove shadows, then reduce traffic |
| The prototype's author can share its source | Rebuild the city from its look, starting with simple buildings |

### 7.6 Tests

Unit tests cover status, score, goals, voting, growth, rewards paid once, and hidden people and late arrivals staying private. One API test runs the scenario's actions and checks its numbers. The scene and screens are checked in the browser.

## 8. Build order

Each step ends with `mise run check` passing. Before step 1, commit the unfinished studio work: agents in separate worktrees see only committed files, and the city's migration must follow the studio's latest one.

| Step | Work | Files it owns |
|---|---|---|
| 1. Foundation, one agent | Teams, tables, migration, seed, demo clock, API schemas and routes returning seed data, generated types, page shells, scene component's props | Everything shared |
| 2a. Rules | Section 6 and all API actions | `apps/api/app/city`, its tests |
| 2b. City scene | Buildings, places, people, camera, night, celebration | `features/city/scene` |
| 2c. City panels | Team, ranking, quests, search, person, help, notifications | `features/city/panels` |
| 2d. Pages | Home, achievements, growth, wardrobe | `features/city/home`, `features/city/achievements`, `features/city/growth` |
| 3. Joining, one agent | Demo controls, effects of items and awards, section 3 from start to finish in the browser | Everything |

Steps 2a-2d run at the same time. If one of them needs a change to the schemas or the scene's props, that change goes through one agent, not each separately.

If time runs out, cut in this order: search, night mode, the workweek strip, traffic, then collecting awards other than "Рекордный год".

## 9. Not included

- The mobile app, which belongs to the mobile developer
- Real attendance, HR, task or learning systems
- The prototype's other home cards and menu items: vacancies, candidates, forms, news, holiday balance
- Kazakh interface
- Creating or editing teams, goals, quests and shop items in the app
- Exchanging links for money, days off or real goods
- Individual rankings, and reports on people for managers
