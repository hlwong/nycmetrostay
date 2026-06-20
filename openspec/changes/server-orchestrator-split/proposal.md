## Why

`server.go` is 600+ lines mixing three concerns: HTTP routing/middleware, request handling, and background refresh orchestration. The refresh goroutine (`refreshInBackground`, ~70 lines), recompute logic (`recomputeAll`), and invalidation helpers (`invalidateAddressDerivedData`, `invalidateForPreferenceChanges`) are untestable without standing up an HTTP server. The deletion test: remove `server.go` and these refresh/orchestration capabilities vanish — they belong behind their own seam.

Extracting a refresh/recompute orchestrator module shrinks `server.go` to pure HTTP plumbing and makes the refresh lifecycle independently testable with a fake `Store`.

## What Changes

- Create a new `backend/internal/app/orchestrator.go` containing a `RefreshOrchestrator` struct
- Move `refreshInBackground`, `recomputeAll`, `invalidateAddressDerivedData`, `invalidateForPreferenceChanges` from `server.go` to the orchestrator (note: `refreshApartment` is dead code with zero callers — remove it)
- Move `setRefreshFailed` to the orchestrator
- `Server` struct composes `RefreshOrchestrator` instead of holding refresh logic inline
- HTTP handlers delegate to `s.orchestrator.RefreshInBackground(...)` and `s.orchestrator.RecomputeAll(...)` instead of calling `s.refreshInBackground(...)`
- Add `server_test.go` coverage for orchestrator with fake store (no HTTP needed)
- Logging functions (`writeJSONLog`, `logEvent`) that are only used by the orchestrator move with it; those used by HTTP stay

## Capabilities

### New Capabilities

- `refresh-orchestrator`: background refresh lifecycle and preference-change recomputation extracted into an independently testable module

### Modified Capabilities

None — no spec-level requirement changes. Refresh behavior, invalidation rules, and recompute semantics remain identical. Only the module boundary moves.

## Impact

- **app/server.go**: remove refresh orchestration (~150 lines), delegate to orchestrator
- **app/orchestrator.go**: new file (~150 lines), `RefreshOrchestrator` struct
- **app/server_test.go**: existing tests unaffected (HTTP handler tests); new orchestrator tests with fake store
- No API change, no database migration, no behavior change
- Dependencies: depends on `data.Store` and `integrations.Clients` (unchanged)
