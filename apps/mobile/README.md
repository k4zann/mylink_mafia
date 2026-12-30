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

- **Home:** the salary card shows progress but no amount. The blurred digits are fixed, so the real sum never reaches this screen. All other cards and the tab bar are hardcoded.
- **Unlock:** tapping the card asks for Face ID or a fingerprint, with the device passcode as the fallback. In a browser the scan is simulated and always succeeds.
- **Salary:** progress, withdrawal, card, month goals, shift marks, history. Leaving the app closes this screen, so it has to be unlocked again.

In the iOS Simulator, turn on **Features → Face ID → Enrolled**, then use **Matching Face** when asked.

## Where things are

| Path | What |
| --- | --- |
| `lib/data/demo_data.dart` | Every made-up value |
| `lib/theme.dart` | Colours and text styles |
| `lib/home/` | Tab bar, home and its cards |
| `lib/salary/` | Salary screen, unlock, withdrawal, calculation |
| `lib/widgets/app_card.dart` | The card used on both screens |

The demo clock starts at 14:20 on 22 December 2026 and then runs in real time, so the counter always moves.

## How salary is counted

- `earned = salary × worked hours ÷ planned hours`, before tax.
- Worked hours count only inside the planned shift, without the break. A past day without a check-out counts as zero.
- `available = earned × 50% − already withdrawn`. The 50% is a demo setting.
- The streak is the number of shifts in a row started on time.

## Connecting to the backend

The app does not call the backend yet. When it does:

- Start the backend from the repository root: `mise run setup` once, then `mise run dev`.
- API docs: http://localhost:8000/api/docs
- OpenAPI description, for generating a Dart client: http://localhost:8000/api/openapi.json
- The Android emulator reaches your computer at `10.0.2.2`, not `localhost`.

## Sign-in

1. `POST /api/auth/login` with email and password returns `access_token`.
2. Keep it in secure storage and send `Authorization: Bearer <access_token>` with every request.
3. A `401` means the session ended: show the login screen.
4. `POST /api/auth/logout` ends the session on the server.

Sample accounts are in `apps/api/app/seed.py`. The product spec is in `docs/specs/video-feed.md`.

## Draft contract for the salary slice

A salary slice in `apps/api` would replace `lib/data/demo_data.dart` and the changes made in `lib/salary/salary_store.dart`. Amounts are integers in tiyn. The server must recompute `available` on every withdrawal and never trust the client's figure.

| Request | Purpose |
| --- | --- |
| `GET /api/salary/current` | `salary`, `advance_percent`, `server_time`, `days[]` (planned start, end, break, check-in, check-out), `withdrawals[]`, `card` |
| `POST /api/salary/withdrawals` | `amount`, `destination` (`mylink_card` or `bank_card`). Needs an `Idempotency-Key` header so a retry does not pay twice |
| `POST /api/salary/card/wallet` | Provisions the card for Apple Pay or Google Pay through the issuing bank |
