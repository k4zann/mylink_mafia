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
- MyCity: http://localhost:3000/home, signed in as `aliya@example.com` (password in `apps/api/app/city/catalog.py`)

Already set up? After pulling changes, run `mise run migrate` and `mise run seed`. Seeding adds the finished AI videos from `apps/api/app/feed/ready` to your feed.

## Structure

| Folder | What it is |
|---|---|
| `apps/api` | FastAPI backend. `app/core` is shared (users, sign-in); each slice has its own package, such as `app/feed` |
| `apps/web` | Next.js website and studio. Slice code is in `src/features` |
| `apps/video` | Page template and tools that turn scenes into an MP4; used by `app/feed/production` |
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
| `mise run seed` | Loads sample accounts and the finished videos |
| `mise run produce -- learning "Тема"` | Makes an AI video; see below |
| `mise run worker` | Runs the worker, which makes AI videos; see below |
| `mise run down` | Stops PostgreSQL and keeps its data |

`mise tasks` lists the rest.

## Adding videos

Admins and experts upload ready-made videos in the studio at `/studio`. They are published at once. Phone formats are converted automatically.

## Showing MyCity

The spec has a 12-step demo scenario: [docs/specs/my-city.md](docs/specs/my-city.md#3-demo-scenario). It needs a second browser signed in as `admin@example.com` (password in `apps/api/app/seed.py`). Before each showing, open `/city`, then «Управление показом» → «Начать сначала». Do this once after pulling a new version too, so the city gets its new data. It returns all city data to the first day; accounts and videos are not touched. Characters people made stay, but start again as beginners.

The demo clock then starts at 08:50 on 30 December 2026. Set `MYLINK_CITY_DEMO=false` to turn these controls off.

## Making an AI video

**On hold.** Drawing the pictures slows the computer down, so `mise run dev` does not start the worker, and nothing in the app links to the pages. They still work at `/studio/ai` while `mise run worker` is running.

Admins order videos in the studio, and the worker makes them one at a time, in about 4 minutes each. Unlike the API, the worker does not reload by itself: restart it after changing the code.

If the worker or the command below stops in the middle of a video, that video is marked as failed when the worker starts again or begins its next video. Press «Повторить» to continue it.

You can also make a video from the command line. If the worker is busy, the command waits for its turn:

```bash
mise run produce -- learning "Как просить о помощи"
```

Add `--position "Электрик"` to make it for one position. If a step fails, `mise run produce -- --retry <job>` continues from it. Fun videos and safety lessons stay hidden until someone approves them in the studio.

You need an Apple Silicon Mac with 24 GB of memory, Google Chrome, and the `claude` command signed in to your own subscription. The first run downloads about 5 GB: the picture model and its libraries, and the voice.

The Russian voice is Piper's "Natasha", trained on the SOVA TTS dataset (CC BY 4.0).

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
