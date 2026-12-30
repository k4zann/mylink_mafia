.PHONY: setup up down migrate seed dev api web worker types test

COMPOSE = docker compose -f infra/compose.yaml

setup: ## First run: install everything, create the database, load sample accounts
	cd apps/api && uv sync
	cd apps/web && pnpm install
	$(MAKE) up migrate seed

up:
	$(COMPOSE) up -d --wait

down:
	$(COMPOSE) down

migrate:
	cd apps/api && uv run alembic upgrade head

seed:
	cd apps/api && uv run python -m app.seed

dev: up ## API on :8000 and web on :3000
	$(MAKE) -j2 api web

api:
	cd apps/api && uv run uvicorn app.main:app --reload --port 8000

web:
	cd apps/web && pnpm dev

worker:
	cd apps/api && uv run procrastinate --app=app.worker.app worker

types: ## Regenerate the web API types after changing the backend
	cd apps/api && uv run python -m app.export_openapi ../web/openapi.json
	cd apps/web && pnpm types

test: up
	cd apps/api && uv run pytest
