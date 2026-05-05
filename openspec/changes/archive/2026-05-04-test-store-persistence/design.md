## Context

`backend/internal/data/store.go` (410 lines) is the SQLite persistence layer with zero tests. It handles:
- 2 tables: `apartments` (24 columns) and `preferences` (18 columns)
- 4 migration ALTER TABLE statements for schema evolution
- JSON marshaling/unmarshaling for tags, vendor payloads, and scoring payloads
- 8 nullable timestamp fields parsed in RFC3339 format
- A `scanApartment` function that maps 44 DB columns into a domain model

The existing test conventions in the codebase:
- `server_test.go` uses `t.TempDir()` + `data.Open()` for per-test isolation
- `scoring_test.go` uses `t.Fatalf()` for test failures
- No third-party test libraries — pure Go `testing` package

## Goals / Non-Goals

**Goals:**
- Achieve full coverage of public API methods (Open, Close, SavePreferences, GetPreferences, CreateApartment, SaveApartment, GetApartment, ListApartments)
- Cover `scanApartment` edge cases (JSON unmarshal failures, null time parsing, score reconstruction heuristic)
- Cover pure helper functions (ParseID, boolToInt, intPointerValue)

**Non-Goals:**
- Integration tests with external APIs (that's the `providers_test.go` change)
- HTTP handler tests (already covered in `server_test.go`)
- Schema migration versioning tests (hard to test without versioned schema)
- Performance benchmarks

## Decisions

### Decision 1: Single test file (store_test.go)
All tests live in one file rather than splitting by function.

**Rationale:** The store module is cohesive — all functions operate on the same `Store` struct and share the same DB. Splitting would create unnecessary setup duplication. The existing `scoring_test.go` follows this pattern.

### Decision 2: t.TempDir() for per-test isolation
Each test gets its own temporary SQLite database file.

**Rationale:** This matches the existing convention in `server_test.go:123-128`. It prevents test interdependence and allows parallel test execution with `go test -parallel`.

### Decision 3: Helper functions in test file
`newTestStore()`, `seedFullApartment()`, `assertEqual()` helpers with `t.Helper()`.

**Rationale:** 13 tests with shared setup patterns. The `server_test.go` pattern (`newTestServer`, `seededApartment`) demonstrates this convention.

### Decision 4: Test scanApartment indirectly via GetApartment
Rather than testing `scanApartment` directly (it's unexported), tests exercise it through `GetApartment` and `ListApartments`.

**Rationale:** `scanApartment` is unexported. Testing it indirectly through public APIs is idiomatic Go. The edge cases (JSON failures, null times, score reconstruction) are all observable via `GetApartment` return values.

### Decision 5: Use real SQLite, not mock
Tests use `modernc.org/sqlite` directly, not a mock store.

**Rationale:** The store's behavior IS the SQLite behavior. Mocking would miss real-world concerns like column type affinity, NULL handling, and JSON storage. The `server_test.go` already uses real SQLite.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| Test file grows large (~400-500 lines) | Group tests in `describe`-style `func Test...` blocks with clear separation |
| Migration tests are hard to write directly | Test migrations indirectly: Open a fresh DB, verify expected columns exist |
| `scanApartment` score reconstruction heuristic is subtle | Dedicated test case with controlled DB row values to verify the heuristic |
| `ErrNotFound` is declared but never returned | Document as a known dead-code issue; test is not needed for unused error |
