# MyLink

Employee app built as a hackathon sample: prefer the simplest version that demos well.
It grows by slices, each with a spec in `docs/specs`. Read the slice's spec before changing it.

## Workflow

- `mise tasks` lists every command. Work is done when `mise run check` passes (needs Docker).
- Tests are fast unit tests only. Check UI changes in the browser instead of adding e2e tests.

## Conventions

- Shared code lives in `core` (API) and `features/auth`, `components`, `lib` (web). Slices import shared code, never another slice.
- UI text and API error `detail` are in Russian; code and docs are in English.
- The API enforces every permission. Role checks in the web app only steer navigation.
- Everything runs locally with free tools. Claude is the only online service.
- `apps/mobile` belongs to the mobile developer.

## Gotchas

- Run the shadcn CLI from `apps/web`. From the root it reports no config and no components.
