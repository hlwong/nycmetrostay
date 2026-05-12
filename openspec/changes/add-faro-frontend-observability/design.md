## Context

The existing observability stack captures backend metrics (Prometheus), container logs (Alloy → Loki), and frontend flow-level telemetry (POST /api/telemetry). However, the frontend lacks browser-native observability signals — Web Vitals, uncaught errors with stack traces, console breadcrumbs, and navigation timing — that are essential for debugging real-user issues.

Grafana Faro Web SDK is a first-party Grafana library built on OpenTelemetry that captures these signals automatically. It integrates natively with Alloy via the `faro.receiver` component, and routes telemetry to Loki (logs) and Prometheus (metrics) — both already running in the stack.

This change adds Faro as a **parallel, additive** observability path. The existing `/api/telemetry` path is untouched.

## Goals / Non-Goals

**Goals:**
- Capture Web Vitals (LCP, FCP, CLS, INP, TTFB) from real browser sessions and expose them as Prometheus metrics
- Capture uncaught errors and unhandled promise rejections with full stack traces, routed to Loki
- Capture console breadcrumbs as error context, routed to Loki
- Capture navigation timing as spans
- Integrate into the existing Alloy → Loki/Prometheus pipeline without new infrastructure services
- Gracefully degrade when Alloy is unreachable (local dev mode without Docker)

**Non-Goals:**
- Distributed tracing (no Tempo in stack; traces can be added later)
- Replacing the existing `/api/telemetry` path — Faro is additive
- Grafana Cloud Frontend Observability (stays local-first)
- Session replay or user behavior analytics
- Custom metrics beyond what Faro captures automatically (can be added later via Faro's `faro.api.pushMeasurement`)

## Decisions

### Decision 1: Use `faro.receiver` in Alloy (not `otelcol.receiver.faro`)

**Choice**: `faro.receiver` component over the newer experimental `otelcol.receiver.faro`.

**Rationale**: `otelcol.receiver.faro` is marked EXPERIMENTAL and requires `stability.level = experimental` in Alloy config. `faro.receiver` is the mature, documented path used in official Faro quick-starts. It accepts Faro-format telemetry at an HTTP endpoint and forwards logs directly to Loki and metrics to Prometheus. If Grafana eventually deprecates `faro.receiver`, migration to `otelcol.receiver.faro` is a config-only change.

**Alternatives considered**:
- `otelcol.receiver.faro` — rejected due to experimental status; adds risk of breaking changes
- Generic `otelcol.receiver.otlp` + Faro OTLP export — Faro's native format is richer than raw OTLP; using the Faro receiver preserves Faro-specific metadata (app name, version, environment, session)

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

**Choice**: Configure Faro with `pause: false` (default) but set `ignoreUrls: []` — let it attempt transport. On transport failure, it retries with exponential backoff and eventually drops events. No user-visible impact.

**Rationale**: This matches the existing telemetry pattern (telemetry send failures are silent). Faro's internal retry/backoff handles temporary Alloy unavailability. In local dev mode without Docker, Alloy simply isn't there — Faro will attempt connection, fail, and stop trying. No console spam beyond an initial connection warning.

**Alternatives considered**:
- Conditionally disable Faro based on environment — adds complexity; Faro's graceful failure handles this naturally
- Use a Vite env var to toggle — unnecessary; Faro's built-in retry/drop behavior is sufficient

### Decision 5: Faro instrumentations to enable

**Choice**: Enable the built-in instrumentations: `errors`, `webVitals`, `console`, `session`, and `performance` (navigation timing). Do NOT enable `clicks` or `keyboard` instrumentations.

**Rationale**: Matches the existing spec requirement that interaction telemetry stays operational, not analytical. Errors, Web Vitals, console breadcrumbs, and navigation timing are universally useful for debugging. Click/keyboard tracking would generate high-cardinality noise that conflicts with the "no broad behavior tracking" principle.

### Decision 6: Faro packages — core + React, skip tracing

**Choice**: Install `@grafana/faro-web-sdk` and `@grafana/faro-react`. Skip `@grafana/faro-web-tracing`.

**Rationale**: `@grafana/faro-react` provides React-specific features (error boundary integration, React component instrumentation). `@grafana/faro-web-tracing` requires a Tempo or OTLP-compatible trace backend, which isn't in the stack. Can be added later if Tempo is introduced.

## Risks / Trade-offs

- **[Bundle size]** Faro core + React package adds roughly 30–35KB gzipped to the frontend bundle → Mitigation: Faro is loaded once at app root; tree-shaking unused instrumentations; bundle size is comparable to a single chart component
- **[Experimental Alloy component risk]** If we went with `otelcol.receiver.faro` there'd be breaking change risk → Mitigation: We chose `faro.receiver` which is stable
- **[Local dev noise]** In local Vite dev without Docker, Faro will log a connection failure on startup → Mitigation: This is a single console warning, not spam; Faro's backoff prevents retry storms
- **[Duplicate error signals]** Uncaught errors will appear in both Faro (Loki) and existing telemetry (backend logs) → Mitigation: This is intentional — Faro captures the full stack trace and browser context that backend telemetry can't; the two paths serve different debugging use cases

## Open Questions

1. **Should Faro be enabled in Playwright E2E tests?** → Probably not — test runs would generate noise in metrics. A Vite env var (`VITE_FARO_ENABLED`) could gate initialization, defaulting to `true` in dev/prod, `false` in test. Decision deferred to implementation.
