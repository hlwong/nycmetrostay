## ADDED Requirements

### Requirement: Dead code and unused symbols detected

The system SHALL detect Go symbols (functions, methods, types, variables) that are defined but never referenced in production code, excluding test helpers and `main.go` entry points.

#### Scenario: Unused exported function detected

- **WHEN** an exported function is defined but never called outside its own test file
- **THEN** the finding SHALL be recorded with severity `should` and a recommendation to remove or document the symbol

#### Scenario: Test helpers are excluded

- **WHEN** a function is only called from `*_test.go` files
- **THEN** it SHALL NOT be flagged as dead code if it is a test helper

### Requirement: Go source files audited for idiomatic patterns

The system SHALL audit every `.go` file in the `backend/` directory (excluding `vendor/` and test fixtures) against a defined checklist of idiomatic Go patterns.

#### Scenario: All Go files are covered

- **WHEN** the audit executes
- **THEN** every `.go` file under `backend/internal/` and `backend/main.go` is examined

#### Scenario: Test files are included in audit

- **WHEN** the audit runs
- **THEN** `*_test.go` files are audited for test-specific idioms (table-driven tests, subtests, parallel markers)

### Requirement: Error handling audited against Go conventions

The system SHALL check that errors follow Go conventions: returned as last value, wrapped with `fmt.Errorf("%w", err)` for sentinel matching, and not silently discarded.

#### Scenario: Error returned as last return value

- **WHEN** a function returns both a value and an error
- **THEN** the error MUST be the last return value in the signature

#### Scenario: Errors are wrapped with %w

- **WHEN** an error is wrapped for context
- **THEN** the wrapping MUST use `fmt.Errorf("...: %w", err)` or `errors.Join` to preserve the error chain

#### Scenario: No silent error discard

- **WHEN** a function call returns an error
- **THEN** the error MUST be handled, explicitly assigned to `_` with a comment, or returned

### Requirement: Concurrency safety audited

The system SHALL check for unbounded goroutines, missing context cancellation propagation, and unsafe concurrent access to shared state.

#### Scenario: Goroutines receive context

- **WHEN** a goroutine is spawned
- **THEN** it SHALL receive a `context.Context` for cancellation, or have a bounded lifetime via a semaphore/channel

#### Scenario: Shared mutable state is protected

- **WHEN** multiple goroutines access shared mutable state
- **THEN** the access MUST be protected by `sync.Mutex`, `sync.RWMutex`, or channels

### Requirement: Package structure follows Go conventions

The system SHALL verify that packages are cohesive, have no circular imports, use descriptive names, and avoid `util`/`common` dumping grounds.

#### Scenario: Package names are descriptive

- **WHEN** a package name is examined
- **THEN** it SHALL be a single lowercase word (no underscores, no camelCase) that describes what the package provides

#### Scenario: No util/common dumping grounds

- **WHEN** a package named `util`, `common`, `misc`, or `helpers` is found
- **THEN** it SHALL be flagged for refactoring into domain-named packages

### Requirement: Config management follows Go idioms

The system SHALL verify that configuration is loaded through typed structs with environment variable/flag defaults, not global mutable state.

#### Scenario: Config is a typed struct

- **WHEN** configuration is loaded
- **THEN** it SHALL be stored in a dedicated struct with typed fields, not a `map[string]any`

#### Scenario: No global mutable config

- **WHEN** configuration is accessed
- **THEN** it SHALL be passed via dependency injection or context, not through a package-level mutable variable

### Requirement: Testing convention audit

The system SHALL check that tests use table-driven patterns for multi-case functions, `t.Parallel()` where safe, `t.Cleanup()` for resource teardown, and meaningful assertion messages.

#### Scenario: Table-driven tests for multi-case functions

- **WHEN** a function has multiple distinct input/output cases
- **THEN** the test SHALL use a table-driven pattern (slice of structs with `t.Run`)

#### Scenario: t.Parallel used where safe

- **WHEN** a test case is independent of other cases
- **THEN** it SHALL call `t.Parallel()` for faster execution

### Requirement: Logging follows structured logging idioms

The system SHALL verify that logging uses Go's `log/slog` package (or an equivalent structured logger) rather than manual JSON marshaling to stdout.

#### Scenario: slog is used for structured logging

- **WHEN** log output is produced
- **THEN** it SHALL use `slog.Info()`, `slog.Error()`, or equivalent structured methods, not manual `json.Marshal` + `os.Stdout.Write`

#### Scenario: Log levels are appropriate

- **WHEN** an error condition is logged
- **THEN** it SHALL use `slog.Error()` or `slog.Warn()` with the error as a key-value attribute, not string interpolation

### Requirement: Graceful shutdown follows Go conventions

The system SHALL verify that the server binary handles OS signals (`SIGINT`, `SIGTERM`) for graceful shutdown with context-based draining of in-flight requests.

#### Scenario: Signal handling is present

- **WHEN** the process receives `SIGINT` or `SIGTERM`
- **THEN** it SHALL initiate graceful shutdown via `signal.NotifyContext` or equivalent, draining active connections before exiting

#### Scenario: Shutdown has a timeout

- **WHEN** graceful shutdown is initiated
- **THEN** it SHALL use a bounded timeout (e.g., `context.WithTimeout`) to prevent indefinite hanging

### Requirement: Interface design follows Go consumption-side idiom

The system SHALL check that interfaces are defined at the consumption site (not the implementation site), are small (1-3 methods), and enable testability through mocking.

#### Scenario: Interfaces are defined at consumption site

- **WHEN** an interface is defined
- **THEN** it SHALL be in the package that uses it, not the package that implements it, following "accept interfaces, return structs"

#### Scenario: Interfaces are small

- **WHEN** an interface has more than 5 methods
- **THEN** it SHALL be flagged for potential splitting into smaller, role-focused interfaces

### Requirement: Findings cataloged with severity and references

The system SHALL produce a structured findings catalog with severity (`critical`, `should`, `could`), file path, line range, checklist dimension, and concrete fix recommendation for each finding.

#### Scenario: Each finding has severity

- **WHEN** a finding is recorded
- **THEN** it SHALL include exactly one severity: `critical` (breaks Go semantics), `should` (community convention), or `could` (stylistic improvement)

#### Scenario: Each finding references source location

- **WHEN** a finding is recorded
- **THEN** it SHALL include the file path and line range where the issue occurs

#### Scenario: Each finding includes fix recommendation

- **WHEN** a finding is recorded
- **THEN** it SHALL include a concrete, actionable recommendation for remediation

### Requirement: Prioritized task backlog produced

The system SHALL group related findings into themed task groups, rank them by severity × impact, and produce a prioritized backlog suitable for follow-on OpenSpec changes.

#### Scenario: Findings are grouped by theme

- **WHEN** findings are cataloged
- **THEN** related findings SHALL be grouped under thematic categories (e.g., "error handling", "concurrency", "testing")

#### Scenario: Groups are ranked by priority

- **WHEN** groups are formed
- **THEN** groups containing `critical` findings SHALL appear before `should` and `could` groups
