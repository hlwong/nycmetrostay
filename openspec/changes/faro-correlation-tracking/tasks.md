## 1. Shared X-Request-Id Infrastructure

- [ ] 1.1 Create `src/api/request-id.ts` with `generateRequestId()` helper using `crypto.randomUUID()` (UUIDv4)
- [ ] 1.2 Update `fetchJSON` in `src/api/client.ts` to generate UUID at call start and attach `X-Request-Id` header
- [ ] 1.3 Expose generated correlation ID from `fetchJSON` so callers can use it in telemetry (add `RequestContext` return wrapper with `{ data, requestId }`)
- [ ] 1.4 Update `refreshApartment` raw `fetch()` call to include `X-Request-Id` header
- [ ] 1.5 Update `refreshBatch` raw `fetch()` call to include `X-Request-Id` header
- [ ] 1.6 Thread correlation ID through `pollForCompletion` — reuse the same ID from the initiating refresh call
- [ ] 1.7 Update `saveApartmentWithResult` to expose `requestId` alongside `apartment` and `source`
- [ ] 1.8 Update `loadApartments` to expose `requestId` alongside result

## 2. Faro Instance Exposure

- [ ] 2.1 Update `initFaro()` in `src/observability/faro.config.ts` to return `Faro | undefined` instead of `void`
- [ ] 2.2 Export `FaroInstance` type alias for consumer use: `ReturnType<typeof initializeFaro>`
- [ ] 2.3 Add null-safety guard: when `VITE_FARO_ENABLED=false`, `initFaro()` returns `undefined`
- [ ] 2.4 Update `main.tsx` to capture and pass the Faro instance (or store in context)

## 3. Telemetry Migration: App.tsx

- [ ] 3.1 Accept Faro instance in App component (prop or context), gate pushEvent behind null check
- [ ] 3.2 Migrate `viewport_search` telemetry (3 call sites, lines 133, 145, 156) to `faro.api.pushEvent("flow_event", ...)` with requestId
- [ ] 3.3 Migrate `apartment_focus_changed` telemetry (line 207) to pushEvent with requestId
- [ ] 3.4 Migrate `compare_set_changed` telemetry (line 223) to pushEvent with requestId
- [ ] 3.5 Migrate `compare_mode_entered` / `compare_mode_exited` telemetry (line 234) to pushEvent
- [ ] 3.6 Migrate apartment save/refresh/delete telemetry (lines 533, 551, 588) to pushEvent with correlation ID from the API operation

## 4. Telemetry Migration: ErrorBoundary

- [ ] 4.1 Accept Faro instance in ErrorBoundary component
- [ ] 4.2 Migrate `runtime_error` telemetry (line 25) to `faro.api.pushEvent("flow_event", ...)` with requestId (generate a new UUID since error may occur outside request context)

## 5. Telemetry Migration: useWorkspaceFilters

- [ ] 5.1 Accept Faro instance in hook (via parameter or context)
- [ ] 5.2 Migrate `apartment_load_fallback` telemetry (line 320) to pushEvent with requestId
- [ ] 5.3 Migrate `apartment_load_failed` telemetry (line 340) to pushEvent with requestId
- [ ] 5.4 Migrate `apartment_save_fallback` telemetry (line 497) to pushEvent with requestId
- [ ] 5.5 Migrate `apartment_save_failed` telemetry (line 511) to pushEvent with requestId

## 6. sendTelemetry Deprecation

- [ ] 6.1 Mark `sendTelemetry` function in `src/api/client.ts` with `@deprecated` JSDoc
- [ ] 6.2 Add `console.warn` in dev mode (`import.meta.env.DEV`) when `sendTelemetry` is called, directing developers to use `faro.api.pushEvent`
- [ ] 6.3 Confirm `POST /api/telemetry` endpoint remains functional (backend — no changes)

## 7. Test Updates

- [ ] 7.1 Update `src/setupTests.ts`: replace `sendTelemetry` mock with mock Faro instance providing `faro.api.pushEvent = vi.fn()`
- [ ] 7.2 Update `src/api/client.test.ts`: verify `X-Request-Id` header is present on all fetch calls, verify UUID format
- [ ] 7.3 Update `src/App.test.tsx`: update telemetry assertions from `sendTelemetry` to `faro.api.pushEvent`, verify requestId field
- [ ] 7.4 Update `src/components/ErrorBoundary.test.tsx`: update mock from `sendTelemetry` to `faro.api.pushEvent`
- [ ] 7.5 Update `src/hooks/useWorkspaceFilters.hook.test.ts`: update mock and assertions for pushEvent
- [ ] 7.6 Verify all 17 test files pass: `npm run test -- --run`

## 8. Backend Verification

- [ ] 8.1 Verify `withLogging` middleware (server.go:76) already reads `X-Request-Id` from request header before generating — no code change needed
- [ ] 8.2 Run backend tests: `cd backend && go test ./...` — all should pass unchanged

## 9. Integration Verification

- [ ] 9.1 Start Docker stack: `docker compose up -d` and verify frontend loads with Faro initialized
- [ ] 9.2 Check browser Network tab: all API requests include `X-Request-Id` header with UUID format
- [ ] 9.3 Check browser Network tab: Faro `/collect` requests include `pushEvent` with `request_id` field
- [ ] 9.4 Trigger an error boundary (e.g., force render error) and verify `pushEvent` fires with error context
- [ ] 9.5 Verify Alloy → Loki pipeline: `pushEvent` events appear in Loki with `request_id` and `session_id`
