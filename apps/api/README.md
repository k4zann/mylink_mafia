# MyLink API

Run everything from the repository root with `mise run <task>` (see the root `mise.toml`).

- `app/core/`: users, positions, teams, sessions and permissions, shared by every slice. It also holds the links ledger (`LinkEntry`, `links.pay`), which MyCity and grading both pay into; MyCity spends from it.
- `app/feed/`: the short-video feed. New slices get their own package next to it.
- `app/salary/`: salary progress and withdrawals ([spec](../../docs/specs/salary.md)). The rules are in `calculation.py`; `timesheet.py` is the only place that reads shifts.
- `app/grading/`: career grades for people in a team ([spec](../../docs/specs/grading.md)). `ladders.py` is what admins edit per position, `service.py` is each person's plan, reviews and grades, and `drafts.py` asks Claude for task ideas. A team's lead is `Team.lead_id`; there is no lead role.
- Settings: optional, see `.env.example`.
- Sample accounts: defined at the top of `app/seed.py`.
- New migration: `uv run alembic revision --autogenerate -m "..."`.
- Check the worker: `uv run procrastinate --app=app.worker.app defer ping`.
