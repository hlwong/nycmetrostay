# Go Idiomatic Audit: Findings

Severity key: **critical** (breaks Go semantics), **should** (community convention), **could** (stylistic improvement)

---

## Finding Template

```markdown
### [severity] Finding title

- **File**: `path/to/file.go`
- **Lines**: 42-48
- **Dimension**: error-handling / concurrency / package-structure / testing / config / types / documentation / logging / graceful-shutdown / interface-design / dead-code
- **Description**: What the code currently does that is non-idiomatic
- **Recommendation**: Concrete change to fix it
```

---

## Automated Findings

### [should] Backward error return order in Refresh()

- **File**: `backend/internal/integrations/providers.go`
- **Lines**: 137
- **Dimension**: error-handling
- **Description**: `func (c *Clients) Refresh(...) (error, []string)` returns error as the first value instead of the idiomatic last. Callers at `server.go:417` (`_, failedDomains := ...`) and `server.go:439` (`err, _ = ...`) must awkwardly discard or capture the values in non-standard positions.
- **Recommendation**: Swap return order to `([]string, error)` and update both call sites.

### [should] Duplicate requestIDContextKey across 3 files

- **File**: `backend/internal/app/server.go:672`, `backend/internal/data/store.go:43`, `backend/internal/integrations/providers.go:97`
- **Lines**: 672, 43, 97
- **Dimension**: package-structure
- **Description**: The context key constant `requestIDContextKey = "nycmetrostay.request_id"` is defined independently in three separate packages. This creates a maintenance risk if the key value needs to change.
- **Recommendation**: Define in a single shared package (e.g., models or a new internal/requestid package) and import where needed.

### [should] Manual JSON logging instead of structured logger (slog)

- **File**: `backend/internal/app/server.go`
- **Lines**: 84, 161, 757-783
- **Dimension**: logging
- **Description**: Logging is done via `writeJSONLog()` which manually marshals a `logEvent` struct to JSON and writes to `os.Stdout`. Go 1.21+ provides `log/slog` for structured logging with level-based filtering, key-value attributes, and built-in JSON/text handlers. Every log destination in `server.go` uses this manual pattern.
- **Recommendation**: Replace `writeJSONLog` with `slog.Logger`, using `slog.JSONHandler(os.Stdout)` or `slog.NewJSONHandler`. Replace `logEvent` struct calls with `slog.Info()`, `slog.Error()` with key-value pairs.

### [could] Silent error discard in LoadConfig

- **File**: `backend/internal/app/config.go`
- **Lines**: 21
- **Dimension**: error-handling
- **Description**: `wd, _ := os.Getwd()` silently discards the error from `os.Getwd()`. While `Getwd` rarely fails, the error should be handled — at least logged or falling back to a known path.
- **Recommendation**: Check the error and either return it up to the caller or log it with a fallback path: `if err != nil { slog.Warn("failed to get working directory, using default", "error", err); wd = "/default/path" }`.

### [should] Duplicate routing in NewServer vs Handler()

- **File**: `backend/internal/app/server.go`
- **Lines**: 26-54, 616-649
- **Dimension**: dead-code
- **Description**: `Server.Handler()` (line 616) duplicates the entire routing setup from `NewServer()` (line 26). This creates a maintenance burden — every route added to one must be added to the other. Currently called only from tests (`server_test.go:47,70,81`).
- **Recommendation**: Extract shared routing setup into a private method called by both `NewServer()` and `Handler()`, or refactor tests to use the production server instance.

### [could] Brittle migration column-name parsing

- **File**: `backend/internal/data/store.go`
- **Lines**: 191-195
- **Dimension**: types
- **Description**: `execIfMissingColumn` parses the column name from `ALTER TABLE` statements using `strings.Fields(stmt)[5]` — a space-split positional index. This breaks if the SQL syntax changes (e.g., adding IF NOT EXISTS, different quoting).
- **Recommendation**: Use a more robust approach: parse the SQL with `strings.Fields` and find the column name by searching for known pattern positions, or store column names alongside statements.

---

## Manual Deep Review Findings

### Error Handling

### [should] No fmt.Errorf %w wrapping anywhere

- **File**: `backend/` (multiple files)
- **Lines**: 242, 289, 306, 315, 334, 392, 414, 419, 465, 495, 730, 904, 920, 982 (providers.go); 193 (store.go); 572-581 (server.go)
- **Dimension**: error-handling
- **Description**: Every `fmt.Errorf` call in the codebase uses `%s` format verbs or no format at all. None use `%w` to wrap underlying errors. This means callers cannot use `errors.Is()` to unwrap the error chain for sentinel matching. Errors are either created fresh with `errors.New()` or formatted with `fmt.Errorf("msg: %s", err)` which discards the original error chain.
- **Recommendation**: Use `fmt.Errorf("...: %w", err)` wherever an error wraps another error. For example, `fmt.Errorf("partial refresh: %w", err)` instead of `fmt.Errorf("partial refresh: %s", ...)`. Use `errors.New` for standalone sentinels (already done for `ErrNotFound`).

### [should] refreshApartment uses backward return accidentally correctly

- **File**: `backend/internal/app/server.go`
- **Lines**: 439
- **Dimension**: error-handling
- **Description**: `err, _ = s.clients.Refresh(...)` captures the first return as `err` — which IS an error because `Refresh()` has backward return `(error, []string)`. This works by accident. The second value (string slice) is discarded with `_`, but the code on line 440 checks `if err != nil` and on success continues. If the return order is ever fixed, this call site will silently break.
- **Recommendation**: Fix `Refresh()` return order first to `([]string, error)`, then update this call site to `failedDomains, err := s.clients.Refresh(...)`.

### [should] batchRefresh discards partial success errors

- **File**: `backend/internal/app/server.go`
- **Lines**: 417
- **Dimension**: error-handling
- **Description**: `_, failedDomains := s.clients.Refresh(...)` discards the error (first return, which happens to be the error). The `failedDomains` list is captured but the error message from the first return is dropped. The result item can report "partial refresh: domain1, domain2" but the underlying error that caused the partial failure is lost.
- **Recommendation**: After fixing the return order, capture both values properly and include the error reason in the result item message.

### Concurrency

No findings. The codebase has no goroutine usage. `sync.Mutex` is used correctly in `metricRegistry` and `dbMetricRegistry`. The old `refreshInBackground` / unbounded goroutine pattern from the prior review has been refactored out (likely in the `break-up-providers` change).

### Package Structure

### [could] source_url.go and server.go share package without clear cohesion

- **File**: `backend/internal/app/`
- **Lines**: all
- **Dimension**: package-structure
- **Description**: The `app` package contains both HTTP server logic (`server.go`) and listing URL parsing logic (`source_url.go`). While the HTTP handlers use listing URL parsing, the two concerns are different enough to warrant separate packages (e.g., `app/` for server, `internal/listing` for source URL logic).
- **Recommendation**: Extract listing source URL logic into a separate package, e.g., `internal/listing`.

### Config Management

No findings. The `Config` struct is typed, loaded from environment variables, passed via dependency injection, and has no global mutable state. Good idiomatic pattern.

### Testing Conventions

### [could] newTestServer creates a real database and integrations for tests

- **File**: `backend/internal/app/server_test.go`
- **Lines**: 81-110 (estimated)
- **Dimension**: testing
- **Description**: The test helper creates a real SQLite database and integration clients. This makes tests integration-heavy and slower than pure unit tests. The lack of interfaces on `*data.Store` and `*integrations.Clients` forces tests to use real implementations.
- **Recommendation**: Define small interfaces for `Store` and `Clients` (see interface design findings) to enable mocking and faster, more focused unit tests.

### [could] server_test.go does not use t.Cleanup for server resources

- **File**: `backend/internal/app/server_test.go`
- **Lines**: (throughout)
- **Dimension**: testing
- **Description**: The test file creates servers but doesn't clean them up via `t.Cleanup`. While the test servers don't have long-lived resources to leak, establishing the pattern of `t.Cleanup` for all disposable resources is a best practice.
- **Recommendation**: Register cleanup via `t.Cleanup(func() { server.Close() })` in `newTestServer`.

### [should] providers_test.go creates real API clients

- **File**: `backend/internal/integrations/providers_test.go`
- **Lines**: (throughout)
- **Dimension**: testing
- **Description**: The provider tests create real `*Clients` structs with API keys. Without interfaces, tests cannot mock external APIs, making them dependent on network access and real API keys.
- **Recommendation**: Define test interfaces for external API calls to enable mocking.

### Types and Modeling

### [could] Apartment struct has ~45 fields with no composition

- **File**: `backend/internal/models/models.go`
- **Lines**: 73-127
- **Dimension**: types
- **Description**: The `Apartment` struct has ~45 fields covering address, pricing, scoring, timestamps, and computed values. No grouping into sub-structs (e.g., `Address`, `ScoringSummary`, `Timestamps`). While a flat struct works, grouping related fields into sub-structs would improve readability and avoid repetitive "PayloadJSON" suffixes.
- **Recommendation**: Group fields into sub-structs: `Address {Input, Normalized, Lat, Lng}`, `Scoring {SearchFitScore, LocationFit, ApartmentSpecFit, ...}`, `Timestamps {GeocodedAt, CommuteRefreshedAt, ...}`, `Payloads {Geocode, Commute, Subway, POI, ...}`.

### Logging

### [should] main.go uses its own manual JSON logger

- **File**: `backend/main.go`
- **Lines**: 12-18, 33-42
- **Dimension**: logging
- **Description**: `main.go` defines its own `startupLog` struct and `writeStartupLog` function, duplicating the manual JSON logging pattern from `server.go`. No `slog` usage anywhere.
- **Recommendation**: Integrate with `slog` as part of the same logging migration. Use `slog.New(slog.NewJSONHandler(os.Stdout, nil))` in `main`.

### Graceful Shutdown

### [critical] No graceful shutdown — server ignores SIGINT/SIGTERM

- **File**: `backend/main.go`
- **Lines**: 20-34
- **Dimension**: graceful-shutdown
- **Description**: `main()` calls `server.ListenAndServe()` directly without setting up signal handling. When the process receives `SIGINT` or `SIGTERM`, in-flight requests are abruptly terminated and database connections may be corrupted. There is no `signal.NotifyContext`, no `http.Server.Shutdown()`, and no shutdown timeout.
- **Recommendation**: Add `signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)` and call `server.Shutdown(shutdownCtx)` when the context is cancelled. Use `context.WithTimeout` for a bounded shutdown (e.g., 30 seconds).

### [critical] No shutdown timeout

- **File**: `backend/main.go`
- **Lines**: 20-34
- **Dimension**: graceful-shutdown
- **Description**: Even if shutdown were added, there is no timeout context to bound how long to wait for in-flight requests to complete. A misbehaving handler could delay shutdown indefinitely.
- **Recommendation**: Use `context.WithTimeout(context.Background(), 30*time.Second)` when calling `server.Shutdown()`.

### Interface Design

### [should] No interfaces defined for testability

- **File**: `backend/` (all packages)
- **Lines**: all
- **Dimension**: interface-design
- **Description**: The codebase uses concrete structs throughout: `*data.Store`, `*integrations.Clients`, `*models.Apartment`. No interfaces are defined anywhere. This means:
  - Tests must create real SQLite databases and real API clients
  - There is no seam for mocking or substituting implementations
  - Following "accept interfaces, return structs" would improve testability
- **Recommendation**: Define small, consumption-site interfaces:
  - `type ApartmentStore interface { GetApartment(context.Context, int64) (*models.Apartment, error); SaveApartment(...); ListApartments(...); ... }` in the `app` or `data` package
  - `type RefreshClient interface { Refresh(context.Context, ...) ([]string, error); ... }` in the `app` or `integrations` package
  - Pass these interfaces to `NewServer` and `handle*` methods

### [should] interfaces would have more than 5 methods if extracted

- **File**: `backend/internal/app/server.go`
- **Lines**: all handlers
- **Dimension**: interface-design
- **Description**: The `*data.Store` usage spans ~12 methods (GetApartment, SaveApartment, CreateApartment, ListApartments, GetScoring, SaveScoring, GetMapData). This means the extracted `ApartmentStore` interface would have >5 methods. This should be split into role-focused interfaces: `ApartmentReader`, `ApartmentWriter`, `ScoringReader`, `ScoringWriter`.
- **Recommendation**: Split the store interface into multiple small, role-focused interfaces (1-3 methods each).
