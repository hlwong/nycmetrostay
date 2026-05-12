## Why

The current frontend observability path relies entirely on ad-hoc telemetry events pushed through the backend `/api/telemetry` endpoint. This gives us flow-level success/failure signals but misses browser-native signals — Web Vitals, uncaught errors, and console breadcrumbs — that are essential for debugging real-user issues. Grafana Faro Web SDK provides all of this as a maintained, first-party Grafana library that integrates natively with the existing Alloy → Loki pipeline.

## What Changes

- Add `@grafana/faro-web-sdk` and `@grafana/faro-react` as frontend dependencies
- Initialize Faro at app root with Faro-native format export to the existing Alloy collector
- Capture Web Vitals (LCP, FCP, CLS, INP, TTFB) as structured log measurements
- Capture uncaught errors and unhandled promise rejections automatically
- Capture console breadcrumbs for error context automatically
- Capture navigation timing spans automatically
- Add a `faro.receiver` component to the Alloy config to accept Faro telemetry at `/collect`
- Route Faro logs and measurements to Loki via Alloy (queryable via LogQL and Grafana)
- Existing `/api/telemetry` path remains unchanged — Faro adds a parallel, richer signal

## Capabilities

### New Capabilities

- `faro-web-sdk-integration`: Grafana Faro Web SDK initialization in the frontend, capturing Web Vitals, errors, console logs, and navigation timing automatically, exported to Alloy via Faro-native format

### Modified Capabilities

<!-- No existing spec requirements change. Faro adds a parallel observability path. -->

## Impact

- **Frontend dependencies**: New `@grafana/faro-web-sdk` and `@grafana/faro-react` packages (~55KB gzipped combined)
- **Frontend entry point**: `main.tsx` gains Faro initialization before React render
- **Alloy config**: `observability/alloy/config.alloy` gains `faro.receiver` component with log routing to Loki
- **Docker Compose**: Alloy port mapping adds `12346:12346` for the Faro receiver
- **Frontend env**: New `VITE_FARO_COLLECTOR_URL` env var for mode-agnostic collector URL (default `http://localhost:12346/collect`)
- **Existing telemetry**: `/api/telemetry` and `api-telemetry-wiring` spec are unaffected — Faro is additive
