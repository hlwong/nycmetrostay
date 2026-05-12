## Why

Phase 1 added Faro for browser-native signals (Web Vitals, errors, console), but flow-level telemetry still uses POST /api/telemetry — a separate path with no correlation to Faro's session data. This creates two parallel observability silos: an error in Faro can't be traced to the API call that triggered it, and a `sendTelemetry` event in Loki is orphaned from all browser context. Phase 2 consolidates everything into Faro by having the frontend generate a correlation ID per logical operation, send it through the API request chain, and attach it to Faro events — making every signal traceable end-to-end.

## What Changes

- Frontend API client (`fetchJSON`) generates a UUID per logical operation via `crypto.randomUUID()` and sends it as `X-Request-Id` on every request
- Faro `initFaro()` returns the Faro SDK instance so callers can use `faro.api.pushEvent()` for flow-level events
- All existing `sendTelemetry()` call sites (14 across App.tsx, ErrorBoundary.tsx, and useWorkspaceFilters.ts) are migrated to `faro.api.pushEvent()` with correlation IDs
- Backend `withLogging` middleware reads `X-Request-Id` from request header first, falls back to generating one if absent (no behavioral change — already returns the header)
- `POST /api/telemetry` endpoint remains temporarily for backward compat but is marked deprecated
- `sendTelemetry()` client function becomes a no-op wrapper that emits a deprecation warning

## Capabilities

### New Capabilities

- `faro-correlation-tracking`: Frontend-owned correlation IDs flow from browser through API to Faro events, linking every observable signal to a logical operation and Faro session

### Modified Capabilities

- `faro-web-sdk-integration`: `initFaro()` SHALL return the Faro instance; Faro SHALL accept flow-level `pushEvent` calls with correlation IDs
- `api-telemetry-wiring`: Flow telemetry SHALL emit through Faro instead of POST /api/telemetry; existing `sendTelemetry` call sites SHALL be migrated
- `frontend-api-layer`: `fetchJSON` SHALL generate and send `X-Request-Id` header on all requests

## Impact

- Frontend: `src/api/client.ts` (add UUID generation, X-Request-Id header), `src/observability/faro.config.ts` (return instance), 14 `sendTelemetry()` call sites across `App.tsx` (9 sites), `ErrorBoundary.tsx` (1 site), `useWorkspaceFilters.ts` (4 sites)
- Backend: `server.go` `withLogging` (read header first instead of always generating — minimal change)
- Tests: `client.test.ts` (verify X-Request-Id), `faro.config` tests, affected hook/component tests
- API: `POST /api/telemetry` remains but is no longer the primary path
- No new dependencies
