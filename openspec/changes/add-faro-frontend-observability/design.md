## Context

The existing observability stack captures backend metrics (Prometheus), container logs (Alloy → Loki), and frontend flow-level telemetry (POST /api/telemetry). However, the frontend lacks browser-native observability signals — Web Vitals, uncaught errors with stack traces, console breadcrumbs, and navigation timing — that are essential for debugging real-user issues.

Grafana Faro Web SDK is a first-party Grafana library built on OpenTelemetry that captures these signals automatically. It integrates natively with Alloy via the `faro.receiver` component, and routes telemetry to Loki — already running in the stack.

This change adds Faro as a **parallel, additive** observability path. The existing `/api/telemetry` path is untouched.

## Goals / Non-Goals

**Goals:**

- Capture Web Vitals (LCP, FCP, CLS, INP, TTFB) from real browser sessions as structured log measurements in Loki
- Capture uncaught errors and unhandled promise rejections with full stack traces, routed to Loki
- Capture console breadcrumbs as error context, routed to Loki
- Capture navigation timing as spans
- Integrate into the existing Alloy → Loki pipeline without new infrastructure services
- Gracefully degrade when Alloy is unreachable (local dev mode without Docker)

**Non-Goals:**

- Distributed tracing (no Tempo in stack; traces can be added later)
- Replacing the existing `/api/telemetry` path — Faro is additive in Phase 1
- Consolidating flow-level telemetry (`sendTelemetry` calls) into Faro's `pushEvent` — deferred to a follow-up change (Phase 2)
- Grafana Cloud Frontend Observability (stays local-first)
- Session replay or user behavior analytics
- Custom metrics beyond what Faro captures automatically (can be added later via Faro's `faro.api.pushMeasurement`)

## Decisions

### Decision 1: Use `faro.receiver` in Alloy (not `otelcol.receiver.faro`)

**Choice**: `faro.receiver` component over the newer experimental `otelcol.receiver.faro`.

**Rationale**: `otelcol.receiver.faro` is marked EXPERIMENTAL and requires `stability.level = experimental` in Alloy config. `faro.receiver` is the mature, documented path used in official Faro quick-starts. It accepts Faro-format telemetry at an HTTP endpoint and forwards logs directly to Loki. If Grafana eventually deprecates `faro.receiver`, migration to `otelcol.receiver.faro` is a config-only change.

**Alternatives considered**:

- `otelcol.receiver.faro` — rejected due to experimental status; adds risk of breaking changes
- `otelcol.receiver.faro` with metrics output — Web Vitals as Prometheus metrics requires experimental component AND `--web.enable-remote-write-receiver` on Prometheus; adds infrastructure complexity for marginal gain over Loki-based charting

### Decision 2: Separate Alloy port (12346) for Faro, keep 12345 for internal HTTP

**Choice**: Add `faro.receiver` listening on port `12346` at path `/collect`.

**Rationale**: Alloy's existing port 12345 is for the internal HTTP server (`--server.http.listen-addr`). Adding Faro reception on the same port would require path-based routing complexity. A separate port is cleaner and follows the pattern in Grafana's quick-start docs. The frontend configures `faro.url` to `http://alloy:12346/collect` in Docker mode.

**Alternatives considered**:

- Reuse port 12345 with path prefix — mixing internal server and Faro receiver on the same port is fragile; Alloy's HTTP server and component listeners are separate concerns
- Use port 4318 (standard OTLP) — Faro doesn't speak native OTLP; it speaks Faro format

### Decision 3: Initialize Faro at app root before React render

**Choice**: Wrap `main.tsx` entry point with Faro initialization before `createRoot().render()`.

**Rationale**: Faro must be initialized before any errors can occur or any page load metrics can be captured. Putting it at the entry point ensures the full page lifecycle is observed. The `@grafana/faro-react` package provides `<FaroProvider>` but initializing the core SDK before React render is the recommended pattern for capturing the earliest events.

### Decision 4: Silent degradation when Alloy is unreachable

**Choice**: Configure Faro to attempt transport to the collector. On transport failure, it retries with exponential backoff and eventually drops events. No user-visible impact. Additionally, gate Faro behind a `VITE_FARO_ENABLED` env var (see Decision 7) so Playwright E2E tests can disable it entirely.

**Rationale**: This matches the existing telemetry pattern (telemetry send failures are silent). Faro's internal retry/backoff handles temporary Alloy unavailability. In local dev mode without Docker, Alloy simply isn't there — Faro will attempt connection, fail, and stop trying. No console spam beyond an initial connection warning.

**Alternatives considered**:

- Conditionally disable Faro based on environment — partially adopted: `VITE_FARO_ENABLED` gives an explicit off switch for test environments, but production and dev leave it enabled and rely on Faro's graceful degradation

### Decision 5: Faro instrumentations to enable

**Choice**: Enable the built-in instrumentations: `errors`, `webVitals`, `console`, `session`, and `performance` (navigation timing). Do NOT enable `clicks` or `keyboard` instrumentations.

**Rationale**: Matches the existing spec requirement that interaction telemetry stays operational, not analytical. Errors, Web Vitals, console breadcrumbs, and navigation timing are universally useful for debugging. Click/keyboard tracking would generate high-cardinality noise that conflicts with the "no broad behavior tracking" principle.

### Decision 6: Faro packages — core + React, skip tracing

**Choice**: Install `@grafana/faro-web-sdk` and `@grafana/faro-react`. Skip `@grafana/faro-web-tracing`.

**Rationale**: `@grafana/faro-react` provides React-specific features (error boundary integration, React component instrumentation). `@grafana/faro-web-tracing` requires a Tempo or OTLP-compatible trace backend, which isn't in the stack. Can be added later if Tempo is introduced.

### Decision 7: Collector URL via Vite env var, and Playwright gating

**Choice**: Use `VITE_FARO_COLLECTOR_URL` env var (default `http://localhost:12346/collect`) for the Faro transport URL. Override to `http://alloy:12346/collect` in Docker Compose. Additionally, gate all Faro initialization behind `VITE_FARO_ENABLED` env var (default `true`, set to `false` in Playwright config).

**Rationale**: `VITE_FARO_COLLECTOR_URL` provides explicit, debugable mode detection without runtime hostname checks. `VITE_FARO_ENABLED` prevents E2E test runs from generating telemetry noise. Both follow the existing Vite env var pattern (`import.meta.env`). Playwright config sets `VITE_FARO_ENABLED=false` in its Vite config override.

## Risks / Trade-offs

- **[Bundle size]** Faro core + React package adds roughly 55–60KB gzipped to the frontend bundle → Mitigation: Faro is loaded once at app root; tree-shaking removes unused instrumentations
- **[Local dev noise]** In local Vite dev without Docker, Faro will log a connection failure on startup → Mitigation: This is a single console warning, not spam; Faro's backoff prevents retry storms
- **[Error domain overlap concern]** Rendering errors caught by the existing React error boundary flow through `/api/telemetry`; uncaught browser errors (not in React tree) flow through Faro → Loki. These cover different error domains and do not double-count. The stack trace and browser context from Faro complement the flow-level telemetry from the API path.

## Phase 2 direction (for follow-up change)

The following design decisions are documented here to guide a future change that consolidates flow-level telemetry into Faro. They are NOT implemented in this change.

### Decision 8: Correlation ID ownership — frontend generates, backend accepts (Phase 2)

**Choice**: When flow telemetry moves to Faro in Phase 2, the frontend SHALL generate a UUID per logical operation using `crypto.randomUUID()`, send it as `X-Request-Id` on API requests, and attach it to Faro events via `faro.api.pushEvent()`. The backend SHALL read `X-Request-Id` from the request header if present, falling back to generating one if absent (backward compat).

**Rationale**: The current pattern (backend generates `X-Request-Id` on the response, frontend captures it after the fact) only works because telemetry is sent after the API response. When flow telemetry moves to Faro, events need the correlation ID before the backend responds — the frontend can't know the backend's ID until after the fetch completes. Flipping ownership to the frontend solves this. `crypto.randomUUID()` is available in all modern browsers and generates RFC 9562 UUIDv4.

**Phase 1 behavior (this change)**: Backend continues generating `X-Request-Id` on responses. Frontend continues capturing it for `/api/telemetry` events. No change to the correlation ID flow.

**Alternatives considered**:

- W3C `traceparent` header via `@grafana/faro-web-tracing` — requires the tracing package and a trace backend; overkill for flow-level correlation where a simple UUID suffices
- Continue backend-generated IDs — doesn't work when telemetry is emitted before the API response arrives
