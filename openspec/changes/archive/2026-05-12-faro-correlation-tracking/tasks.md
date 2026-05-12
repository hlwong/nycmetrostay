## 1. Shared X-Request-Id Infrastructure

- [x] 1.1 Create `src/api/request-id.ts` with `generateRequestId()` helper using `crypto.randomUUID()` (UUIDv4)
- [x] 1.2 Add `crypto.randomUUID()` polyfill to `src/setupTests.ts` — jsdom does not implement `crypto.randomUUID()`, tests will fail without it
- [x] 1.3 Update `fetchJSON` in `src/api/client.ts` to generate UUID at call start and attach `X-Request-Id` header
- [x] 1.4 Expose generated correlation ID from `fetchJSON` so callers can use it in telemetry (add `RequestContext` return wrapper with `{ data, requestId }` — affects internal call sites only since `fetchJSON` is private to `client.ts`)
- [x] 1.5 Update `refreshApartment` raw `fetch()` call to include `X-Request-Id` header
- [x] 1.6 Update `refreshBatch` raw `fetch()` call to include `X-Request-Id` header
- [x] 1.7 Thread correlation ID through `pollForCompletion` — reuse the same ID from the initiating refresh call
- [x] 1.8 Update `saveApartmentWithResult` to expose `requestId` alongside `apartment` and `source`
- [x] 1.9 Update `loadApartments` to expose `requestId` alongside result

## 2. Faro Instance Exposure

- [x] 2.1 Update `initFaro()` in `src/observability/faro.config.ts` to return `Faro | undefined` instead of `void`
- [x] 2.2 Export `FaroInstance` type alias for consumer use: `ReturnType<typeof initializeFaro>`
- [x] 2.3 Add null-safety guard: when `VITE_FARO_ENABLED=false`, `initFaro()` returns `undefined`
- [x] 2.4 Update `main.tsx` to capture and pass the Faro instance (or store in context)

## 3. Telemetry Migration: App.tsx

- [x] 3.1 Accept Faro instance in App component (prop or context), gate pushEvent behind null check
- [x] 3.2 For UI-only telemetry call sites (no associated API call), generate a fresh `requestId` via `generateRequestId()` at the call site and pass to pushEvent
- [x] 3.3 Migrate `viewport_search` telemetry (3 call sites, lines 133, 145, 156) to `faro.api.pushEvent("flow_event", ...)` with requestId
- [x] 3.4 Migrate `apartment_focus_changed` telemetry (line 207) to pushEvent with requestId
- [x] 3.5 Migrate `compare_set_changed` telemetry (line 223) to pushEvent with requestId
- [x] 3.6 Migrate `compare_mode_entered` / `compare_mode_exited` telemetry (line 234) to pushEvent with requestId
- [x] 3.7 Migrate `compare_set_removed` telemetry (line 551) to pushEvent with requestId

## 4. Telemetry Migration: ErrorBoundary

- [x] 4.1 Accept Faro instance in ErrorBoundary component
- [x] 4.2 Migrate `runtime_error` telemetry (line 25) to `faro.api.pushEvent("flow_event", ...)` preserving existing payload shape: `{ flow_name: "runtime_error", outcome: "error", error_message, component_stack, request_id }`

## 5. Telemetry Migration: useWorkspaceFilters

- [x] 5.1 Accept Faro instance in hook (via parameter or context)
- [x] 5.2 Migrate `apartment_load_fallback` telemetry (line 320) to pushEvent with requestId
- [x] 5.3 Migrate `apartment_load_failed` telemetry (line 340) to pushEvent with requestId
- [x] 5.4 Migrate `apartment_save_fallback` telemetry (line 497) to pushEvent with requestId
- [x] 5.5 Migrate `apartment_save_failed` telemetry (line 511) to pushEvent with requestId

## 6. sendTelemetry Deprecation

- [x] 6.1 Mark `sendTelemetry` function in `src/api/client.ts` with `@deprecated` JSDoc
- [x] 6.2 Add `console.warn` in dev mode (`import.meta.env.DEV`) when `sendTelemetry` is called, directing developers to use `faro.api.pushEvent`
- [x] 6.3 Confirm `POST /api/telemetry` endpoint remains functional (backend — no changes)

## 7. Test Updates

- [x] 7.1 Update `src/setupTests.ts`: replace `sendTelemetry` mock with mock Faro instance providing `faro.api.pushEvent = vi.fn()`
- [x] 7.2 Update `src/api/client.test.ts`: verify `X-Request-Id` header is present on all fetch calls, verify UUID format
- [x] 7.3 Update `src/App.test.tsx`: update telemetry assertions from `sendTelemetry` to `faro.api.pushEvent`, verify requestId field
- [x] 7.4 Update `src/components/ErrorBoundary.test.tsx`: update mock from `sendTelemetry` to `faro.api.pushEvent`
- [x] 7.5 Update `src/hooks/useWorkspaceFilters.hook.test.ts`: update mock and assertions for pushEvent
- [x] 7.6 Verify all 17 test files pass: `npm run test -- --run`

## 8. Backend Verification

- [x] 8.1 Verify `withLogging` middleware (server.go:76) already reads `X-Request-Id` from request header before generating — no code change needed
- [x] 8.2 Run backend tests: `cd backend && go test ./...` — all should pass unchanged

## 9. Integration Verification

- [x] 9.1 Start Docker stack: `docker compose up -d` and verify frontend loads with Faro initialized
- [x] 9.2 Check browser Network tab: all API requests include `X-Request-Id` header with UUID format
- [x] 9.3 Check browser Network tab: Faro `/collect` requests include `pushEvent` with `request_id` field
- [x] 9.4 Trigger an error boundary (e.g., force render error) and verify `pushEvent` fires with error context
- [x] 9.5 Verify Alloy → Loki pipeline: `pushEvent` events appear in Loki with `request_id` and `session_id`
