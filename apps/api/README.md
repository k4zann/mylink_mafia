# MyLink API

Run everything from the repository root with `make` (see the root `Makefile`).

- `app/core/`: users, positions, sessions and permissions, shared by every slice.
- `app/feed/`: the short-video feed. New slices get their own package next to it.
- Settings: optional, see `.env.example`.
- Sample accounts: defined at the top of `app/seed.py`.
- New migration: `uv run alembic revision --autogenerate -m "..."`.
- Check the worker: `uv run procrastinate --app=app.worker.app defer ping`.
