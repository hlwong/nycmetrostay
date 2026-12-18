# Go Idiomatic Audit Checklist

Each dimension maps to a spec requirement in `specs/go-idiomatic-audit/spec.md`.

## Severity Legend

- **critical**: Breaks Go semantics or causes runtime panics/data corruption
- **should**: Violates community conventions (Effective Go, stdlib patterns)
- **could**: Stylistic improvement, no functional impact

---

## 1. Error Handling

- [ ] **Error as last return value**: Every function returning both value and error has error as LAST return parameter
- [ ] **Error wrapping with %w**: Error wrappings use `fmt.Errorf("...: %w", err)` or `errors.Join` — NOT `%v` or string interpolation
- [ ] **No silent discard**: Every error is handled, returned, or explicitly `_` assigned with comment
- [ ] **Sentinel errors defined**: Package-level `var ErrX = errors.New(...)` for known error conditions, used with `errors.Is`
- [ ] **Custom error types**: When extra context is needed, custom error types implement the `Error()` interface and expose fields
- [ ] **No panic for expected errors**: `panic` is only for truly unrecoverable programmer errors, not domain validation

## 2. Concurrency Safety (Static Review)

- [ ] **Goroutines receive context**: Every `go func()` receives a `context.Context` for cancellation
- [ ] **Bounded goroutine creation**: No unbounded goroutine spawns — semaphore or worker pool for batch operations
- [ ] **Mutex-protected shared state**: Shared mutable state is behind `sync.Mutex` or `sync.RWMutex`
- [ ] **No data race potential**: No concurrent reads/writes to same memory without synchronization (static analysis)
- [ ] **Channel usage**: Channels used for communication, not just as mutex substitutes; proper close semantics
- [ ] **Context propagation through call chain**: Context flows from HTTP handler through service calls to external API calls

## 3. Package Structure

- [ ] **Descriptive package names**: Single lowercase word, no underscores or camelCase
- [ ] **No util/common dumping grounds**: No packages named `util`, `common`, `misc`, `helpers`
- [ ] **Package cohesion**: Functions grouped by domain, not by type
- [ ] **No circular imports**: All import graph is a DAG
- [ ] **Internal layout**: `internal/` packages follow `internal/<domain>/` convention
- [ ] **Test files in same package**: `_test.go` files in same directory as production code

## 4. Config Management

- [ ] **Typed config struct**: Configuration stored in a dedicated struct with typed fields
- [ ] **No global mutable config**: Config passed via dependency injection or context, not package-level var
- [ ] **Environment variable defaults**: Sensible defaults from env vars or flags, not hardcoded
- [ ] **Validation at startup**: Invalid config causes immediate error, not later runtime failure

## 5. Testing Conventions

- [ ] **Table-driven tests**: Multi-case functions tested with table-driven pattern (`[]struct{...}` with `t.Run`)
- [ ] **t.Parallel() usage**: Independent test cases call `t.Parallel()`
- [ ] **t.Cleanup() for resources**: Temporary files, connections, etc. cleaned up via `t.Cleanup()`
- [ ] **Meaningful assertion messages**: Failures include context about what was expected vs actual
- [ ] **Test helper naming**: Helpers named descriptively, take `*testing.T` as first param
- [ ] **Test coverage**: Each exported function has at least one test case

## 6. Types and Modeling

- [ ] **Struct composition**: Large structs broken into embedded sub-structs by domain concern
- [ ] **Sentinel values documented**: `0` meaning "not set" is documented in type definition or constructor
- [ ] **Proper JSON tags**: All JSON fields have `json:"field_name"` tags; optional fields use `omitempty`
- [ ] **No naked types**: `string` for IDs → typed `type ApartmentID int64`
- [ ] **Constructor functions**: Complex types have `NewX(...)` constructors that enforce invariants

## 7. Documentation

- [ ] **Package doc comments**: Every package has a `// Package foo ...` doc comment
- [ ] **Exported symbol docs**: Every exported function, type, constant has a doc comment starting with the symbol name
- [ ] **Complex logic explained**: Non-obvious algorithms or business rules have inline comments
- [ ] **No stale comments**: Comments match current code behavior

## 8. Structured Logging

- [ ] **slog (or equivalent) for all logging**: No manual `json.Marshal` + `os.Stdout.Write` for log output
- [ ] **Log levels appropriate**: `Error`/`Warn` for problems, `Info` for normal operations, `Debug` for development
- [ ] **Structured attributes**: Log context via `slog.String()`, `slog.Int()`, `slog.Duration()` — not string interpolation
- [ ] **Request correlation**: Request IDs propagated through all log calls within a request scope

## 9. Graceful Shutdown

- [ ] **Signal handling**: `signal.NotifyContext` (or equivalent) handles `SIGINT`/`SIGTERM`
- [ ] **Connection draining**: Active HTTP connections allowed to complete before exit
- [ ] **Shutdown timeout**: Bounded timeout prevents indefinite hanging
- [ ] **Resource cleanup**: Database connections, file handles closed on shutdown

## 10. Interface Design

- [ ] **Small interfaces**: Interfaces have 3 or fewer methods for focused roles
- [ ] **Consumption-side definition**: Interface defined in package that uses it, not package that implements it
- [ ] **Accept interfaces, return structs**: Function params are interfaces; return values are concrete types
- [ ] **Interface for testability**: External dependencies abstracted behind interfaces to enable mocking

## 11. Dead Code

- [ ] **Unused exports detected**: Exported symbols never referenced outside their own test file
- [ ] **Unreachable code**: Code paths that can never execute
- [ ] **Unused functions/methods**: Private functions with no callers
- [ ] **Test-only exported helpers**: Documented or moved to `_test.go` if only called from tests
