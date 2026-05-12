## Why

Apartment refresh (POST /api/apartments/{id}/refresh) currently blocks for up to 47 seconds while calling Overpass, Google Directions, and geocoding APIs synchronously. The frontend waits for the full response before updating the UI, making the app feel broken when external APIs are slow. Background the work and notify the frontend when done.

## What Changes

- POST /api/apartments/{id}/refresh returns 202 Accepted with `{ data: { accepted: true } }` immediately
- POST /api/apartments/refresh (batch) returns 202 Accepted immediately
- Backend processes refresh domains in background goroutines with detached contexts (not r.Context())
- New `GET /api/apartments/{id}/status` lightweight endpoint returning only `{ refresh_status }` for efficient polling
- Add `refresh_status` column to apartments table: `idle` | `pending` | `completed` | `failed`
- Stale `pending` status cleared on server startup
- SQLite configured with WAL journal mode for safe concurrent reads/writes
- Frontend fires refresh (fire-and-forget), shows "Refreshing…" toast, polls `/status` every 2s
- Frontend optimistically sets local apartment state to `pending` so cards show loading indicator
- `pollForCompletion` helper accepts `AbortSignal` for component lifecycle cleanup
- On completion: triggers `workspace.actions.refresh()` to reload data
- On failure: error toast. On timeout: final status check distinguishes `failed` from still `pending`
- Partial refresh (some domains fail) is treated as `completed` — `failed` only when zero domains succeed
- Existing staleness checks and cache invalidation rules unchanged

## Capabilities

### New Capabilities

- `async-apartment-refresh`: Non-blocking apartment refresh with polling-based frontend notification

### Modified Capabilities

- `frontend-api-layer`: refreshApartment() no longer awaits full response; new `pollForCompletion` helper with AbortSignal support

## Impact

- Backend: server.go (handleRefreshApartment, handleRefreshBatch, new GET /status endpoint), store.go (WAL mode, migration, ResetStalePending), models.go (RefreshStatus type), providers.go (6 base URL fields, constructor changes)
- Frontend: api/client.ts (refreshApartment, refreshBatch, new pollForCompletion), AddApartmentSheet.tsx
- API: New `GET /api/apartments/{id}/status` lightweight polling endpoint
- Database: SQLite WAL mode + busy_timeout; ALTER TABLE ADD COLUMN refresh_status with migration
- Types: `refresh_status` on Apartment model (frontend + backend), Go `RefreshStatus` typed constants
- Tests: `server_test.go` (stub server helper, newTestServer URL wiring), `backend/internal/app/testdata/fixtures/` (canned JSON responses)
- No new Go or npm package dependencies
