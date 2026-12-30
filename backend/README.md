# MyLink salary API

Demo backend for the salary screen: an employee sees what they have earned so far this month, withdraws part of it before payday and keeps it on a virtual MyLink card.

**This is a simulation.** No real money moves, no real card is issued, and all data is made up.

> **Run it only behind the gateway.** The gateway authenticates the user and passes the employee id in the `MY-EMPLOYEE` header. This service trusts that header completely, so anyone who can reach it directly can act as any employee. The gateway must also remove any `MY-EMPLOYEE` header sent by the client. `compose.yaml` opens the ports only on your own machine.

## Run

Needs Docker.

```bash
docker compose up --build --wait
```

This starts PostgreSQL, applies the migrations, loads the demo employee and serves the API at http://localhost:8001 (docs at http://localhost:8001/docs).

To start again with fresh demo data, run this and then the command above:

```bash
docker compose down -v
```

## Requests

The demo employee is `00000000-0000-4000-8000-000000000001`. Amounts are integers in tiyn (1 KZT = 100 tiyn).

Salary this month:

```bash
curl http://localhost:8001/api/v1/salary/current \
  -H 'MY-EMPLOYEE: 00000000-0000-4000-8000-000000000001'
```

Withdraw 10 000 KZT to the MyLink card (`destination` is `mylink_card` or `bank_card`). Use a new `Idempotency-Key` for each withdrawal and the same one for a retry:

```bash
curl -X POST http://localhost:8001/api/v1/salary/withdrawals \
  -H 'MY-EMPLOYEE: 00000000-0000-4000-8000-000000000001' \
  -H 'Idempotency-Key: 5f0c7a52-0d5e-4b0e-9a39-0d3a4a6f9c11' \
  -H 'Content-Type: application/json' \
  -d '{"amount": 1000000, "destination": "mylink_card"}'
```

Add the card to the phone wallet. This is simulated: it only sets `in_wallet` to true.

```bash
curl -X POST http://localhost:8001/api/v1/salary/card/wallet \
  -H 'MY-EMPLOYEE: 00000000-0000-4000-8000-000000000001'
```

Health:

```bash
curl http://localhost:8001/health
```

## Errors

Errors are `application/problem+json`. Rely on `code`, not on `detail`, which is Russian text for people.

| Status | `code` | When |
| --- | --- | --- |
| 401 | `unauthenticated` | The employee header is missing or is not a UUID |
| 404 | `employee_not_found` | Unknown employee |
| 404 | `card_not_found` | The employee has no MyLink card |
| 409 | `insufficient_available` | More than is available; the current figure is in `available` |
| 409 | `idempotency_key_reused` | The key was already used with a different body |
| 422 | `validation_error` | Wrong body or no `Idempotency-Key`; see `errors` |

## Settings

Everything is optional; see `.env.example`.

| Variable | Meaning |
| --- | --- |
| `EMPLOYEE_HEADER` | Header with the employee id, `MY-EMPLOYEE` by default |
| `DEMO_NOW` | Where the demo clock starts. It then runs in real time and starts over when the API restarts. An empty value selects the real clock |
| `DATABASE_URL` | PostgreSQL address; `compose.yaml` sets its own |

The demo data covers only December 2026, with marks up to 22 December, so change `DEMO_NOW` with care: marks later than the clock still count as worked.

## Tests

`mise run check` from the repository root covers this service too. To run its checks alone, you need Docker and [uv](https://docs.astral.sh/uv/). The tests use their own database, `salary_test`.

```bash
docker compose up -d --wait db
```

```bash
uv run pytest
```

```bash
uv run ruff check && uv run ruff format --check && uv run ty check
```

## Where things are

| Path | What |
| --- | --- |
| `app/salary/calculation.py` | All the money rules, with no database or HTTP |
| `app/salary/timesheet.py` | The only place that reads shifts; replace its body to use a real timesheet service |
| `app/salary/service.py` | Current salary, withdrawal, card |
| `app/salary/router.py` | Endpoints and the employee header |
| `app/seed.py` | Demo data, the same as in the app |
| `app/clock.py` | Real or demo clock |

A shift belongs to the day it starts on. An open night shift therefore counts zero after midnight until the check-out appears.
