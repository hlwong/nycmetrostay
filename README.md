# NYC Metro Stay

Desktop-first apartment comparison workbench for NYC rentals.

The app has two parts:

- `backend/`: Go API with SQLite persistence
- `frontend/`: React/Vite desktop UI (TypeScript, Biome for lint/format)

It can run:

- through `docker-compose`
- or directly on your machine for local development

## Prerequisites

### Docker mode

| Tool                       | Version                     | Why                     |
| -------------------------- | --------------------------- | ----------------------- |
| Docker Desktop (or podman) | Any with Compose plugin v2+ | Container orchestration |

### Local development mode

| Tool    | Version                              | Why                   |
| ------- | ------------------------------------ | --------------------- |
| Go      | 1.26+ (matches `backend/Dockerfile`) | Backend compilation   |
| Node.js | 25+ (matches `frontend/Dockerfile`)  | Frontend bundling     |
| npm     | Bundled with Node                    | Dependency management |

### Both modes

- ~500 MB disk space
- Network access (for `go mod download`, `npm install`, Docker image pulls)

## API Keys

The app supports these external providers:

| Variable                   | Provider             | Used for                                           | Required? |
| -------------------------- | -------------------- | -------------------------------------------------- | --------- |
| `GOOGLE_MAPS_API_KEY`      | Google Maps Platform | geocoding and commute transit routing              | optional  |
| `OPENROUTESERVICE_API_KEY` | OpenRouteService     | walking routes for nearest subway/grocery/pharmacy | optional  |
| `RENTCAST_API_KEY`         | RentCast             | listing enrichment                                 | optional  |

The app still starts without API keys, but external lookups will fall back or remain unavailable:

- no `GOOGLE_MAPS_API_KEY`: geocoding falls back to Nominatim (free), commute routing is unavailable
- no `OPENROUTESERVICE_API_KEY`: walking-route lookups fall back to public OSRM
- no `RENTCAST_API_KEY`: vendor enrichment is unavailable

RentCast vendor enrichment is cached per apartment in the backend once fetched, and the cache is cleared when an apartment address changes. Geocode, commute, subway, and POI lookups remain live provider calls.

## Quick Setup With Docker Compose

### 1. Create an env file

Copy the example file:

```bash
cp .env.example .env
```

Then fill in any API keys you want to use. (All keys are optional — the app starts fine without them.)

### 2. Start the stack

```bash
docker compose up --build
```

By default this starts:

- `backend`
- `prometheus`
- `loki`
- `alloy`

If you want the containerized frontend too, run:

```bash
make up-fe
```

Grafana is optional and can be started with `--profile grafana`:

```bash
docker compose --profile grafana up --build
```

**Expected output:**

```text
 ✓ Network nycmetrostay_default      Created
 ✓ Volume nycmetrostay_backend-data  Created
 ✓ Container nycmetrostay-backend-1  Started
 ✓ Container nycmetrostay-prometheus-1 Started
 ✓ Container nycmetrostay-loki-1 Started
 ✓ Container nycmetrostay-alloy-1 Started

 Attaching to backend-1, prometheus-1, loki-1, alloy-1

 backend-1  | 2026/04/25 12:00:00 backend listening on :8000
```

**How you know it worked:**

- Terminal shows the app and observability services attached with live logs
- Backend says "listening on :8000"
- Frontend shows the Vite "ready" message

### 3. Verify

In a separate terminal:

```bash
curl http://localhost:8000/api/healthz
# → {"data":{"status":"ok"}}
```

Then open the frontend:

- `http://localhost:5173` — empty workbench (no apartments yet). This is correct!

Operational observability is available alongside the app:

- `http://localhost:9090` — Prometheus metrics
- `http://localhost:3100` — Loki API
- `http://localhost:12345` — Alloy status endpoint
- `http://localhost:3000` — Grafana, only when the `grafana` profile is enabled

### 4. Stop the stack

```bash
# Ctrl+C in the compose terminal, or:
docker compose down
```

Use `make down` instead of typing the full command. See the [Makefile](#makefile) section for all shortcuts.

## Local Development Setup

### Backend

From `backend/`:

```bash
source ../.env   # load API keys into shell
go mod download
go run .
```

By default the backend listens on `:8000` and writes SQLite data to:

```text
backend/data/nycmetrostay.db
```

### Frontend

From `frontend/`:

```bash
npm install
npm run dev
```

By default the frontend runs on:

```text
http://localhost:5173
```

The Vite dev server proxies `/api` to the backend at `localhost:8000`.

## Networking: Docker vs Local

How does the frontend talk to the backend? The answer depends on which mode you're running.

### Docker mode

`docker compose up --build` starts the backend and observability services only.
If you want the optional frontend container, run `make up-fe`. That overlay bind-mounts `./frontend` into a Vite dev server so source edits hot-reload inside the container.

```text
  Browser → http://localhost:5173
     │
     ▼
  Frontend container (Vite dev server)
     │
     ├─ source mount: ./frontend:/app
     └─ API proxy target: http://host.docker.internal:8000
                    │
                    ▼
             Backend published on localhost:8000
```

### Local mode

```text
  Browser                              Vite dev server
     │                                     │
     │  http://localhost:5173              │
     ▼                                     │
  ┌─────────────────────┐                  │
  │  Vite proxy config  │                  │
  │  /api → localhost:8000│                 │
  └─────────────────────┘                  │
     │                                     │
     ▼ (localhost)                          │
  ┌─────────────────────┐                  │
  │   go run .           │                  │
  │   :8000              │                  │
  └─────────────────────┘                  │
```

Vite's `proxy` config in `vite.config.ts` forwards all `/api/*` requests to `localhost:8000`. No Docker DNS involved.

The observability contract does not change between the two modes:

- the backend still emits `X-Request-Id`
- the frontend still sends operational telemetry through `POST /api/telemetry`
- Prometheus still scrapes the backend `/metrics` endpoint
- Loki still receives container logs through Alloy

### The `.env` difference

```text
Docker mode:  docker-compose auto-discovers .env → passes vars to containers
Local mode:   you must source .env manually (or export vars in your shell)
```

## Database & Data Lifecycle

### How it starts

On first boot, the backend automatically:

1. Creates the SQLite database file (if it doesn't exist)
2. Creates the schema (`CREATE TABLE IF NOT EXISTS`)
3. Seeds a default preferences row (`id=1`)

On subsequent boots:

1. Runs any pending column-level migrations (e.g., `ALTER TABLE ADD COLUMN`)
2. Preserves all existing data

### Where the data lives

| Mode   | Location                                                                               |
| ------ | -------------------------------------------------------------------------------------- |
| Docker | Docker volume `nycmetrostay_backend-data`, mounted at `/app/data` inside the container |
| Local  | `backend/data/nycmetrostay.db` — plain file in the project tree                        |

### Resetting the database

**Docker:**

```bash
docker compose down -v   # ⚠️ destroys the volume and all data
docker compose up --build  # fresh DB on next start
```

**Local:**

```bash
rm backend/data/nycmetrostay.db
go run .   # auto-creates on next start
```

**Inspecting the database:**
The backend Docker image is built from `debian:stable-slim` which lacks `sqlite3`. For Docker, copy the volume to a local path first. With local mode, any SQLite browser works directly.

## Development Workflow

### When to use which mode

```text
Use LOCAL dev when:    Use DOCKER when:
───────────────────────────────────────────────────────────
• Editing code          • Verifying both services work together
• Want instant reload   • Testing on a fresh machine
• Debugging with        • Demonstrating to someone
  native tools          • CI/CD pipeline
```

### Typical workflow

```text
Active coding  ──────→  Local dev mode (fast, hot-reload)
                        2 terminal tabs:
                          backend: go run .
                          frontend: npm run dev

Integration test ──→  Docker compose (backend + observability)
                        docker compose up --build
                        make up-fe  # optional containerized frontend

Before commit  ──────→  Tests + format
                        make test
                        make fmt
```

### Hot-reload caveat

In Docker mode, there is **no hot-reload**. You must rebuild to see changes:

```bash
make rebuild    # rebuilds images and restarts containers
```

In local mode, Vite dev server hot-reloads automatically.

## Makefile

A `Makefile` is provided at the project root for ergonomic command shortcuts. Run `make help` to see all targets.

Key targets:

| Target            | Description                                          |
| ----------------- | ---------------------------------------------------- |
| `make up`         | Start base services (build if needed, no frontend)   |
| `make up-fe`      | Start the Docker frontend overlay                    |
| `make up-all`     | Start base services plus the Docker frontend overlay |
| `make down`       | Stop services (keep data)                            |
| `make down-fe`    | Stop and remove the Docker frontend overlay          |
| `make reset`      | ⚠️ Stop and destroy database volume                  |
| `make rebuild`    | Force rebuild without cache                          |
| `make log`        | Follow backend logs                                  |
| `make log-fe`     | Follow frontend overlay logs                         |
| `make status`     | Show running containers                              |
| `make test`       | Run both backend and frontend tests                  |
| `make test-be`    | Backend tests only                                   |
| `make test-fe`    | Frontend tests only                                  |
| `make fmt`        | Format all code (Go + TypeScript)                    |
| `make health`     | Check backend health endpoint                        |
| `make shell`      | Shell into running backend container                 |
| `make pre-commit` | Format + test (run before git commit)                |

## Environment Variables

### Backend

| Variable                      | Default                        | Purpose                               |
| ----------------------------- | ------------------------------ | ------------------------------------- |
| `BACKEND_ADDRESS`             | `:8000`                        | backend bind address                  |
| `FRONTEND_ORIGIN`             | `http://localhost:5173`        | CORS origin                           |
| `DATABASE_PATH`               | `backend/data/nycmetrostay.db` | SQLite file path                      |
| `GOOGLE_MAPS_API_KEY`         | empty                          | geocoding and commute routing         |
| `OPENROUTESERVICE_API_KEY`    | empty                          | walking routing                       |
| `RENTCAST_API_KEY`            | empty                          | listing enrichment                    |
| `RENTCAST_ENRICHMENT_ENABLED` | false                          | gate to enable/disable RentCast calls |

### Frontend

| Variable              | Default                 | Purpose                                             |
| --------------------- | ----------------------- | --------------------------------------------------- |
| `VITE_BACKEND_TARGET` | `http://localhost:8000` | API proxy target for local/dev or container runtime |

## Example `.env`

```env
GOOGLE_MAPS_API_KEY=your_google_maps_key_here
OPENROUTESERVICE_API_KEY=your_openrouteservice_key_here
RENTCAST_API_KEY=your_rentcast_key_here
RENTCAST_ENRICHMENT_ENABLED=true
```

You can leave any of them blank if you do not want to use that provider.

## Recommended Provider Setup

If you want the app to behave closest to the current scoring design, the most useful keys are:

1. `GOOGLE_MAPS_API_KEY`
   For geocoding (with Nominatim fallback) and commute scoring.

2. `OPENROUTESERVICE_API_KEY`
   For route-based nearest subway/grocery/pharmacy walking results.

3. `RENTCAST_API_KEY`
   For optional listing enrichment.

If you only want one key, use `GOOGLE_MAPS_API_KEY` first.

## Validation Commands

Backend tests:

```bash
cd backend && go test ./...
```

Frontend tests:

```bash
cd frontend && npm test
```

Frontend production build:

```bash
cd frontend && npm run build
```

Docker runtime:

```bash
docker compose up --build
```

Observability services and scrape target:

```bash
docker compose up prometheus loki alloy
docker compose --profile grafana up grafana
```

Prometheus depends on the backend scrape target, so the first command also starts `backend`.

## Troubleshooting

| Problem                                                  | How to fix                                                                                                                                                 |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Port already in use** (`bind: address already in use`) | Something else is on `:8000` or `:5173`. Run `lsof -i :8000` to find the offender, or change ports in `docker-compose.yml` / `docker-compose.frontend.yml` |
| **Container won't build**                                | Check `docker compose logs backend`. Common causes: Go module mismatch, missing `go.sum`, network issues during `mod download`                             |
| **External features unavailable**                        | API keys are empty — the app starts fine but lookups fail. Add keys to `.env` and `docker compose down && docker compose up --build`                       |
| **CORS errors**                                          | Check `FRONTEND_ORIGIN` env var matches your frontend URL                                                                                                  |
| **"database is locked"**                                 | SQLite concurrency issue — don't have two backends writing to the same DB                                                                                  |
| **Volume permission errors**                             | `docker compose down -v && docker compose up --build` to recreate the volume                                                                               |

## Notes

- The optional frontend container runs the Vite dev server with the local source tree mounted for hot reload.
- Prometheus, Loki, and Alloy are part of the default Docker stack; Grafana is optional.
- Refresh is manual-only by design. External data does not auto-refresh in the background.
- Provider-backed data is optional; the app remains usable with partial or no API keys.
