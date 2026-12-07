# SoulSync Infrastructure

## Services

| Service | Image | Port |
|---------|-------|------|
| PostgreSQL | postgres:17-alpine | 5432 |
| Redis | redis:7.4-alpine | 6379 |
| NestJS API | Local development | 4000 |

## Getting Started

1. Install and start Docker Desktop.
2. Copy `.env.example` to `.env`.
3. Copy `apps/api/.env.example` to `apps/api/.env`.
4. Run `pnpm infra:up`.
5. Run `pnpm dev:api`.

## Infrastructure Commands

- `pnpm infra:up` - Start infrastructure.
- `pnpm infra:down` - Stop infrastructure.
- `pnpm infra:status` - Check service health.
- `pnpm infra:logs` - View service logs.
- `pnpm infra:restart` - Restart services.

## Data Persistence

PostgreSQL and Redis use named Docker volumes.

Running `pnpm infra:down` preserves stored data.

Running `docker compose down -v` permanently removes
the associated database and Redis volumes.

## Security

Development services are bound to localhost.
Environment files containing secrets must not be committed.
Development credentials must not be used in production.
