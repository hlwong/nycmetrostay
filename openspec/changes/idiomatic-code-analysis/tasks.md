## 1. Setup audit infrastructure

- [ ] 1.1 Create `checklists/go-idioms.md` — structured checklist of Go idiomatic patterns organized by dimension: error handling, concurrency, package structure, testing, config, types, documentation, logging, graceful shutdown, interface design, dead code
- [ ] 1.2 Create `checklists/react-idioms.md` — structured checklist of React/TypeScript idiomatic patterns organized by dimension: component composition, rendering, state management, TypeScript strictness, error boundaries, accessibility, dead code, context API, side effect cleanup
- [ ] 1.3 Create `findings/` directory with `go-findings.md` and `react-findings.md` templates with severity legend and structured entry format

## 2. Go automated scan

- [ ] 2.1 Run golangci-lint (if available) or `go vet ./...` with all analyzers enabled on `backend/` — capture all warnings/errors
- [ ] 2.2 Scan all `.go` files for known non-idiomatic patterns from prior code review: backward error return order, duplicate context keys, unbounded goroutines, manual JSON logging, brittle migration parsing, dead code (Server.Handler(), unused symbols)
- [ ] 2.3 Record automated findings in `findings/go-findings.md` with severity, file, line, and checklist dimension reference

## 3. Go manual deep review

- [ ] 3.1 Audit error handling: verify every function returns error as last value, errors are wrapped with `%w` for sentinel matching, no silent discard without comment
- [ ] 3.2 Audit concurrency (static review): verify all goroutines receive context or bounded lifetime, shared state is mutex-protected. Note: this is a static code review of goroutine patterns — runtime race detection with `-race` is out of scope for this idiomatic audit.
- [ ] 3.3 Audit package structure: verify package cohesion, no circular imports, no `util`/`common` dumping grounds, descriptive names
- [ ] 3.4 Audit config management: verify typed config struct, no global mutable state, proper env/flag defaults
- [ ] 3.5 Audit testing conventions: verify table-driven tests, `t.Parallel()` usage, `t.Cleanup()` for resources, meaningful assertion messages
- [ ] 3.6 Audit types and modeling: verify `Apartment` struct composition opportunities, sentinel value usage, proper JSON tags
- [ ] 3.7 Audit logging idioms: verify use of `log/slog` (or equivalent structured logger) versus manual `json.Marshal` + `os.Stdout.Write`, appropriate log levels for errors
- [ ] 3.8 Audit graceful shutdown: verify `main.go` handles `SIGINT`/`SIGTERM` via `signal.NotifyContext`, drains active connections with a bounded timeout before exit
- [ ] 3.9 Audit interface design: verify interfaces defined at consumption site (not implementation), small (1-3 methods), follow "accept interfaces, return structs"
- [ ] 3.10 Record manual findings in `findings/go-findings.md` with severity, file, line range, checklist dimension, and concrete fix recommendation

## 4. React automated scan

- [ ] 4.1 Run Biome lint on `frontend-v2/src/` with all rules enabled — capture all warnings/errors
- [ ] 4.2 Run `tsc --noEmit` on `frontend-v2/` — capture all type errors
- [ ] 4.3 Scan all `.ts`/`.tsx` files for known non-idiomatic patterns from prior code review: `Math.max(...spread)`, inline JSX callbacks, `biome-ignore` on exhaustive-deps, `reduce` for React element arrays, telemetry sprawl (16 `sendTelemetry` call sites across 3 files), dead code (section-cards.tsx, FilterPopover.tsx), `useWorkspaceFilters.ts` at 557 lines mixing CRUD + filters + localStorage
- [ ] 4.4 Locate all `any` type usages across `frontend-v2/src/` — catalog each with justification check
- [ ] 4.5 Record automated findings in `findings/react-findings.md` with severity, file, line, and checklist dimension reference

## 5. React manual deep review

- [ ] 5.1 Audit component composition: identify god components (>250 lines as heuristic), check for hook extraction opportunities, verify composition over inheritance
- [ ] 5.2 Audit rendering patterns: check key prop stability in lists, `useMemo`/`useCallback` usage appropriateness, avoid inline callbacks in JSX, check for `Math.max(...spread)` with unbounded arrays
- [ ] 5.3 Audit state management: verify state colocation, no derived state in `useState`, complete `useEffect` dependencies, no stale closure pitfalls
- [ ] 5.4 Audit TypeScript strictness: check for `any` usage with missing biome-ignore justification, discriminated union opportunities, generic constraint quality, use of `satisfies` operator
- [ ] 5.5 Audit error handling and boundaries: verify error boundary placement at feature subtree levels, async error user feedback (toast/inline), proper try/catch on async operations. Flag telemetry `.catch(() => {})` fire-and-forget if undocumented.
- [ ] 5.6a Audit accessibility — semantic HTML: check for landmarks (`<main>`, `<nav>`, `<aside>`), heading hierarchy, and semantic element usage
- [ ] 5.6b Audit accessibility — keyboard navigation: verify all interactive elements are keyboard-reachable, focus order is logical, focus traps in modals/sheets
- [ ] 5.6c Audit accessibility — ARIA labels and roles: check that non-semantic interactive elements have `role`, `aria-label`, and keyboard handlers
- [ ] 5.6d Audit accessibility — images and media: verify all `<img>` elements have `alt` attributes, icons have `aria-hidden` or accessible labels
- [ ] 5.7 Audit context API usage: verify context provider values are memoized for referential stability, context is not used as a substitute for prop drilling in shallow trees
- [ ] 5.8 Audit side effect cleanup: verify `useEffect` hooks return cleanup functions for subscriptions/intervals/listeners, all `fetch`/API calls inside `useEffect` pass an `AbortSignal`
- [ ] 5.9 Record manual findings in `findings/react-findings.md` with severity, file, line range, checklist dimension, and concrete fix recommendation

## 6. Synthesis and backlog

- [ ] 6.1 Categorize all findings by severity: group into critical / should / could tiers
- [ ] 6.2 Group related findings into thematic task clusters suitable for separate OpenSpec changes (e.g., "fix-go-error-conventions", "extract-app-hooks", "a11y-baseline")
- [ ] 6.3 Rank task clusters by severity × breadth of impact — produce prioritized backlog
- [ ] 6.4 Document prioritized backlog in `findings/backlog.md` as a reference table with cluster name, severity tier, file count, and estimated effort
- [ ] 6.5 Cross-reference findings against existing MuninnDB code review memories — confirm, refine, or supersede prior findings
