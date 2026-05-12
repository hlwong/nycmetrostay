## Why

The current frontend observability path relies entirely on ad-hoc telemetry events pushed through the backend `/api/telemetry` endpoint. This gives us flow-level success/failure signals but misses browser-native signals — Web Vitals, uncaught errors, console breadcrumbs, and performance traces — that are essential for debugging real-user issues. Grafana Faro Web SDK provides all of this as a maintained, first-party Grafana library that integrates natively with the existing Alloy → Loki/Prometheus pipeline.

## What Changes

- Add `@grafana/faro-web-sdk` and `@grafana/faro-react` as frontend dependencies
- Initialize Faro at app root with OTLP export to the existing Alloy collector
- Capture Web Vitals (LCP, FCP, CLS, INP, TTFB) automatically
- Capture uncaught errors and unhandled promise rejections automatically
- Capture console breadcrumbs for error context automatically
- Capture navigation timing and user interaction traces automatically
- Add an OTLP HTTP receiver to the Alloy config to accept Faro telemetry
- Route Faro logs to Loki and Faro metrics/traces to Prometheus via Alloy
- Existing `/api/telemetry` path remains unchanged — Faro adds a parallel, richer signal

## Capabilities

### New Capabilities
- `faro-web-sdk-integration`: Grafana Faro Web SDK initialization in the frontend, capturing Web Vitals, errors, console logs, and traces automatically with OTLP export

### Modified Capabilities
<!-- No existing spec requirements change. Faro adds a parallel observability path. -->

## Impact

- **Frontend dependencies**: New `@grafana/faro-web-sdk` and `@grafana/faro-react` packages (~30KB gzipped combined)
- **Frontend entry point**: `main.tsx` gains Faro initialization before React render
- **Alloy config**: `observability/alloy/config.alloy` gains `otelcol.receiver.otlp` and routing rules
- **Docker Compose**: Alloy port mapping adds 4318 (OTLP HTTP) if not already exposed
- **Existing telemetry**: `/api/telemetry` and `api-telemetry-wiring` spec are unaffected — Faro is additive
