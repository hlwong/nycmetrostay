## Context

`server.go` currently contains three layers interleaved:

1. **HTTP plumbing** — CORS, logging middleware, metrics, healthz, request parsing
2. **Request handlers** — `handleCreateApartment`, `handleListApartments`, etc. (~200 lines)
3. **Refresh orchestration** — `refreshInBackground`, `recomputeAll`, `invalidateAddressDerivedData`, `invalidateForPreferenceChanges`, `refreshApartment`, `setRefreshFailed` (~150 lines)

Layer 3 is untestable without standing up HTTP. The handlers call `s.refreshInBackground(...)`, `s.recomputeAll(...)`, `s.invalidate*()` — these are methods on `Server`, which requires an `http.Server` to construct.

## Goals / Non-Goals

**Goals:**

- Extract all refresh lifecycle logic into a `RefreshOrchestrator` struct behind a testable interface
- `Server` composes the orchestrator; handlers delegate via `s.orchestrator.RefreshInBackground(...)`
- Orchestrator is unit-testable with fake `Store` and fake `Clients` (no HTTP, no goroutines in tests)
- `server.go` shrinks from ~600 to ~450 lines

**Non-Goals:**

- No new interface/abstraction for `Store` or `Clients` (they're already concrete types used by the orchestrator)
- No goroutine behavior change — `RefreshInBackground` still spawns goroutines
- No change to logging format or observability
- No frontend changes

## Decisions

### 1. Orchestrator lives in the same `app` package, not a new package

**Decision**: Create `orchestrator.go` in `backend/internal/app/`, defining `RefreshOrchestrator` alongside `Server`.

**Alternatives considered**:

- **New `orchestrator` package**: Would require exporting currently-unexported types (`refreshApartment`, `invalidateAddressDerivedData`). Creates circular dependency risk since the orchestrator needs `models`, `data`, `integrations` — same as `app`. The seam is internal; no external caller needs this package

### 2. Orchestrator owns the logging helper (`writeJSONLog`)

**Decision**: Move `writeJSONLog` and `logEvent` to the orchestrator file. HTTP middleware logging continues using `writeJSONLog`; it can stay in `server.go` or be shared.

**Rationale**: `refreshInBackground` calls `writeJSONLog` ~6 times. The orchestrator should be self-contained for its own logging. Since `writeJSONLog` is a package-level helper (not a method), both `Server` and `Orchestrator` can call the same function.

### 3. No interface abstraction — test with real structs and fake dependencies

**Decision**: `RefreshOrchestrator` stores `*data.Store` and `*integrations.Clients` directly. Tests use a `*data.Store` backed by an in-memory SQLite database (already supported by `modernc.org/sqlite`) and a `*integrations.Clients` constructed with test keys.

**Alternatives considered**:

- **Interface for Store/Clients**: Premature abstraction — one adapter exists (real SQLite), no second adapter needed. The `modernc.org/sqlite` in-memory mode (`:memory:`) provides a real `*data.Store` without filesystem I/O
- **Mock/fake Store**: Would require implementing the full `Store` interface for a few methods. SQLite in-memory is simpler and more realistic

### 4. `recomputeAll` stays in orchestrator despite being called from `handlePutScoring`

**Decision**: `recomputeAll` is an orchestrator operation — it loads apartments, invalidates, re-scores, and saves. The handler delegates to `s.orchestrator.RecomputeAll(ctx, previous, prefs)`.

**Rationale**: `recomputeAll` is not HTTP-specific; it only needs `*data.Store`. Moving it to the orchestrator keeps the handler thin.

## Risks / Trade-offs

- **`RefreshInBackground` uses goroutines** → Tests must verify orchestrator behavior before the goroutine spawns (status set to `pending`, etc.) and verify state after goroutine completion via polling. The goroutine itself can be replaced with a synchronous call in tests by making the spawn mechanism configurable
- **Orchestrator doubles `Server` struct size** → Negligible. `RefreshOrchestrator` is 3 fields (store, clients, config). Server goes from 4 fields to 4 fields (orchestrator replaces direct store/clients if composed that way)
- **Logging function location** → If `writeJSONLog` stays in `server.go`, the orchestrator file needs it. Either move to a shared `logging.go` or keep as package-level in `server.go` and access from `orchestrator.go`. Same package = direct access; no issue

## Migration Plan

1. Create `orchestrator.go` with `RefreshOrchestrator` struct and all moved functions
2. Add `orchestrator` field to `Server` struct
3. Replace `s.refreshInBackground(...)` with `s.orchestrator.RefreshInBackground(...)` in handlers
4. Replace `s.recomputeAll(...)` with `s.orchestrator.RecomputeAll(...)` in `handlePutScoring`
5. Replace `s.refreshApartment(...)` with `s.orchestrator.RefreshApartment(...)` (used in force-refresh path)
6. Remove moved functions from `server.go`
7. `go build ./...` + `go test ./...` + `go vet ./...`
8. No rollback needed — zero behavior change

## Open Questions

None.
