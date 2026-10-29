# ContactBook

Give individuals a single, searchable place to store, organize, and keep contact information up to date.

## Local Development

This project is organized as a multi-service architecture:

**Services:**
- `contactbook-ui/` — frontend-app (TypeScript, React)
- `contactbook-backend/` — modular-monolith-backend (TypeScript, NestJS)
- `contactbook-db/` — database-migrations (SQL, Flyway)

**Infrastructure:**
- postgres (PostgreSQL 15)

### Prerequisites

- Docker & Docker Compose (recommended for local dev)
- OR:
  - Node.js ≥ 18 (use [nvm](https://github.com/nvm-sh/nvm)) — for TypeScript/JavaScript services

### Quick Start (with Docker — recommended)

```bash
# Copy environment file
cp .env.example .env

# Start all services
docker compose up --build

# View logs
docker compose logs -f

# Stop services
docker compose down
```

Service URLs:
- Frontend (contactbook-ui): http://localhost:6482
- Backend (contactbook-backend): http://localhost:7137
- Backend health check: http://localhost:7137/health

### Running Tests

```bash
# Run every service's Gherkin suite, plus the cross-service requirement scenario
task test

# Run a single service's suite
task test:contactbook-ui
task test:contactbook-backend
```

### Setup for Local Development (without Docker)

For each service, navigate to its directory and install dependencies:

```bash
# contactbook-ui
cd contactbook-ui
npm install
npm run dev     # starts on http://localhost:6482

# contactbook-backend
cd contactbook-backend
pnpm install
pnpm run dev    # starts on http://localhost:7137
```

### Database & Migrations

Migrations are managed by Flyway in `contactbook-db/`.

```bash
# Run migrations via Docker
docker compose run --rm contactbook-db

# Repair checksum mismatches (dev only)
docker compose run --rm contactbook-db repair
```

Migration files live in `contactbook-db/sql/migrations/` and must follow Flyway naming:
```
V{version}__{description}.sql   e.g.  V2__add_contacts_table.sql
```

Ports:
- postgres: localhost:5432
- DB name: contactbook
- User/pass: see `.env.example`
