## Context

Currently, POST /api/apartments/{id}/refresh synchronously calls external APIs (Overpass POIs, Google Directions, geocoding) and blocks the HTTP handler until all complete — up to 47 seconds observed. The frontend awaits this response before updating the UI, creating a "nothing is happening" experience.

## Goals / Non-Goals

**Goals:**

- Refresh endpoint returns immediately (202 Accepted), not after all work completes
- Frontend knows when refresh is done so it can reload data
- Existing refresh logic (domain order, error handling, timestamp updates) unchanged
- Single apartment refresh + batch refresh both async
- Minimal schema change — add one lightweight column
- Ensure SQLite concurrency works safely with background writes

**Non-Goals:**

- WebSocket / SSE push notifications (adds infra complexity; polling is sufficient for this scale)
- Progress indicators (e.g., "2 of 4 domains complete") — just pending/complete
- Canceling in-flight refreshes
- Changing which external APIs are called during refresh

## Decisions

### Decision 1: Polling over SSE/WebSocket

**Chosen: Polling.** Frontend polls GET /api/apartments/{id}/status (lightweight endpoint returning only `{ refresh_status }`) every 2s.

_Alternatives:_

- SSE: Requires persistent connection, Go handler architecture changes, connection management. Overkill for a single boolean per apartment.
- WebSocket: Same complexity, plus Go standard library has no built-in WebSocket support (would need gorilla/websocket).
- Long-polling: Simpler than SSE but still ties up a goroutine; no advantage over simple polling at this scale (< 10 apartments).

### Decision 2: Status column over timestamp comparison

**Chosen: `refresh_status TEXT NOT NULL DEFAULT 'idle'` on apartments table.** Backing Go type: `type RefreshStatus string` with consts `RefreshIdle`, `RefreshPending`, `RefreshCompleted`, `RefreshFailed`.

_Alternatives:_

- Comparing timestamps: `apartment.RefreshedAt > lastKnownRefreshedAt`. Fragile — requires frontend to track "last known" timestamps per apartment, and refreshes that complete without changing any data wouldn't update the timestamp.
- Separate refresh_jobs table: Overkill — only one refresh per apartment at a time makes sense.

### Decision 3: Schema migration via column detection

**Chosen: Check `pragma_table_info` for column existence, then `ALTER TABLE ADD COLUMN` if missing.** Cannot rely on `CREATE TABLE IF NOT EXISTS` — it's a no-op on existing databases. The existing `migrate()` function only creates tables that don't exist.

**Migration pattern:**

```sql
SELECT count(*) FROM pragma_table_info('apartments') WHERE name='refresh_status'
-- if 0:
ALTER TABLE apartments ADD COLUMN refresh_status TEXT NOT NULL DEFAULT 'idle';
UPDATE apartments SET refresh_status = 'idle' WHERE refresh_status IS NULL;
```

### Decision 4: Background goroutine with detached context

**Chosen: Single goroutine per refresh, using `context.Background()` with timeout — NOT `r.Context()`.** The request context is cancelled when the handler returns 202. A detached context with 90s timeout ensures the goroutine can complete external API calls independently.

**Execution order (critical):**

1. Validate apartment exists
2. Set `refresh_status = 'pending'` (must commit before response)
3. Return HTTP 202
4. Spawn goroutine with detached context: `go func() { refresh(ctx, ...) }()`

### Decision 5: Frontend polling with AbortSignal

**Chosen: Poll `GET /api/apartments/{id}/status` (lightweight, returns only `refresh_status`) every `POLL_INTERVAL_MS` (2s) for up to 60s.** The `pollForCompletion` helper accepts an `AbortSignal` tied to component lifecycle — if the component unmounts, polling stops immediately.

Before declaring timeout, one final status check distinguishes `failed` (show error toast) from still `pending` (show warning toast).

### Decision 6: SQLite WAL mode configuration

**Chosen: Enable WAL mode + busy_timeout during `store.Open()`.** Without WAL mode, background goroutine writes will `SQLITE_BUSY` against concurrent polling reads. WAL mode allows concurrent reads + one writer.

```sql
PRAGMA journal_mode=WAL;
PRAGMA busy_timeout=5000;
PRAGMA foreign_keys=ON;
```

Plus `db.SetMaxOpenConns(1)` — single writer, concurrent readers, prevents WAL checkpoint races.

**Note:** `modernc.org/sqlite` defaults to delete journal mode (not WAL). The design previously claimed WAL was "already configured" — this was incorrect.

### Decision 7: Batch refresh strategy

**Chosen: Spawn N goroutines for batch refresh, one per apartment.** Sequential processing would take N × 47s, exceeding the 90s timeout with 2+ apartments. Each goroutine gets its own detached context with 90s timeout. The handler returns 202 after setting all apartments to `pending`.

### Decision 8: Partial refresh handling

**Chosen: Status `completed` includes partial successes.** If Overpass POI fetch times out but geocoding and commute succeed, the apartment is saved with whatever data was refreshed and status is set to `completed`. The `failed` status is reserved for cases where zero domains succeeded or the goroutine panicked.

### Decision 9: Stale pending cleanup on startup

**Chosen: Reset all `refresh_status = 'pending'` to `idle` during server startup.** If the server crashed mid-refresh, apartments would be stuck in `pending` forever. A startup query handles this.

### Decision 10: External API URL configurability + stub-based testing

**Chosen: Make external API base URLs configurable on `Clients`, with `httptest.NewServer` stubs for integration tests.**

Six new fields on `Clients` — one per external domain the providers call:

```go
type Clients struct {
    // ... existing fields ...
    googleMapsBaseURL  string  // default: https://maps.googleapis.com
    overpassBaseURL    string  // default: https://overpass-api.de
    openRouteBaseURL   string  // default: https://api.openrouteservice.org
    osrmBaseURL        string  // default: https://router.project-osrm.org
    nominatimBaseURL   string  // default: https://nominatim.openstreetmap.org
    rentCastBaseURL    string  // default: https://api.rentcast.io
}
```

Google Maps is a single base URL but serves 3 distinct endpoints (FindPlace, Geocode, Directions) — handled naturally by path-based routing in the stub, no additional fields needed.

**Constructor:** Extend `NewClientsWithVendorPolicy` with trailing variadic `baseURLs ...string`. Order: `[mapsURL, overpassURL, orsURL, osrmURL, nominatimURL, rentcastURL]`. Empty strings fall back to production defaults. `NewClients` also accepts the same trailing variadic and passes through to `NewClientsWithVendorPolicy`. Backward-compatible; existing callers pass zero baseURLs and get production defaults.

**Test helper:** `newTestServer(t, baseURLs ...string)` passes stub URLs through to `NewClients`. A separate function `newStubServer(t)` creates `httptest.NewServer` with a handler routing by URL path. The handler supports:

| Path pattern                         | Returns                    | Query params      |
| ------------------------------------ | -------------------------- | ----------------- |
| `/maps/api/place/findplacefromtext*` | `findplace-response.json`  | `?fail=1` → 500   |
| `/maps/api/geocode*`                 | `geocode-response.json`    | `?fail=1` → 500   |
| `/maps/api/directions*`              | `directions-response.json` | `?fail=1` → 500   |
| `/api/interpreter*` (POST)           | `overpass-response.json`   | `?fail=1` → 500   |
| `/v2/directions/foot-walking*`       | `walking-response.json`    | `?fail=1` → 500   |
| `/route/v1/foot/*`                   | `osrm-response.json`       | `?fail=1` → 500   |
| `/v1/properties*`                    | `rentcast-response.json`   | `?fail=1` → 500   |
| `/search*`                           | `nominatim-response.json`  | `?fail=1` → 500   |
| `/delay*`                            | waits N seconds then 200   | `?s=N` (test 7.7) |

**Fixture content:** JSON fixture files live under `backend/internal/app/testdata/fixtures/`. Each must contain the minimum fields that `Clients.Refresh()` unmarshals. Recommended approach: capture a real API response once (via curl or an integration test run with real keys), trim to required fields, and save as the fixture. See `providers.go` struct tags for exact field names.

**Fallback routing:** When a primary provider fails (e.g., ORS → OSRM fallback for walking, Google geocode → Nominatim fallback), both URLs MUST route to the stub. Tests configure all six base URLs to the same stub server. The stub handles path-based routing naturally — no additional infrastructure needed.

**Rationale:** The remaining async-refresh tests (7.4, 7.6, 7.7, 7.9) require observing goroutine completion behavior, which needs at least one external domain to succeed. With empty API keys in test, all domains fail — blocking completion-path tests. Making URLs configurable lets tests point at a local stub server returning canned 200s. The stub approach (`httptest.NewServer`) was chosen over WireMock/Docker (adds infra dependency) and testcontainers-go (adds Go dependency) — zero-dependency, sub-second test startup, same canned JSON fixtures either way.

**Task 7.6 (goroutine panic) exception:** Stubs return well-formed JSON and can't trigger internal panics. This test is deferred to a manual smoke test (see 8.6).

**Task 7.7 (detached context) strategy:** The stub's `/delay?s=N` path introduces a controlled sleep, giving the test a 2-3 second window to assert that the handler returned 202 and status is `pending` (proving the goroutine outlived the HTTP request). On completion, status transitions to `completed`.

_Alternatives:_

- WireMock container: Requires Docker. Same JSON fixtures, more moving parts.
- testcontainers-go: New Go dependency, still requires Docker daemon. Overkill for one stateless sidecar.
- Interface extraction (`RefreshClient`): Idiomatic Go but changes Server struct API. Delaying until multiple clients need mocking.

## Risks / Trade-offs

- **Race condition on concurrent refreshes**: If user triggers refresh twice quickly, two goroutines could write conflicting results.
  → Mitigation: Handler checks `refresh_status` — if already `pending`, return 409 Conflict.

- **Goroutine leak on server shutdown**: If the server shuts down mid-refresh, the goroutine is orphaned and SQLite write may fail.
  → Mitigation: Detached context with 90s timeout; goroutine exits when context expires. Startup cleanup resets stale `pending`. Docker restart handles cleanup.

- **Polling sees intermediate DB state**: Between goroutine writes (POIs inserted, apartment not yet saved), polling reads may see partially updated data.
  → Mitigation: Frontend polls for "not pending" — by the time the goroutine sets `completed`, all writes are committed. Intermediate reads during `pending` are acceptable (no UI update triggered).

- **`refresh_status` becomes stale if goroutine crashes**: If the goroutine panics without updating status, apartment is stuck in `pending`.
  → Mitigation: Deferred recover sets `failed` on panic. Frontend timeout (60s) with final status check. Startup reset clears any remaining `pending`.

- **202 response body format**: The `fetchJSON` client helper expects `{ data: T }` envelope.
  → Mitigation: Backend returns `{ data: { accepted: true } }` on 202. 409 returns `{ data: { accepted: false, conflict: true } }`.
