---
name: docker-compose
description: Build and manage Docker Compose services for the NYCMetroStay project. Use when testing backend+frontend integration, spinning up/down environments, or checking service health.
license: MIT
compatibility: Requires Docker Desktop (or compatible runtime) running with Compose plugin v2+.
---

# Docker Compose Skill

Build, start, stop, and inspect Docker Compose services for the full NYCMetroStay stack.

## When to Use

- After backend API changes that affect how frontend communicates with the server
- To verify end-to-end integration between Go backend and React frontend
- When debugging environment-specific issues (env vars, volumes, networking)
- Before committing changes that touch Dockerfiles or docker-compose.yml

## Quick Commands

All commands run from the project root (`/Users/henry.wong/Projects/NYCMetroStay`).

### Build / Rebuild

```bash
# Build all services (or rebuild if images are outdated)
docker compose build

# Force rebuild without cache
docker compose build --no-cache
```

### Start Services

```bash
# Start in background, attach logs to terminal
docker compose up

# Detached mode (background only)
docker compose up -d
```

**Note:** API keys (`GEOAPIFY_API_KEY`, `GOOGLE_MAPS_API_KEY`, etc.) must be set as environment variables before starting. The compose file reads them from the host shell via `${VAR:-}` syntax.

### Stop Services

```bash
# Stop and keep volumes
docker compose stop

# Stop, remove containers (volumes preserved)
docker compose down
```

### Check Status & Logs

```bash
# View running services and ports
docker compose ps

# Follow logs for a specific service
docker compose logs -f backend
docker compose logs -f frontend

# Show last 50 lines of all logs
docker compose logs --tail=50
```

### Run Health Checks

```bash
# Check if backend API responds (from outside containers)
curl http://localhost:8000/health || echo "Backend not reachable"

# Check frontend dev server is listening
curl -s -o /dev/null -w "%{http_code}" http://localhost:5173
```

### Interactive Shell (Debugging)

```bash
# Enter a running backend container
docker compose exec backend sh

# Run Go commands inside the container
docker compose exec backend go test ./...
```

## Guardrails

- **Never** run `docker compose down -v` unless explicitly asked — it destroys the SQLite database volume.
- Always use `-count=1` equivalent (fresh build) when testing to avoid cached layers masking issues.
- If API keys are missing, services may start but fail at runtime — check logs for specific errors.
- The frontend runs in dev mode (`vite`) inside the container, not a production build.
