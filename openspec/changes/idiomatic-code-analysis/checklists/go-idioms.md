# Go Idiomatic Patterns Checklist

Severity key: **critical** (breaks Go semantics), **should** (community convention), **could** (stylistic improvement)

---

## 1. Error Handling

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 1.1 | Error is last return value | Functions returning (value, error) have error last | **critical** |
| 1.2 | Errors wrapped with `%w` | `fmt.Errorf("...: %w", err)` or `errors.Join` preserves chain | **should** |
| 1.3 | No silent error discard | Every error handled, assigned to `_` with comment, or returned | **should** |
| 1.4 | Sentinel errors via `errors.New` / `errors.Is` | Use `errors.Is()` for comparing, not `==` | **should** |
| 1.5 | Custom error types implement `Unwrap()` | Wrappable custom errors expose `Unwrap() error` | **could** |
| 1.6 | `defer` for cleanup | Resources (files, connections) closed via `defer` | **critical** |
| 1.7 | Panic only in truly exceptional cases | `recover()` used in goroutines; panic not used for normal errors | **should** |

## 2. Concurrency

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 2.1 | Goroutines receive context | Every goroutine accepts `context.Context` for cancellation | **should** |
| 2.2 | Bounded goroutine lifetime | Unbounded goroutine spawning flagged; semaphore/channel bounds used | **should** |
| 2.3 | Shared state protected | Mutex/RWMutex/channel guards mutable shared state | **critical** |
| 2.4 | `sync.WaitGroup` for goroutine coordination | `wg.Add()` before goroutine; `wg.Done()` deferred; `wg.Wait()` after | **should** |
| 2.5 | Channel ownership clear | Channels created by sender; close responsibility explicit | **could** |
| 2.6 | `select` with default avoids blocking | Non-blocking channel ops use `select { ... default: }` | **could** |
| 2.7 | No goroutine leaks | Goroutines exit when context cancelled or work completes | **should** |

## 3. Package Structure

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 3.1 | Package names are lowercase single words | No underscores, camelCase, or mixed-case | **should** |
| 3.2 | No `util` / `common` / `helpers` packages | If found, flag for refactoring into domain packages | **should** |
| 3.3 | No circular imports | Package dependency graph is acyclic | **critical** |
| 3.4 | Package cohesion | All symbols in a package serve a single purpose | **should** |
| 3.5 | Internal packages encapsulate unexported code | `internal/` prevents external import | **could** |
| 3.6 | Package-level `init()` avoided | No `init()` functions that cause side effects | **should** |

## 4. Testing

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 4.1 | Table-driven tests for multi-case functions | Tests use `[]struct{...}` with `t.Run()` | **should** |
| 4.2 | `t.Parallel()` used where safe | Independent test cases call `t.Parallel()` | **could** |
| 4.3 | `t.Cleanup()` for resource teardown | Teardown registered via `t.Cleanup()`, not deferred in test | **should** |
| 4.4 | Meaningful assertion messages | `t.Errorf` / `t.Fatalf` includes expected vs actual | **should** |
| 4.5 | Subtest naming is descriptive | `t.Run("case-name", ...)` with hyphen-case or snake_case | **could** |
| 4.6 | Test helpers have `t.Helper()` | Helper functions call `t.Helper()` for accurate stack traces | **should** |
| 4.7 | Golden file / snapshot tests for complex output | Large expected outputs stored in `testdata/` | **could** |

## 5. Configuration

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 5.1 | Config is a typed struct | Typed fields, not `map[string]any` | **should** |
| 5.2 | No global mutable config | Config passed via DI or context, not package-level mutable var | **should** |
| 5.3 | Environment variable defaults | Config populated from env vars or CLI flags | **should** |
| 5.4 | Config validation at startup | Invalid config returns error before serving | **should** |

## 6. Types and Modeling

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 6.1 | Zero-value sentinels used idiomatically | e.g., `float64(0)` = "not set" documented | **could** |
| 6.2 | JSON tags on exported struct fields | Unexported fields not serialized; `json:"name,omitempty"` as needed | **should** |
| 6.3 | Composition over embedding | Structs compose behaviour; embedding used only for is-a relationships | **should** |
| 6.4 | Named return values in exported functions | Named returns documented in godoc; used sparingly | **could** |
| 6.5 | Custom types for domain primitives | e.g., `type Rating int` instead of bare `int` | **could** |

## 7. Documentation

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 7.1 | Exported symbols have godoc | `// PackageName`, `// FunctionName` comments | **should** |
| 7.2 | Godoc sentences are complete | Full sentence ending with period | **could** |
| 7.3 | Deprecated symbols have `// Deprecated:` | `// Deprecated: use X instead` | **should** |
| 7.4 | Package doc comment at top of file | One file per package has package-level doc | **should** |

## 8. Logging

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 8.1 | Structured logger used (slog) | `log/slog` replaces manual `json.Marshal` + `os.Stdout.Write` | **should** |
| 8.2 | Appropriate log levels | `slog.Error` for errors, `slog.Warn` for warnings, `slog.Info` for info | **should** |
| 8.3 | Errors logged as attributes | `slog.Error("msg", "error", err)`, not string interpolation | **should** |
| 8.4 | No `log.Fatal` in library code | `log.Fatal` / `os.Exit` only in `main` | **should** |

## 9. Graceful Shutdown

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 9.1 | Signal handling present | `signal.NotifyContext` handles `SIGINT`/`SIGTERM` | **should** |
| 9.2 | Shutdown drains active connections | `http.Server.Shutdown()` called on context cancellation | **should** |
| 9.3 | Shutdown has bounded timeout | `context.WithTimeout` prevents infinite hang | **should** |
| 9.4 | Cleanup runs on shutdown | Resources (DB connections, file handles) closed in shutdown sequence | **should** |

## 10. Interface Design

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 10.1 | Interfaces defined at consumption site | Interface in package that uses it, not implements it | **should** |
| 10.2 | Small interface (1-3 methods) | Role-focused; >5 methods flagged for splitting | **should** |
| 10.3 | "Accept interfaces, return structs" | Functions accept interface params, return concrete types | **should** |
| 10.4 | Interface naming with `-er` suffix | Single-method interfaces: `Reader`, `Writer`, `Logger` | **should** |

## 11. Dead Code

| # | Check | Pattern | Sev |
|---|-------|---------|-----|
| 11.1 | Unused exported functions | Function defined but never called outside test file | **should** |
| 11.2 | Unused methods | Method on struct never called | **should** |
| 11.3 | Dead code paths in handlers | Functions registered but never routed (e.g., dual `Handler()` method) | **should** |
| 11.4 | Dead code in test files | Unused test helpers after refactoring | **could** |
