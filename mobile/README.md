# MyLink salary prototype

Flutter app for the gamification case: an employee watches the salary grow during the shift, withdraws part of it before payday, and keeps it on a card for phone payments.

Everything runs on demo data. No money moves, no card is issued, and nothing is sent to a server.

## Run

Needs Flutter 3.47.2 (`.fvmrc`).

```bash
flutter pub get
```

```bash
flutter run -d chrome
```

Checks:

```bash
flutter analyze && flutter test
```

## What works

- **Home:** the salary card is live. It opens the salary screen, and its button opens the withdrawal sheet. All other cards and the tab bar are hardcoded.
- **Salary:** progress, withdrawal, card, month goals, shift marks, history.

The demo clock starts at 14:20 on 22 December 2026 and then runs in real time, so the counter always moves.

## How salary is counted

- `earned = salary × worked hours ÷ planned hours`, before tax.
- Worked hours count only inside the planned shift, without the break. A past day without a check-out counts as zero.
- `available = earned × 50% − already withdrawn`. The 50% is a demo setting.
- The streak is the number of shifts in a row started on time.

## Draft contract for the backend service

The service replaces the demo data in `lib/salary_store.dart`. Amounts are integers in tiyn. The server must recompute `available` on every withdrawal and never trust the client's figure.

| Request | Purpose |
| --- | --- |
| `GET /salary/current` | `salary`, `advance_percent`, `server_time`, `days[]` (planned start, end, break, check-in, check-out), `withdrawals[]`, `card` |
| `POST /salary/withdrawals` | `amount`, `destination` (`mylink_card` or `bank_card`). Needs an `Idempotency-Key` header so a retry does not pay twice |
| `POST /salary/card/wallet` | Provisions the card for Apple Pay or Google Pay through the issuing bank |
