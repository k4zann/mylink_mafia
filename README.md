# MyLink

Employee app. The first slice is a short-video feed: [docs/specs/video-feed.md](docs/specs/video-feed.md).

## Start

You need Docker (running) and [mise](https://mise.jdx.dev). Mise installs the right versions of everything else.

```bash
mise trust && mise install
```

```bash
mise run setup
```

```bash
mise run dev
```

- Web: http://localhost:3000
- API docs: http://localhost:8000/api/docs
- Sample accounts: `apps/api/app/seed.py`

Already set up? After pulling changes, run `mise run migrate` and `mise run seed`. Seeding draws the sample clips into `var/media`, which takes about half a minute the first time.

## Structure

| Folder | What it is |
|---|---|
| `apps/api` | FastAPI backend. `app/core` is shared (users, sign-in); each slice has its own package, such as `app/feed` |
| `apps/web` | Next.js website and studio. Slice code is in `src/features` |
| `apps/mobile` | Flutter app: salary progress, using `app/salary` in `apps/api`. Run it with Flutter; see its [README](apps/mobile/README.md) |
| `docs/specs` | One spec per slice |
| `infra` | Docker Compose with PostgreSQL |

## Commands

| Command | What it does |
|---|---|
| `mise run dev` | Runs PostgreSQL, the API and the website |
| `mise run check` | Runs every check: lint, types and unit tests |
| `mise run fix` | Formats the code and fixes simple lint problems |
| `mise run generate` | Updates the website's API types after a backend change |
| `mise run migrate` | Applies database migrations |
| `mise run seed` | Loads sample accounts and clips |
| `mise run worker` | Runs background jobs |
| `mise run down` | Stops PostgreSQL and keeps its data |

`mise tasks` lists the rest.

## Checks

| | Backend | Website |
|---|---|---|
| Lint and format | Ruff | Biome |
| Types | ty | TypeScript |
| Unit tests | pytest | Vitest |

There are no end-to-end tests. Before each commit, a git hook runs lint, type checks and a Gitleaks scan for passwords and keys. It skips the tests so that a commit never needs Docker; run `mise run check` before you push.

## Adding a slice

1. Write its spec in `docs/specs`.
2. Add a package beside `apps/api/app/feed` and mount its router in `app/main.py`.
3. Run `mise run generate`, then add a folder in `apps/web/src/features`.

Slices may use `core`, but not each other.
