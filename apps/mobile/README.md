# Mobile app (Flutter)

Not created yet. The mobile developer creates the Flutter project in this folder:

```bash
flutter create --org <your.org> --project-name mylink .
```

## Connecting to the backend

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
