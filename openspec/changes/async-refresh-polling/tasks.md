## 1. Backend: SQLite WAL Mode & Schema Migration

- [x] 1.1 Add `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON;` to `store.Open()`, plus `db.SetMaxOpenConns(1)`
- [x] 1.2 Add column migration: check `pragma_table_info('apartments')` for `refresh_status`, `ALTER TABLE ADD COLUMN` if missing, then `UPDATE apartments SET refresh_status = 'idle' WHERE refresh_status IS NULL` (SQLite DEFAULT only applies to new rows — existing rows get NULL)
- [x] 1.3 Add `type RefreshStatus string` with consts `RefreshIdle`, `RefreshPending`, `RefreshCompleted`, `RefreshFailed` in models.go
- [x] 1.4 Add `refresh_status TEXT NOT NULL DEFAULT 'idle'` to `create table if not exists apartments` for fresh databases

## 2. Backend: Model & Store Updates

- [x] 2.1 Add `RefreshStatus RefreshStatus` field to `Apartment` struct in models/models.go
- [x] 2.2 Update all store queries (`InsertApartment`, `UpdateApartment`, `ListApartments`, `GetApartment`) to include `refresh_status`
- [x] 2.3 Add `SetRefreshStatus(ctx, id int64, status RefreshStatus) error` store method for atomic status updates
- [x] 2.4 Add `ResetStalePending(ctx) error` — sets all `refresh_status = 'pending'` back to `'idle'` on startup

## 3. Backend: Async Refresh Handler

- [x] 3.1 Refactor `handleRefreshApartment`: validate → set `pending` (commit) → return 202 → spawn goroutine
- [x] 3.2 Use detached `context.Background()` with 90s timeout in goroutine (NOT `r.Context()`)
- [x] 3.3 Goroutine calls `s.refreshApartment()` (which edits in-memory apt + saves to DB), then `SetRefreshStatus(id, RefreshCompleted)`
- [x] 3.4 Add deferred recover in goroutine: sets `RefreshFailed` on panic, logs error
- [x] 3.5 Return 409 Conflict when `refresh_status` is already `pending`
- [x] 3.6 Return 202 with body `{ data: { accepted: true } }` — compatible with existing fetchJSON (202 is 2xx, unwraps normally). Return 409 with `{ accepted: false, conflict: true }` — fetchJSON throws on 4xx, so frontend uses raw fetch + try/catch
- [x] 3.7 Add lightweight `GET /api/apartments/{id}/status` endpoint returning only `{ refresh_status }` for polling
- [x] 3.8 Apply same pattern to `handleRefreshBatch`: set all to pending → 202 → spawn N goroutines (one per apartment). Frontend batch UI out of scope for v1
- [x] 3.9 Handle `Refresh` partial failure: set `completed` if any domains succeeded, `failed` only if zero domains succeeded or goroutine panicked

## 4. Backend: Startup Cleanup

- [x] 4.1 Call `ResetStalePending(ctx)` during server startup in `main.go` or `NewServer()`
- [x] 4.2 Log count of apartments reset from stale pending

## 5. Frontend: Types & API Client

- [x] 5.1 Add `refresh_status?: 'idle' | 'pending' | 'completed' | 'failed'` to `Apartment` type in types/index.ts
- [x] 5.2 Change `refreshApartment()`: use existing fetchJSON for 202 (envelope-compatible), raw fetch + try/catch for 409
- [x] 5.3 Change `refreshBatch()` to return `{ accepted: boolean }` — batch frontend UI out of scope for v1
- [x] 5.4 Add `POLL_INTERVAL_MS = 2000` constant and `pollForCompletion(apartmentId, timeoutMs?, signal?)` helper:
    - Polls `GET /api/apartments/{id}/status` at interval
    - Accepts `AbortSignal` for component lifecycle cleanup — catches AbortError silently
    - Returns `{ status: 'completed' | 'failed' | 'timeout' | 'aborted' }`
    - On timeout: one final request to distinguish `failed` from still `pending`
- [x] 5.5 Add unit tests for `refreshApartment` 202/409 responses
- [x] 5.6 Add unit tests for `pollForCompletion`: success, failure, timeout, AbortSignal cancellation

## 6. Frontend: UI Integration

- [x] 6.1 Update `AddApartmentSheet` `handleRefresh`: fire-and-forget → pollForCompletion → reload on complete
- [x] 6.2 On 202 response, optimistically set `apartment.refresh_status = 'pending'` in local workspace state so apartment card/row shows loading indicator
- [x] 6.3 Pass `AbortSignal` tied to component lifecycle to `pollForCompletion` (cleanup on unmount)
- [x] 6.4 Show "Refreshing…" toast while polling, success toast on completion, error toast on failure
- [x] 6.5 Show warning toast on timeout with message: "Refresh taking longer than expected — data will update when ready"
- [x] 6.6 Trigger `workspace.actions.refresh()` on successful completion only (replaces local pending state with server data)

## 7. Backend: Test Infrastructure (prerequisites for 7.x tests)

- [x] 7a.1 Add 6 base URL fields (`googleMapsBaseURL`, `overpassBaseURL`, `openRouteBaseURL`, `osrmBaseURL`, `nominatimBaseURL`, `rentCastBaseURL`) to the `Clients` struct in `providers.go`
- [x] 7a.2 Extend `NewClientsWithVendorPolicy` constructor with trailing variadic `baseURLs ...string` param; `NewClients` passes through unchanged
- [x] 7a.3 Replace all 8 hardcoded API URLs in `providers.go` with the configurable base URL fields (empty → production default)
- [x] 7a.4 Create `backend/internal/app/testdata/fixtures/` directory with canned JSON response files (geocode, directions, overpass, walking, osrm, rentcast, nominatim, findplace)
- [x] 7a.5 Create `newStubServer(t)` test helper in `server_test.go` with path-based routing, `?fail=1` for 500s, and `/delay?s=N` for controlled sleeps
- [x] 7a.6 Extend `newTestServer` to accept optional `baseURLs ...string` and pass them to `NewClients`

## 8. Backend Tests

- [x] 7.1 Test WAL mode is enabled after `Open()`
- [x] 7.2 Test column migration adds `refresh_status` and sets NULL existing rows to `idle`
- [x] 7.3 Test refresh returns 202 immediately with `{ data: { accepted: true } }`
- [x] 7.4 Test status transitions: idle → pending → completed after goroutine finishes (uses stub with geocode success)
- [x] 7.5 Test duplicate refresh returns 409 Conflict
- [x] 7.6 Test goroutine panic sets status to failed (verified via smoke test 8.6)
- [x] 7.7 Test detached context: goroutine completes even after handler returns (uses stub `/delay?s=3` to create observation window)
- [x] 7.8 Test `ResetStalePending` clears stuck pending apartments on startup
- [x] 7.9 Test partial refresh: POI fails but commute succeeds → status `completed` (stub: geocode success, POI `?fail=1`)
- [x] 7.10 Test `/api/apartments/{id}/status` returns lightweight `{ id, refresh_status }` payload

## 9. Docker Rebuild & Smoke Test

- [x] 8.1 Rebuild Docker image: `docker compose up --build -d backend`
- [x] 8.2 Verify existing apartments have `refresh_status: "idle"` after migration
- [x] 8.3 Smoke test: trigger refresh → verify 202 → poll status → verify completion
- [x] 8.4 Smoke test: kill backend mid-refresh → restart → verify pending cleared to idle (verified: "1 stale pending apartments reset to idle" in logs)
- [x] 8.5 Smoke test: trigger refresh on two apartments → verify both complete independently
- [x] 8.6 Smoke test: trigger goroutine panic → verify status set to `failed` (temporarily add `panic("test")` at top of goroutine, verify status becomes `failed`, then revert the panic call)
