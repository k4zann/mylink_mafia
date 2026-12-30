# Salary progress: product spec

A hackathon demo: no real money moves, no real card is issued and all data is invented.

## 1. Problem and goal

Employees learn what they earned only on payday, and asking for part of it early is awkward.

**Goal:** an employee sees the salary they have earned so far this month, withdraws part of it before payday, and keeps it on a virtual MyLink card for phone payments.

## 2. Features

### 2.1 Day card

- Shows today's date, the planned shift and today's check-in and check-out, all from the server.
- The button starts the shift, then ends it. The server records its own time, and the salary counter starts and stops with it.
- One check-in and one check-out a day. Neither can be undone.
- On a day without a shift, the card says so and has no button.

**Done when:** after checking in and restarting the app, the card and the salary screen show the same shift.

### 2.2 Home card

- Shows the share of the month worked and the on-time streak, never an amount.
- Opening the salary screen asks for Face ID, a fingerprint or the device passcode. Leaving the app locks it again.
- If the salary cannot be loaded, the card offers a retry.

**Done when:** no real amount appears on the home screen.

### 2.3 Salary screen

- The earned amount grows every second during a shift.
- Shows today's part, hours worked, the amount withdrawn and the amount available.
- Shows month goals (25, 50, 75 and 100%), marks for each shift and this month's withdrawals.

**Done when:** the app and the server show the same amount at the same moment.

### 2.4 Withdrawal

- The employee chooses an amount up to what is available and a destination: the MyLink card or a bank card.
- The server recomputes what is available and refuses anything above it.
- A withdrawal completes instantly.

**Done when:** two requests at once cannot take more than is available, and a repeated request does not pay twice.

### 2.5 MyLink card

- Shows its last four digits and balance: the sum of all withdrawals to it.
- Adding it to Apple Pay or Google Pay is simulated.

## 3. Salary rules

| Value | Rule |
|---|---|
| Money | Integers in tiyn (1 KZT = 100 tiyn), before tax, rounded down |
| Days and months | Almaty time (UTC+5) |
| Planned time | Shift end - start - break |
| Worked time | The part of check-in to check-out inside the shift, without the break. Coming early or staying late adds nothing |
| No check-out | Today counts up to now; a past day counts zero |
| Earned | Salary × worked time ÷ planned time, over the whole month |
| Available | Earned × advance percent - withdrawn this month, never below zero |
| Streak | Shifts in a row, back from the latest started one, with an on-time check-in |

### 3.1 Demo data for every user

Every account has its own salary, shifts and card, including accounts registered later. The server creates them when the user first opens the salary, and adds the shifts of each new month the same way.

| Position | Monthly salary, KZT |
|---|---|
| Electrician | 400 000 |
| Car sales consultant | 350 000 |
| Warehouse worker | 450 000 |
| Frontend developer | 800 000 |
| New employee, or any other position | 300 000 |

- **Advance percent:** 50 for everyone.
- **Shifts:** Monday to Friday, 09:00-18:00 with a break at 13:00-14:00. Public holidays are not handled.
- **Past days** of the month when the data is created count as fully worked, so a new account does not start empty.
- **Today and later** have no marks until the user checks in.

**Done when:** two users in different positions see different amounts, and a withdrawal by one does not change the other's.

## 4. How it is built

- **API:** the slice `apps/api/app/salary`, under `/api/salary`. It uses the shared sign-in, and a user sees only their own data. Every withdrawal needs an `Idempotency-Key` header.
- **Marks:** `POST /api/salary/check-in` and `POST /api/salary/check-out`. A repeated mark, a check-out before a check-in, or a day without a shift is refused.
- **Clock:** real time, so the counter stands still outside working hours. For a demo in the evening, `MYLINK_SALARY_DEMO_NOW` sets a starting time that then runs on. It returns to that time when the API restarts, so marks made under it may not fit afterwards.
- **Old sample data:** the salary data of `employee@example.com` covers only December 2026 and does not fit the real clock. It is deleted once, with its withdrawals, and created again by the rules above.
- **App:** `apps/mobile` loads the shifts and the server time, then counts up on its own. It loads again after every change.
- **Shifts** are read in one function, so a real timesheet service can replace the demo data.

## 5. Not included

- Taxes, KPI, overtime, approvals and an admin panel
- Correcting or approving marks, and shifts other than the standard one
- Real payments, card issuing and wallet providers
