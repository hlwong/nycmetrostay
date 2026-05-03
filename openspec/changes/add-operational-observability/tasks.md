## 1. Backend observability plumbing (Docker rebuild required)

- [ ] 1.1 Add request-scoped logging and Prometheus metric middleware in `backend/internal/app/server.go`, including a `/metrics` endpoint, a frontend telemetry ingest endpoint, and correlation identifiers for request logs.
- [ ] 1.2 Instrument `backend/internal/data/store.go` so SQLite query, exec, and transaction paths emit latency/error metrics and structured failure logs.
- [ ] 1.3 Instrument `backend/internal/integrations/providers.go` so outbound provider calls emit latency/error metrics and structured logs for each provider name and operation.
- [ ] 1.4 Wire any new backend dependencies or configuration into `backend/go.mod`, `backend/main.go`, or `backend/internal/app/config.go` as needed.
- [ ] 1.5 Add backend tests for response correlation headers, telemetry ingestion, `/metrics` contract behavior, and request-id exposure through the API layer.

## 2. Frontend operational telemetry (frontend hot reload only)

- [x] 2.1 Add a small operational telemetry helper in `frontend/src/api.ts` that records critical API flow outcomes and preserves backend request identifiers when available.
- [x] 2.2 Emit operational events from `frontend/src/hooks/useApartments.ts`, `frontend/src/hooks/usePreferences.ts`, and `frontend/src/hooks/useMapData.ts` for fallback, retry, and failure paths.
- [x] 2.3 Capture uncaught browser errors and unhandled promise rejections in the frontend telemetry path.
- [x] 2.4 Prevent telemetry transport failures from recursively generating more telemetry.
- [x] 2.5 Add or update tests in `frontend/src/api.test.ts`, `frontend/src/App.test.tsx`, or hook tests to cover telemetry behavior, fallback logging, global error capture, and recursion prevention.
- [ ] 2.6 Extend the bounded frontend telemetry flow list to cover workspace interaction and external handoff events without broadening into analytics-style tracking.
- [ ] 2.7 Emit interaction telemetry only for high-value state transitions such as focused-apartment changes, compare-set changes, compare-mode entry/exit, explicit viewport search actions, and Google Maps handoffs.
- [ ] 2.8 Keep Prometheus aggregation low-cardinality while preserving interaction detail for Loki through structured `event_name` and compact context fields.
- [ ] 2.9 Add or update tests to prove that low-level interactions like hover, pan, scroll, and keypress noise are not emitted as telemetry by default.

## 3. Local observability stack (Docker rebuild required)

- [ ] 3.1 Add Prometheus, Loki, and Grafana Alloy to `docker-compose.yml`, with Grafana behind the optional `grafana` profile and named volumes for Prometheus and Loki state.
- [ ] 3.2 Add Prometheus scrape configuration for the backend metrics endpoint under a new observability config directory.
- [ ] 3.3 Add Loki and Alloy configuration so container stdout logs remain visible in `docker compose logs` and also flow into the log sink.
- [ ] 3.4 Add optional Grafana provisioning for Prometheus and Loki data sources plus a starter operational dashboard when Grafana is enabled.
- [ ] 3.5 Persist Prometheus TSDB data in a named volume, and Grafana state when Grafana is enabled, so history survives compose restarts.

## 4. Documentation and verification (no code reload needed)

- [ ] 4.1 Update `README.md`, `docs/ARCHITECTURE.md`, and any setup docs to explain the new observability services, ports, and local debug workflow.
- [ ] 4.2 Verify backend behavior with `cd backend && go test ./...` and frontend behavior with `cd frontend && npm test` after the code changes land.
- [ ] 4.3 Verify the default Docker observability stack with `docker compose up --build`, confirm `/metrics` is reachable, confirm logs are visible, and confirm a restart preserves recent log history and recent metrics history.
- [ ] 4.4 Verify the optional Grafana profile with `docker compose --profile grafana up --build`, confirm Grafana can see both metrics and logs, and confirm the starter dashboard appears.
- [ ] 4.5 Verify the frontend observability flow in both modes: direct Vite run with `npm run dev` and Docker Compose frontend container, confirming identical request-id capture and telemetry behavior.
