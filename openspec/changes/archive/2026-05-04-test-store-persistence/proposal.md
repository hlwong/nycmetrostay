## Why

The backend SQLite persistence layer (`backend/internal/data/store.go`, 410 lines) has zero tests. This is the single point where all data flows through — apartments, preferences, and all JSON payloads. A bug here silently corrupts everything. The existing test conventions in the codebase (in-memory SQLite via `t.TempDir()`, `t.Fatalf()`, `t.Helper()`) provide a clear pattern to follow.

## What Changes

- Add `store_test.go` with ~13 tests covering the full persistence layer
- Tests use `t.TempDir()` for per-test isolation (follows existing convention in `server_test.go`)
- Tests cover: Open/migration, preferences CRUD, apartment CRUD, JSON field round-trips, null timestamp handling, scanApartment edge cases, and pure helper functions
- No new dependencies — uses Go's built-in `testing` package

## Capabilities

### New Capabilities
- `store-persistence`: Test requirements for SQLite CRUD operations, migration behavior, JSON marshaling/unmarshaling, null time handling, and field default logic

### Modified Capabilities

<!-- None — no existing specs to modify -->

## Impact

- New file: `backend/internal/data/store_test.go`
- No changes to production code
- Test runner: `go test ./internal/data/`
