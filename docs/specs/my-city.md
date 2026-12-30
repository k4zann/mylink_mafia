# MyCity: product spec

A hackathon demo for the website. All people, teams and numbers are invented.

It follows the "MyCity для MyLink" prototype as it looked on 30 December 2026. The prototype keeps no data; this slice does. Items marked **(default)** were chosen while writing this spec and can be changed without affecting the rest.

## 1. Problem and goal

Employees open MyLink to check in and sign documents, then leave. They don't see how their team is doing, who is around, or what their work adds up to.

**Goal:** ordinary work changes a shared city, people hear about each other and say thank you, and what they collect together turns into something real, such as a lunch the company pays for.

There are two loops:

- **Team:** check in or close a task → the team's status improves → the team collects links → the team chooses something for its office.
- **Company:** everyone's check-ins and tasks bring links → the one goal of the company is reached → the company gives the real thing to everybody.

## 2. Product principles

1. **Work first.** Links come from work and helping, never from time spent in the app or from other people's thanks.
2. **Scores are for teams, never for people.** There is no list of best or worst employees. One person a month is named, with a reason.
3. **Nobody is named for a problem.** A building says "2 опоздания", never who was late.
4. **Looks and experience can't be bought.** Basic clothes are free, special ones come from the system, and only actions raise a skill or level.
5. **The person decides.** Anyone can hide their status without losing links or levels.
6. **Links lead to real life.** Every goal says what it means outside the app.

## 3. Demo scenario

This is the definition of done for the whole slice. Sign in as Алия after a reset and do each step by hand.

| # | Step | Expected result |
|---|---|---|
| 1 | Open the home page | Profile, city preview, check-in, colleagues and 4 open tasks, one of them overdue. The preview shows the company's goal at 4 792 of 4 800 |
| 2 | Check in | "Вовремя"; +3 links to the company's goal; "+50 линков команде" |
| 3 | Approve the overdue mockups | +5 links: "Цель компании достигнута: обед для всей компании"; 3 open tasks; MyTeam turns green; "Всего можно забрать 110" |
| 4 | Enter the city | "Сегодня" is open: the reached goal comes first, then Камила's birthday. Congratulate her: "Вы поздравили" |
| 5 | Close the news, open the goal | The news stays closed and opens again from its button. The goal shows 4 800 of 4 800, "Ждём компанию" and "Ваш вклад 124" |
| 6 | Open Илья and thank him | 2 thanks left; he gets a notification |
| 7 | Collect the team's links, vote for the aquarium and buy it | The team goes from 70 to 180, then 60; the aquarium appears in the office |
| 8 | In another browser, register and make a look | The person stands in the square as "Ждёт команду" and can already look around and thank |
| 9 | As the admin, open "Админ" and add them to MyTeam | They walk to the team; they and the team get a notification; the news says so |
| 10 | As the admin, record that the lunch took place, start the next goal and name Алия the employee of the month | Everyone hears about the lunch and the new goal, which starts at 0. Алия gets a golden jacket, which she can put on |
| 11 | As Алия, finish a growth step and put on the hoodie | Исследования +15; level progress goes from 74 to 82; the hoodie costs nothing |
| 12 | Start the celebration | Everyone gathers in the square with confetti; the award "Командный дух" reaches 8 of 8 |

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
- **Accounts:** of the invented people, only Алия (employee) and Асель (employee, team lead) can sign in. The sample admin manages the city and has no character.
- An admin puts each new person into a team and can move people later. A team's lead cannot be moved.
- A user without a character, such as the three older sample accounts, can only look at the city. They can make a character at any time (section 5.10).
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
- The list of colleagues with their statuses is gone from this page; the city shows it. Real news and the company's goal are in the city too.
- A user without a character sees an invitation to make one, and the preview and the profile lead to `/city/character`. A person who waits for a team sees what they can do meanwhile.

**Done when:** steps 1-3 work, and a second check-in on the same day changes nothing.

### 5.2 City

- An isometric 3D city with 8 team buildings and shared places: square, café, park, homes, lake, parking and the building site of a new district.
- Drag to move, scroll or pinch to zoom, and use buttons for zoom, whole city, night mode and help.
- Each building has a label with its team's name, status colour and reason. The user's own team has a blue label and outline.
- Selecting a building moves the camera to it, opens its office and shows its panel. The address keeps the selected team, so a link opens it.
- People stand or walk where their status puts them (section 6.2).
- Search finds a team or a visible person. Selecting a person shows their team, status, level and awards.
- Help explains the colours.

- On someone's birthday a cake stands above their building. It opens their panel.

**Done when:** steps 4-6 work, and every team and visible person can also be opened with the keyboard.

### 5.3 Team panel

- **Сейчас:** late arrivals today, overdue tasks, people in the office, office level and members.
- **Цели:** three weekly goals with progress, each with a line about what it changes in real life. When one is complete, any member can collect its links for the team.
- **Магазин:** things that decorate the office in the city. Members vote for one item. When everyone available has voted, any member can buy the winner if the team has enough links.
- **Help:** a red team's panel, when it isn't your own team, has "Взять одну задачу, +5 линков". It closes one overdue task and gives 5 links to both teams. The person gets none. Each person can help once a day.

**Done when:** step 7 works, and two members pressing "Забрать" or "Купить" at once get one result.

### 5.4 Daily quests (removed)

Daily quests are gone. Work tasks stay. "Сегодня" and thanks take their place on the home page and in the city.

### 5.5 Ranking (off for now)

The website shows no ranking, and nobody gets links for a place. The API still counts each team's score, place and weekly growth (section 6.4), so the ranking can return without new data.

### 5.6 Achievements

There are 13 awards, and 4 are already received at the start.

| Level | Award | Start | Effect in the city or on the character |
|---|---|---|---|
| Company | Рекордный год | Ready to collect | Golden arch and fireworks |
| Company | 7 лет вместе | Received | "Звенья" monument |
| Company | Нас 50 | 40 of 50 | New district with a Ferris wheel |
| Company | Командный дух | 7 of 8 | Garlands, a stage and the "Ранец" accessory |
| Team | Проект завершён | Ready to collect | Level 4 building |
| Team | Премия за идею | Ready to collect | Level 2 building and a wind turbine |
| Team | Чемпионы обучения | Received | Greenhouse by the building |
| Team | Лучшее сотрудничество | 3 of 4 | "Вместе" art object and the "Супергерой" outfit for the team |
| Personal | Первый день | Received | Badge |
| Personal | Год вместе | Received | Medal |
| Personal | Мастер обучения | 4 of 5 | Shown on the profile |
| Personal | Герой проекта | 2 of 3 | Shown on the profile |
| Personal | Сотрудник месяца | Given by an admin | Golden jacket |

- The system gives "Год вместе" on the first anniversary and "Сотрудник месяца" when an admin names the person. Nobody has to collect these two.
- "Забрать" shows the award and why it was earned, then offers to show it in the city.
- A received award has a button that shows its result.
- Any employee who lives in the city can collect a ready company or team award, because everyone sees the result. Personal awards belong to one person **(default)**.
- "Проект завершён" and "Лучшее сотрудничество" belong to MyTeam, "Премия за идею" to Охрана, and "Чемпионы обучения" to HR.
- These actions add progress **(default)**: a celebration to Командный дух, helping a team to Лучшее сотрудничество, and a learning step to Мастер обучения. The rest change only through the seed.

**Done when:** collecting "Рекордный год" puts the arch in the city for every user.

### 5.7 My growth

> The «Рост» tab (skills and steps) is no longer shown in the web app: grades took its place, see [grading](grading.md). The API below still serves skills and steps.

- **Рост:** four skills for the user's position, each with a level and progress. Selecting one shows three steps to its next level.
- Finished steps open again at the skill's next level and on the next workday **(default)**.
- Steps are of three kinds: a lesson, a task the lead confirms, and a personal task. A step that needs confirmation becomes a task for the lead, and experience arrives when the lead completes it. If the team's lead cannot sign in, the person marks the step as done.
- The wardrobe is gone from this page. Clothes are chosen in the editor of the character (5.10), which "Изменить внешность" opens. Nothing costs links.
- "Показывать мой статус коллегам" turns the user's visible status on or off. The switch is in the editor of the character.
- Colleagues see a person's level. Only the person sees their skills, steps and links.

**Done when:** steps 10 and 11 work, and the new look appears in the city and on the home page.

### 5.8 Notifications

A list with an unread count: thanks, birthday wishes, goals given by the company, team changes, links to collect, purchases, awards and celebrations. Opening the list marks everything as read.

### 5.9 Demo controls

A panel for the presenter, available only when `MYLINK_CITY_DEMO` is on (the default for local development):

- Start and end a celebration
- Start the next workday
- Add a late arrival or an overdue task to a team
- Start over: return all city data to the beginning

The prototype's panel also performs the steps for the presenter. Here they are done by hand, because that shows the features are real.

**Done when:** "Start over" makes section 3 pass again (characters people made stay, so there may be more residents), and with the setting off the API answers 404.

### 5.10 Own character

- `/city/character` follows the "MyCity для MyLink" prototype. A person without a character gets the creator, everyone else the editor. A new account comes here right after sign-up.
- **Creator:** a page of its own with no city header. A back button to the home page, the stepper "Лицо / Волосы / Одежда / Детали" and a dice button for a random look. Each step says "Шаг N из 4" and has a title: "Каким вы будете?", "Причёска", "Во что одеться?", "Пара деталей". No step has to be filled in and the stepper jumps to any step. The live character stands on a sunburst, turns when dragged, comes close on the first two steps and cheers at every change.
- After the last step comes the pass ("Пропуск готов"): a card on a lanyard with the portrait, the name, the position and "Житель № N", where N is the number of residents plus one, and confetti. "Войти в город" saves the character and opens the city on it. "Ещё поправить" goes back to the last step. Nothing is saved before that.
- **Options**, the same in the creator and the editor:

| Part | Choices |
|---|---|
| Лицо | 6 skin tones; face: Улыбка, Смех, Подмигивание, Спокойствие |
| Волосы | Длинные, Пучок, Кудри, Чёлка, Короткие, Без волос, Платок; 10 hair colours, or 6 scarf colours for "Платок" |
| Одежда | Футболка, Худи, Платье, Костюм, Жилет, Супергерой, Золотой пиджак; 8 top colours (not for Костюм, Жилет, Супергерой, Золотой пиджак); 5 trouser colours (not for Костюм, Платье, Супергерой, Золотой пиджак) |
| Детали | Several at once: Очки, Наушники, Кепка, Шапочка, Шарф, Галстук, Бейдж, Рюкзак, Ранец, Медаль. Only one of each group: Кепка / Шапочка / Наушники; Рюкзак / Ранец; Шарф / Галстук / Медаль |

- Everything is free except four things, shown locked with the award's name: "Супергерой" opens when the person's team has collected "Лучшее сотрудничество", "Ранец" when the company award "Командный дух" is collected, "Золотой пиджак" and "Медаль" with the personal awards "Сотрудник месяца" and "Год вместе". The API refuses locked clothes and accessories of one group.
- **Editor:** inside the city header. The character with "Найти себя в городе" on the left; "Внешность" with the dice and the four parts as tabs on the right; under it the "Показывать мой статус коллегам" switch. Every choice is saved at once.
- The name and the position come from the account. The team comes from an admin.
- Until then the person stands in the square as "Ждёт команду". They can look around, read the news, thank, send wishes and change their look. Checking in, voting, helping and growth steps need a team.
- A new person starts at level 1 with the award "Первый день" ready to collect.
- They have no fixed hours, so they are never late. Their team waits for their vote only on days when they have checked in. A vote they give earlier counts too **(default)**.
- A demo reset keeps these characters and their looks, but they start again as beginners and lose the clothes that awards gave. The invented colleagues, Алия and Асель among them, keep their seeded characters and never see the creator.

**Done when:** steps 8 and 9 work.

### 5.11 Сегодня

A panel in the city, read in 30-60 seconds. The API works out the reading time from the number of words.

- It opens by itself on the first visit of the day. Once closed, it stays closed until the next day; a button opens it again at any time.
- It starts with the thanks the person received since the previous workday, which only they see.

| Item | Comes from | Button |
|---|---|---|
| The company's goal is started, reached or given | The app | Opens the goal |
| Birthdays and work anniversaries today | Dates of the employees | "Поздравить" |
| Employee of the month | An admin | Opens the person |
| Company news | An admin writes it; the seed has two | None |
| New people in teams, purchases, collected goals and team awards | The app writes a line when it happens | Opens the team or person |
| How many thanks were said on the previous workday | A count, no names | None |

- It covers today and the previous workday, so Monday includes Friday and the weekend. At most 8 items, in the order above.
- It never says who was late, whose task is overdue, or how old someone is.
- People who hide their status are not in the list of birthdays **(default)**.

**Done when:** step 4 works, and what happens in step 7 is in the news at once.

### 5.12 The company's goal

There is one goal at a time, and it belongs to the whole company. Nobody saves for themselves, and everyone gets the result. The company pays for it; the app has no payments and only records that the promise was kept.

| Goal | Time at the usual pace | Links for 40 people | Cost a person **(estimate)** |
|---|---|---|---|
| Кофе и выпечка для всех | 10 workdays | 2 400 | 1 700 ₸ |
| Общее доброе дело, a donation | 15 workdays | 3 600 | 2 600 ₸ |
| Обед для всей компании | 20 workdays | 4 800 | 3 500 ₸ |
| Вечер игр и пиццы | 30 workdays | 7 200 | 5 200 ₸ |

**How the size is worked out:** people in teams × 6 links × workdays, rounded to 100.

- 6 is a usual day: on time 9 days of 10 (2.7 links) and 2 tasks every 3 days (3.3 links).
- A bigger company needs more links, so it does not finish sooner. The size is fixed when the goal starts.
- Every goal costs about 175 ₸ a person for each workday. So the company spends at the same pace with any goal: about 140 000 ₸ a month for 40 people.
- One person can bring at most 13 links a day. If everyone did that every day, four weeks would become 9 workdays, so rushing cannot multiply the cost much.
- The shortest goal takes two weeks and the longest six, so the end is always in sight. The panel says about how many workdays are left.

**Rules**

- An admin starts a goal and sees its time and estimated cost first. The next one can start only after the promise is kept, so the company never owes two.
- Links brought in between are not lost: they count for the next goal.
- People see the total and their own contribution. Nobody sees another person's, and there is no list of who brought most.
- Teams still save their own links for things in their office (section 6.6).

**Done when:** steps 2-5 and 10 work, and the goal is reached only once when two people finish it at the same time.

### 5.13 Thanks and wishes

- Anyone with a character can thank up to 3 different colleagues a day, from any team, never themselves. One, two or none is fine.
- They choose a reason (помог с задачей, поделился знаниями, поддержал, отличная работа, выручил) and can add up to 140 characters.
- The receiver gets a notification with the sender, reason and text. Nobody else sees them.
- Thanks give no links, so nobody can push the goal by thanking. There is no count of who is thanked most.
- A wish on a birthday or work anniversary is separate: once per person and day, outside the limit of 3.
- "Сказать спасибо" is in a person's panel.

**Done when:** steps 4 and 6 work, and a fourth thanks on one day is refused.

### 5.14 Admin

`/city/admin`, for the admin role only. The API enforces it.

- **Ждут команду:** people without a team, with a choice of team for each. The tab shows how many wait.
- **Команды:** all people by team, with a way to move someone. Their level and their part in the goal stay with them, their vote does not. Their tasks and lateness count for the new team from then on.
- **Цель компании:** progress, "Обещание выполнено" once it is reached, then the choice of the next goal with its time and estimated cost.
- **Сотрудник месяца:** choose a person and write why. Once a month; everyone reads the reason in the news.
- **Новость компании:** a title and a short text, which appear in "Сегодня" at once.

**Done when:** steps 9 and 10 work, and another role gets a refusal from the API.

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

| Action | Links to the company's goal | Limit |
|---|---|---|
| Check-in that is not late | 3 | Once a day |
| Closing an own task | 5 | 2 tasks a day |
| Everything else | 0 | |

- Confirming someone's growth step gives the lead nothing.
- A balance is the sum of its ledger entries and is never edited directly. It cannot go below zero.
- Every reward has a unique key, such as goal + week or task, so it cannot be paid twice.
- Collecting, buying and spending lock the balance they change.
- Links cannot be sent to another person or exchanged for money.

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
- Алия has brought 116 links to the company's goal and starts at level 7 with Исследования 2 (60 of 100), Интерфейсы 4 (35), Коммуникация 3 (50) and Наставничество 1 (80).
- Clothes from the system: vest and medal for a year at the company, golden jacket for the employee of the month, graduation cap for "Мастер обучения", hero costume for "Герой проекта". Everything else is free.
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
| Pages | `/home`, `/city`, `/city/achievements`, `/city/growth`, `/city/character`, `/city/admin`; a selected team is part of the address of `/city` |
| Navigation | "Главная" and "MyCity" are added to the shared menu. The video feed stays at `/` **(default)** |

The salary slice has its own shifts for one employee and its own clock. Checking in here does not change salary, because slices cannot use each other. A shared timesheet in `core` could replace both later.

### 7.2 Data

| Entity | Key contents |
|---|---|
| Team (core) | Name, what it does, lead; users get an optional team |
| Employee state | Appearance, status, whether it is shared, shift start, birthday, first day, experience, current look |
| Attendance | Person, day, check-in, check-out, agreed later start |
| Task | Person, team, title, kind, due date, completed by and when |
| Team state | Building, level, project goal and its progress, last week's score |
| Link entry | Team, or person and company goal; amount, unique key |
| Vote, team item | Team, person, shop item |
| Thanks | Sender, receiver, day, reason, text; also wishes |
| Company goal | Reward, size, when started, reached and given |
| News | Day, kind, title, text, team or person |
| Award | Company, team or person, progress, when collected |
| Skill, growth step | Person, skill, experience, step status |
| Notification | Person, text, link, when read |
| City state | Demo clock, celebration on or off, employee of the month |

Shop items, awards, real-life goals, skills and steps are fixed lists in code or JSON, not tables.

### 7.3 API

| Request under `/api/city` | Purpose |
|---|---|
| `GET /` | The whole city: teams, scores, visible people, awards, the company's goal, celebration |
| `GET /me` | Everything private: tasks, attendance, own contribution, thanks, skills, clothes |
| `GET /news` | "Сегодня" |
| `POST /me`, `PUT /me/appearance` | Make a character, change its look. Both take the whole look: appearance (hair, hair colour, skin, face, scarf colour), outfit, top colour, trouser colour and the list of accessories |
| `GET /teams/{id}` | Team panel |
| `POST /check-in`, `POST /check-out` | Attendance |
| `POST /tasks/{id}/complete` | Finish an own task |
| `POST /goals/{id}/collect` | Collect links for the user's team |
| `PUT /vote`, `POST /shop/{item}/buy` | Shop |
| `POST /teams/{id}/help` | Take a task from a red team |
| `POST /thanks`, `POST /wishes` | Thank a colleague, congratulate |
| `POST /steps/{id}/complete` | Growth step |
| `POST /awards/{id}/collect` | Award |
| `PUT /me/sharing` | Privacy |
| `GET /notifications`, `POST /notifications/read` | Notifications |
| `GET /admin`, `PUT /admin/people/{id}/team`, `POST /admin/goal`, `POST /admin/goal/give`, `PUT /admin/employee-of-month`, `POST /admin/news` | Admin role only |
| `POST /demo/{action}` | Demo controls |

- The API decides statuses, scores, prices and rewards. The website only displays them.
- `GET /` never says who was late, whose task is overdue, anyone's date of birth, or the status of someone who hides it.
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

Unit tests cover status, score, goals, voting, growth, rewards paid once, thanks limits, admin permissions, and hidden people and late arrivals staying private. One API test runs the scenario's actions and checks its numbers. The scene and screens are checked in the browser.

## 8. Build order

Each step ends with `mise run check` passing. Before step 1, commit the unfinished studio work: agents in separate worktrees see only committed files, and the city's migration must follow the studio's latest one.

| Step | Work | Files it owns |
|---|---|---|
| 1. Foundation, one agent | Teams, tables, migration, seed, demo clock, API schemas and routes returning seed data, generated types, page shells, scene component's props | Everything shared |
| 2a. Rules | Section 6 and all API actions | `apps/api/app/city`, its tests |
| 2b. City scene | Buildings, places, people, camera, night, celebration | `features/city/scene` |
| 2c. City panels | Team, search, person, thanks, help, notifications | `features/city/panels` |
| 2d. Pages | Home, achievements, growth, character | `features/city/home`, `features/city/achievements`, `features/city/growth` |
| 3. Joining, one agent | Demo controls, effects of items and awards, section 3 from start to finish in the browser | Everything |

Steps 2a-2d run at the same time. If one of them needs a change to the schemas or the scene's props, that change goes through one agent, not each separately.

If time runs out, cut in this order: search, night mode, the workweek strip, traffic, then collecting awards other than "Рекордный год".

## 9. Not included

- The mobile app, which belongs to the mobile developer
- Real attendance, HR, task or learning systems
- The prototype's other home cards and menu items: vacancies, candidates, forms, holiday balance
- Kazakh interface
- Creating or editing teams, goals and shop items in the app
- Payments. The company gives real things outside the app
- A budget: the costs of goals are estimates in the code
- Individual rankings, and reports on people for managers
