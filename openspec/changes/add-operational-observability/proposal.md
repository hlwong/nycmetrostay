## Why

NYCMetroStay needs faster operational debugging across the browser, API, database, and third-party provider calls. Today the backend emits only coarse request logs, the frontend-v2 has no structured operational telemetry, and there is no metrics or log-search path beyond console output.

## What Changes

- Add structured backend logs for HTTP requests, database operations, and external provider calls.
- Expose Prometheus-compatible backend metrics for critical request paths and internal work.
- Add lightweight frontend-v2 operational telemetry for critical flows such as load, save, refresh, fallback paths, and bounded workspace interaction transitions, with backend request correlation when available.
- Add a local observability stack in Docker Compose so metrics and logs can be inspected without production infrastructure and survive container restarts, with Grafana available as an optional convenience layer behind a compose profile.
- Keep observability behavior consistent whether the frontend-v2 is run directly with Vite or through Docker Compose.
- Keep standard `docker compose logs` output available while also enabling searchable log storage and dashboarding.

## Capabilities

### New Capabilities
- `operational-observability`: operational logging and metrics for frontend-v2, backend, database, and provider calls; local Prometheus/Loki stack with optional Grafana for debugging.

### Modified Capabilities
- None

## Impact

- Backend code: `backend/internal/app/server.go`, `backend/internal/data/store.go`, `backend/internal/integrations/providers.go`, and likely `backend/main.go` plus supporting config.
- Frontend-v2 code: `frontend-v2/src/api.ts` and the hooks that drive critical user flows.
- Local infrastructure: `docker-compose.yml`, named volumes for observability state, and new observability config files.
- Docs: `README.md`, `docs/ARCHITECTURE.md`, and any setup docs that explain the new local monitoring stack.
