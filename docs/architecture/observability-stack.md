# Observability stack architecture

This document describes the operational observability setup for NYC Metro Stay.
It covers request metrics, structured logs, telemetry ingestion, and the local Docker stack that collects them.

## Scope

- Backend HTTP, DB, and provider metrics
- Structured JSON logs from backend services and containers
- Frontend operational telemetry sent through the backend API
- Frontend browser-native observability (Web Vitals, errors, console breadcrumbs) via Grafana Faro
- Prometheus scraping, Loki log storage, and Alloy log shipping + Faro reception
- Optional Grafana dashboards

## Stack overview

```mermaid
flowchart LR
  FE[Frontend] -->|/api/* + /api/telemetry| BE[Backend]
  FE -->|Faro telemetry| AR[Alloy Faro Receiver]
  BE -->|/metrics| P[Prometheus]
  BE -->|stdout JSON logs| D[Docker logs]
  D --> A[Alloy]
  A --> L[Loki]
  AR --> L
  P --> G[Grafana]
  L --> G
```

## Default services

| Service    | Purpose                                              | Port         |
| ---------- | ---------------------------------------------------- | ------------ |
| Backend    | App API, metrics, telemetry ingest, structured logs  | 8000         |
| Frontend   | Vite UI and API proxy                                | 5173         |
| Prometheus | Metrics scrape and query                             | 9090         |
| Loki       | Log storage and LogQL query endpoint                 | 3100         |
| Alloy      | Docker log shipping into Loki, Faro Web SDK receiver | 12345, 12346 |

Grafana is optional and only starts when the `grafana` compose profile is enabled.

## Observability contract

- Every backend response includes `X-Request-Id`.
- The frontend reuses that request ID when it emits operational telemetry.
- Backend `/metrics` exposes low-cardinality counters and histograms for HTTP, DB, provider, and frontend telemetry activity.
- Backend logs are structured JSON with stable fields so Loki queries stay consistent.
- Container logs continue to appear in `docker compose logs`; Loki is an additional searchable sink, not a replacement.
- Frontend browser-native signals (Web Vitals, uncaught errors, console breadcrumbs, navigation timing) are captured by the Grafana Faro Web SDK and routed to Loki via Alloy's `faro.receiver` on port 12346.
- Faro telemetry arrives as structured logs labeled with `app=nycmetrostay-frontend` and `kind` (error, log, measurement, event).
- Faro is additive — existing `/api/telemetry` path is unaffected.

## Local workflow

- Use direct frontend development for the fastest edit-refresh loop.
- Use Docker Compose when you want the full operational stack running together.
- The observability behavior should stay the same in both modes; only the API proxy target changes.

## Dashboarding

Grafana is intentionally optional so the stack stays lightweight by default.
When enabled, it receives Prometheus and Loki as data sources and can render a starter operational dashboard.
