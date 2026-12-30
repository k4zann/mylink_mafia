# MyLink salary prototype

Flutter app for the gamification case: an employee watches the salary grow during the shift, withdraws part of it before payday, and keeps it on a card for phone payments.

The salary comes from the salary slice of [`apps/api`](../api/README.md). All data is made up: no real money moves and no real card is issued.

## Run

Needs Flutter 3.47.2 (`.fvmrc`) and the backend. From the repository root, run `mise run setup` once. If you set the project up before the salary slice was added, run `mise run migrate` and `mise run seed` instead. Then:

```bash
mise run dev
```

Then the app, from this folder:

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

- **Sign-in and registration:** by email, in the look of MyLink Team. An admin resets forgotten passwords.
- **Profile:** name, position, email and sign-out.
- **Home:** the salary card shows progress but no amount. The blurred digits are fixed, so the real sum never reaches this screen. All other cards are hardcoded, and only the home and profile tabs open.
- **Unlock:** tapping the card asks for Face ID or a fingerprint, with the device passcode as the fallback. In a browser the scan is simulated and always succeeds.
- **Salary:** progress, withdrawal, card, month goals, shift marks, history. Leaving the app closes this screen, so it has to be unlocked again.

In the iOS Simulator, turn on **Features → Face ID → Enrolled**, then use **Matching Face** when asked.

## Where things are

| Path | What |
| --- | --- |
| `lib/data/demo_data.dart` | Made-up values that the backend does not provide |
| `lib/api/session.dart` | Who is signed in, and every request to the backend |
| `lib/auth/`, `lib/profile/` | Sign-in and registration; profile and sign-out |
| `web_dev_config.yaml` | Forwards `/api` to the backend when running in Chrome |
| `lib/theme.dart` | Colours and text styles |
| `lib/home/` | Tab bar, home and its cards |
| `lib/salary/` | Salary screen, unlock, withdrawal, calculation |
| `lib/widgets/app_card.dart` | The card used on both screens |

The backend's demo clock starts at 14:20 on 22 December 2026 and then runs in real time, so the counter always moves.

## How salary is counted

- `earned = salary × worked hours ÷ planned hours`, before tax.
- Worked hours count only inside the planned shift, without the break. A past day without a check-out counts as zero.
- `available = earned × 50% − already withdrawn`. The 50% is a demo setting.
- The streak is the number of shifts in a row started on time.

## Connecting to the backend

- **Addresses:** Chrome uses the page's own origin, forwarded to port 8000. The iOS Simulator uses `localhost:8000` and the Android emulator `10.0.2.2:8000`. For anything else, pass `--dart-define=API_URL=http://host:port`.
- **Sign-in:** sample accounts are in `apps/api/app/seed.py`. A phone keeps the session token in the Keychain or Keystore and sends it with every request; a browser uses the backend's HTTP-only cookie instead. When the session ends, the app returns to the sign-in screen.
- **Shared cookie:** a browser shares cookies between all ports of `localhost`, so signing in or out in the app in Chrome does the same on the website.
- **Counter:** the app loads the shifts and the server time, then counts up on its own. It loads again after every change and when you return to the app.
- **Withdrawals:** the server decides what is available. If an answer is lost, the app retries once with the same `Idempotency-Key`, so it cannot pay twice. If there is still no answer, withdrawing stays off until the data loads again.

The rules are in [`docs/specs/salary.md`](../../docs/specs/salary.md), and the API docs at http://localhost:8000/api/docs.
