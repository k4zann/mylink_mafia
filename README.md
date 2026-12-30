# MyLink

Employee app. The first slice is a short-video feed: [docs/specs/video-feed.md](docs/specs/video-feed.md).

## Start

You need Docker (running), [uv](https://docs.astral.sh/uv/), Node 24 and pnpm.

```bash
make setup
```

```bash
make dev
```

- Web: http://localhost:3000
- API docs: http://localhost:8000/api/docs
- Sample accounts: `apps/api/app/seed.py`

## Structure

| Folder | What it is |
|---|---|
| `apps/api` | FastAPI backend. `app/core` is shared (users, sign-in); each slice has its own package, such as `app/feed` |
| `apps/web` | Next.js website and studio. Slice code is in `src/features` |
| `apps/mobile` | Placeholder for the Flutter app, with notes for the mobile developer |
| `docs/specs` | One spec per slice |
| `infra` | Docker Compose with PostgreSQL |

## Commands

| Command | What it does |
|---|---|
| `make dev` | Runs PostgreSQL, the API and the website |
| `make worker` | Runs background jobs |
| `make migrate` | Applies database migrations |
| `make seed` | Loads sample accounts; safe to run again |
| `make types` | Updates the website's API types after a backend change |
| `make test` | Runs the backend tests |
| `make down` | Stops PostgreSQL and keeps its data |

## Adding a slice

1. Write its spec in `docs/specs`.
2. Add a package beside `apps/api/app/feed` and mount its router in `app/main.py`.
3. Run `make types`, then add a folder in `apps/web/src/features`.

Slices may use `core`, but not each other.
