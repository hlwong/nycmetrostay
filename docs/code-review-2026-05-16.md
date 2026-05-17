# Code Review: NYCMetroStay-e2e — 2026-05-16

**Scope:** Full backend (Go) + frontend (React/TypeScript) idiomatic code assessment.

---

## Backend (Go) — Rating: 7.5/10

### Strengths (idiomatic Go)

1. **Package structure is clean.** `internal/app`, `internal/models`, `internal/data`, `internal/integrations`, `internal/scoring` follows the standard Go layout pattern. Good separation of concerns.
2. **Stdlib HTTP server.** No frameworks (no Gin/Echo). Uses `http.NewServeMux()` with method+path patterns — idiomatic Go 1.22+. Clean, minimal.
3. **Context propagation.** All DB calls and provider calls accept `context.Context`. Good cancellation support for async refresh goroutines.
4. **SQLite with WAL + busy_timeout.** Correct configuration for concurrent reads. Migration strategy (inline DDL with `execIfMissingColumn`) is pragmatic for a single-user app.
5. **Scoring is pure functions.** `scoring.Apply()` takes an `*Apartment` and `Scoring` prefs, mutates the apartment. No hidden state. Well-tested.
6. **Integration tests.** `store_test.go` is thorough — covers CRUD round-trips, edge cases, migration idempotency, helper function correctness. Good test helper functions (`newTestStore`, `assertEqual`, etc.).
7. **`go vet` clean, all tests pass.** Good signal.

### Weaknesses & non-idiomatic patterns

1. **`main.go` is 58 lines of JSON logging.** The `startupLog` struct and `writeStartupLog` are overkill. Idiomatically, just `log.Printf()`.
2. **`Server.Handler()` duplicates `NewServer` routing.** Lines 410-430 in `server.go` repeat the exact same route table already in `NewServer()`. Dead code — never called. DRY violation.
3. **`os.Stdout.Write(append(encoded, '\n'))`** — The `append` trick to avoid allocation is clever but non-idiomatic. Most Go codebases use `fmt.Fprintf(os.Stdout, "%s\n", encoded)` or `log.Printf()`. Micro-optimization that hurts readability.
4. **`requestIDContextKey` duplicated** across `app/server.go`, `data/store.go`, and `integrations/providers.go`. Should be a shared constant in a common package.
5. **`jsonResponse()` uses `models.APIResponse[any]{Data: value}`** — Generic wrapper with `any` type parameter is redundant. Could just use `any` directly. API envelope pattern is correct but adds complexity for a single-user app.
6. **Goroutine management in `refreshInBackground()` is unbounded.** `handleRefreshBatch()` spawns N goroutines with no semaphore. If the user batch-refreshes 50 apartments, that's 50 concurrent HTTP calls. Should use a worker pool or semaphore.
7. **Error handling in `Refresh()`** returns `(error, []string)` — backwards from Go convention (error last). Should be `([]string, error)` to match "error last" convention.
8. **Migrations are fragile.** `execIfMissingColumn` parses column name from ALTER TABLE by splitting on spaces and taking index 5. Brittle — if SQL changes slightly, it breaks. A proper migration framework (golang-migrate, goose) or versioned migration table would be more robust.
9. **`models.go` is 300+ lines of flat struct definitions.** No grouping by domain, no comments on individual fields. `Apartment` struct is huge (~70 fields). Consider splitting into smaller structs with composition (e.g., `ApartmentScore`, `ApartmentRefreshState`, `ApartmentMetadata`).
10. **No structured logging.** Everything goes to `os.Stdout` as JSON lines manually. Should use `slog` (Go 1.21+) for proper structured logging with context.

---

## Frontend (React/TypeScript) — Rating: 7/10

### Strengths

1. **Type safety.** TypeScript types mirror Go models closely. `types/index.ts` is comprehensive. API client is properly typed with `RequestContext<T>` pattern.
2. **Custom hooks.** `useWorkspaceFilters` is a well-designed compound hook — state, derived data, and actions in one return. Good pattern.
3. **API client abstraction.** `client.ts` has clean `fetchJSON<T>` base layer with envelope unwrapping, fallback handling, and proper error classification. Good separation of API from business logic.
4. **shadcn/ui components.** Using component registry correctly. UI primitives well-adopted from ecosystem.
5. **Test coverage.** 18 test files — covers hooks, API client, components, utilities. Good signal of test-driven development.
6. **Offline fallback.** Demo data fallback pattern (`loadApartments` falls back to localStorage) shows good UX thinking.
7. **Polling with AbortSignal.** `pollForCompletion` respects component lifecycle — properly cleans up on unmount.

### Weaknesses & non-idiomatic patterns

1. **`App.tsx` is a god component.** 450+ lines of state management, handlers, and JSX. Should be split into smaller hooks (`useApartmentSelection`, `useCompareMode`, `useMapControls`) and presentational components.
2. **Inline callbacks everywhere.** `onCompareAdd`, `onCompareRemove`, etc. defined inline in JSX create new functions on every render. Should be `useCallback`-wrapped or extracted.
3. **`useMemo` with `Math.max(...spread)`** has V8 argument limit (~65K). Will crash with large datasets. Should use `reduce()` or a loop.
4. **Duplicate layout logic.** Narrow vs wide layout renders two almost identical component trees with only minor differences. Should be a single component with conditional prop values.
5. **`useWorkspaceFilters` mixes concerns.** Handles API calls, localStorage persistence, filter logic, AND apartment CRUD. Should be split into `useApartments`, `useFilters`, and `useDerivedData`.
6. **`biome-ignore lint/correctness/useExhaustiveDependencies`** suppression on mount-only effect. Fragile — should use `useMount` custom hook or `useEffectEvent` pattern.
7. **`queueMicrotask(() => setShowPOIZone(true))`** — Using `queueMicrotask` for state updates races with React's render cycle. Should use `useLayoutEffect` or regular state updates.
8. **`apartments.reduce<React.ReactNode[]>`** for rendering markers — building React elements in `reduce` is less idiomatic than `map`. Creates new arrays on every render. Should memoize or use `React.memo`.
9. **`classifyFetchError` throws `never` type** but actually creates object literal. TypeScript might complain about object throw.
10. **Telemetry sprawl.** `pushFlowEvent` called in ~15+ places throughout `App.tsx` with repetitive payload construction. Should be a custom hook (`useFlowTracking`) that wraps handlers.
11. **CSS-in-JS via Tailwind + `as CSSProperties`** — Type assertion bypasses type safety. Should define CSS variables properly.
12. **Hardcoded magic numbers.** `poiRadiusTier` tiers (400, 800, 1600), category caps (10), etc. should be named constants.

---

## Priority Matrix

| Priority | Area     | Issue                                                                              |
| -------- | -------- | ---------------------------------------------------------------------------------- |
| P0       | Backend  | Fix `Refresh()` return value order (`[]string, error`) and add goroutine semaphore |
| P0       | Frontend | Extract `App.tsx` into smaller hooks/components                                    |
| P1       | Backend  | Consolidate duplicate `requestIDContextKey` constants; use `slog`                  |
| P1       | Frontend | Extract `useWorkspaceFilters` into focused hooks                                   |
| P1       | Frontend | Fix `Math.max(...spread)` with `reduce()`                                          |
| P2       | Backend  | Proper migration framework or version table                                        |
| P2       | Frontend | Memoize inline callbacks and reduce array allocations                              |

---

## Verdict

The codebase is production-quality for its domain (single-user apartment search tool). Both sides show good engineering fundamentals — the main issues are around scale and maintainability rather than correctness.

**Backend:** Solid core, idiomatic in many places, but some accumulated complexity and missed opportunities for cleaner patterns.

**Frontend:** Well-typed, good test coverage, but `App.tsx` is a maintenance risk and several patterns could be cleaner.
