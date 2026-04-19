# NYC Metro Stay

Desktop-first apartment comparison workbench for NYC rentals.

The app has two parts:
- `backend/`: Go API with SQLite persistence
- `frontend/`: React/Vite desktop UI

It can run:
- through `docker-compose`
- or directly on your machine for local development

## API Keys

The app supports these external providers:

| Variable | Provider | Used for | Required? |
|---|---|---|---|
| `GEOAPIFY_API_KEY` | Geoapify | geocoding | optional |
| `GOOGLE_MAPS_API_KEY` | Google Directions | commute transit routing | optional |
| `OPENROUTESERVICE_API_KEY` | OpenRouteService | walking routes for nearest subway/grocery/pharmacy | optional |
| `RENTCAST_API_KEY` | RentCast | listing enrichment | optional |

The app still starts without API keys, but external lookups will fall back or remain unavailable:
- no `GEOAPIFY_API_KEY`: geocoding falls back to Nominatim
- no `GOOGLE_MAPS_API_KEY`: commute routing is unavailable
- no `OPENROUTESERVICE_API_KEY`: walking-route lookups fall back to public OSRM
- no `RENTCAST_API_KEY`: vendor enrichment is unavailable

## Quick Setup With Docker Compose

### 1. Create an env file

Copy the example file:

```bash
cp .env.example .env
```

Then fill in any API keys you want to use.

### 2. Start the stack

```bash
docker-compose up --build
```

### 3. Open the app

- frontend: `http://localhost:5173`
- backend health: `http://localhost:8080/api/healthz`

### 4. Stop the stack

```bash
docker-compose down
```

## Local Development Setup

### Backend

From `backend/`:

```bash
go mod download
go run .
```

By default the backend listens on `:8080` and writes SQLite data to:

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

The Vite dev server proxies `/api` to the backend.

## Environment Variables

### Backend

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_ADDRESS` | `:8080` | backend bind address |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | CORS origin |
| `DATABASE_PATH` | `backend/data/nycmetrostay.db` | SQLite file path |
| `GEOAPIFY_API_KEY` | empty | geocoding |
| `GOOGLE_MAPS_API_KEY` | empty | commute routing |
| `OPENROUTESERVICE_API_KEY` | empty | walking routing |
| `RENTCAST_API_KEY` | empty | listing enrichment |

### Frontend

| Variable | Default | Purpose |
|---|---|---|
| `VITE_BACKEND_TARGET` | `http://localhost:8080` | API proxy target for local/dev or container runtime |

## Example `.env`

```env
GEOAPIFY_API_KEY=your_geoapify_key_here
GOOGLE_MAPS_API_KEY=your_google_maps_key_here
OPENROUTESERVICE_API_KEY=your_openrouteservice_key_here
RENTCAST_API_KEY=your_rentcast_key_here
```

You can leave any of them blank if you do not want to use that provider.

## Recommended Provider Setup

If you want the app to behave closest to the current scoring design, the most useful keys are:

1. `GOOGLE_MAPS_API_KEY`
For commute scoring.

2. `OPENROUTESERVICE_API_KEY`
For route-based nearest subway/grocery/pharmacy walking results.

3. `GEOAPIFY_API_KEY`
For more reliable geocoding than public fallback.

4. `RENTCAST_API_KEY`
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
docker-compose up --build
```

## Notes

- The frontend container currently runs the Vite dev server, which is fine for local use.
- Refresh is manual-only by design. External data does not auto-refresh in the background.
- Provider-backed data is optional; the app remains usable with partial or no API keys.
