# Salary progress: product spec

A hackathon demo: no real money moves, no real card is issued and all data is invented.

## 1. Problem and goal

Employees learn what they earned only on payday, and asking for part of it early is awkward.

**Goal:** an employee sees the salary they have earned so far this month, withdraws part of it before payday, and keeps it on a virtual MyLink card for phone payments.

## 2. Features

### 2.1 Home card

- Shows the share of the month worked and the on-time streak, never an amount.
- Opening the salary screen asks for Face ID, a fingerprint or the device passcode. Leaving the app locks it again.
- If the salary cannot be loaded, the card offers a retry.

**Done when:** no real amount appears on the home screen.

### 2.2 Salary screen

- The earned amount grows every second during a shift.
- Shows today's part, hours worked, the amount withdrawn and the amount available.
- Shows month goals (25, 50, 75 and 100%), marks for each shift and this month's withdrawals.

**Done when:** the app and the server show the same amount at the same moment.

### 2.3 Withdrawal

- The employee chooses an amount up to what is available and a destination: the MyLink card or a bank card.
- The server recomputes what is available and refuses anything above it.
- A withdrawal completes instantly.

**Done when:** two requests at once cannot take more than is available, and a repeated request does not pay twice.

### 2.4 MyLink card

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

The demo employee has a salary of 450 000 KZT and an advance percent of 50.

## 4. How it is built

- **API:** the slice `apps/api/app/salary`, under `/api/salary`. It uses the shared sign-in, and a user sees only their own data. Every withdrawal needs an `Idempotency-Key` header.
- **Clock:** starts at 14:20 on 22 December 2026 when the API starts, then runs in real time, because the demo data covers only that month. An empty `MYLINK_SALARY_DEMO_NOW` selects the real clock.
- **App:** `apps/mobile` loads the shifts and the server time, then counts up on its own. It loads again after every change.
- **Shifts** are read in one function, so a real timesheet service can replace the demo data.

## 5. Not included

- Taxes, KPI, overtime, approvals and an admin panel
- A login screen in the mobile app: it signs in as the sample employee
- Real payments, card issuing and wallet providers
