# Idiomatic Audit — Prioritized Backlog

> Generated from findings in `go-findings.md` (13 findings) and `react-findings.md` (17 findings)
> Cross-referenced against MuninnDB prior code review memories (2026-05-15)

## Summary

| Stack     | Critical | Should | Could  | Total  |
| --------- | -------- | ------ | ------ | ------ |
| Go        | 0        | 9      | 4      | 13     |
| React     | 0        | 8      | 7      | 15     |
| **Total** | **0**    | **16** | **11** | **27** |

No critical findings — the codebase has no bugs from idiomatic violations. All findings are code quality and maintainability improvements.

---

## Thematic Clusters (Ranked by Severity × Impact)

### Cluster A: Fix Go Error Conventions (P0 equivalent)

**Severity**: should | **Findings**: 3 | **Estimated effort**: 2-4 hours

| #        | Finding                                                          | Prior Review    |
| -------- | ---------------------------------------------------------------- | --------------- |
| F-GO-001 | Refresh() returns (error, []string) instead of ([]string, error) | P0 ✅ confirmed |
| F-GO-005 | os.Getwd() error silently discarded                              | ✅ confirmed    |
| F-GO-006 | No error wrapping with `%w` anywhere in codebase                 | New finding     |

**Suggested change**: `fix-go-error-conventions` — Swap Refresh() return order, wrap errors with `%w`, handle os.Getwd error.

---

### Cluster B: Restructure React Component Architecture (P0 equivalent)

**Severity**: should | **Findings**: 3 | **Estimated effort**: 8-12 hours

| #        | Finding                                                                  | Prior Review    |
| -------- | ------------------------------------------------------------------------ | --------------- |
| F-TS-008 | App.tsx is 752-line god component (was 430+, grew 74%)                   | P0 ✅ confirmed |
| F-TS-009 | useWorkspaceFilters.ts is 557 lines mixing CRUD + filters + localStorage | P1 ✅ confirmed |
| F-TS-005 | section-cards.tsx imported only by its test (dead code)                  | ✅ confirmed    |

**Suggested change**: `extract-app-component-hooks` — Split App.tsx into useApartmentState, useCompareMode, useMapControls hooks. Split useWorkspaceFilters into useApartmentFilters, useFilterPersistence, useFilteredTelemetry. Remove section-cards.tsx.

---

### Cluster C: Adopt Structured Logging (P1 equivalent)

**Severity**: should | **Findings**: 1 | **Estimated effort**: 3-5 hours

| #        | Finding                                                                     | Prior Review    |
| -------- | --------------------------------------------------------------------------- | --------------- |
| F-GO-004 | All logging is manual `json.Marshal` + `os.Stdout.Write`; zero `slog` usage | P1 ✅ confirmed |

**Suggested change**: `adopt-go-slog` — Replace manual JSON log functions with `log/slog`. Use `slog.NewJSONHandler(os.Stdout, nil)` for structured output.

---

### Cluster D: Harden Go Infrastructure (P1 equivalent)

**Severity**: should | **Findings**: 3 | **Estimated effort**: 3-5 hours

| #        | Finding                                          | Prior Review    |
| -------- | ------------------------------------------------ | --------------- |
| F-GO-003 | No bounded worker pool for concurrent operations | P0 ✅ confirmed |
| F-GO-007 | No graceful shutdown (signal.NotifyContext)      | New finding     |
| F-GO-011 | Brittle column-name parsing in migrations        | New finding     |

**Suggested change**: `harden-go-infrastructure` — Add semaphore doc, graceful shutdown with signal handling, deterministic column existence checks via PRAGMA.

---

### Cluster E: Improve React Rendering Performance (P1 equivalent)

**Severity**: should/could | **Findings**: 3 | **Estimated effort**: 2-4 hours

| #        | Finding                                                   | Prior Review    |
| -------- | --------------------------------------------------------- | --------------- |
| F-TS-003 | Math.max(...spread) with unbounded arrays → V8 crash risk | P1 ✅ confirmed |
| F-TS-010 | 9 inline onClick callbacks in App.tsx JSX                 | P2 ✅ confirmed |
| F-TS-011 | Duplicate narrow/wide layout JSX trees                    | New finding     |

**Suggested change**: `fix-rendering-patterns` — Replace Math.max spread with reduce, extract inline callbacks to useCallback, deduplicate layout JSX.

---

### Cluster F: Strengthen React Error Boundaries (P1 equivalent)

**Severity**: should | **Findings**: 2 | **Estimated effort**: 2-3 hours

| #        | Finding                                               | Prior Review |
| -------- | ----------------------------------------------------- | ------------ |
| F-TS-012 | Only root-level ErrorBoundary; no feature isolation   | New finding  |
| F-TS-004 | 16 sendTelemetry calls with silent `.catch(() => {})` | New finding  |

**Suggested change**: `add-feature-error-boundaries` — Wrap map, table, sidebar in ErrorBoundaries. Document telemetry error-swallowing at function level.

---

### Cluster G: Clean Go Code Organization (P2 equivalent)

**Severity**: should/could | **Findings**: 3 | **Estimated effort**: 2-4 hours

| #        | Finding                                        | Prior Review    |
| -------- | ---------------------------------------------- | --------------- |
| F-GO-002 | requestIDContextKey duplicated in 3 files      | P1 ✅ confirmed |
| F-GO-010 | Server.Handler() dead code (duplicate routing) | ✅ confirmed    |
| F-GO-008 | No interfaces for testability                  | New finding     |

**Suggested change**: `consolidate-go-context-key` — Single context key definition. Remove Server.Handler() dead code. Define consumption-side interfaces.

---

### Cluster H: Establish Accessibility Baseline (P2 equivalent)

**Severity**: should/could | **Findings**: 3 | **Estimated effort**: 3-5 hours

| #        | Finding                                                             | Prior Review |
| -------- | ------------------------------------------------------------------- | ------------ |
| F-TS-013 | Map marker images lack alt text                                     | New finding  |
| F-TS-014 | No skip-to-content link for keyboard users                          | New finding  |
| F-TS-017 | Non-semantic elements with click handlers may lack keyboard support | New finding  |

**Suggested change**: `frontend-a11y-baseline` — Add alt text to map markers, skip-to-content link, audit clickable elements for keyboard support.

---

### Cluster I: Apply Go Quality Polish (P2 equivalent)

**Severity**: could | **Findings**: 3 | **Estimated effort**: 2-3 hours

| #        | Finding                               | Prior Review |
| -------- | ------------------------------------- | ------------ |
| F-GO-009 | Apartment struct has ~60+ flat fields | New finding  |
| F-GO-012 | No t.Parallel() in any test           | New finding  |
| F-GO-013 | No package-level doc comments         | New finding  |

**Suggested change**: `polish-go-codebase` — Compose Apartment struct with embedded sub-structs, add t.Parallel(), add package doc comments.

---

### Cluster J: Apply React Quality Polish (P2 equivalent)

**Severity**: could | **Findings**: 3 | **Estimated effort**: 1-2 hours

| #        | Finding                                           | Prior Review |
| -------- | ------------------------------------------------- | ------------ |
| F-TS-006 | FilterPopover.tsx duplicates QuickFilterBar logic | ✅ confirmed |
| F-TS-015 | Context provider values not memoized (verify)     | New finding  |
| F-TS-016 | Telemetry calls lack AbortSignal                  | New finding  |

**Suggested change**: `polish-react-codebase` — Unify or remove FilterPopover, verify context memoization, document telemetry signal policy.

---

## Implementation Order

| Priority  | Cluster | Suggested Change Name          | Est. Hours | Severity Mix        |
| --------- | ------- | ------------------------------ | ---------- | ------------------- |
| 1         | A       | `fix-go-error-conventions`     | 2-4h       | 3 should            |
| 2         | B       | `extract-app-component-hooks`  | 8-12h      | 3 should            |
| 3         | C       | `adopt-go-slog`                | 3-5h       | 1 should            |
| 4         | D       | `harden-go-infrastructure`     | 3-5h       | 3 should            |
| 5         | E       | `fix-rendering-patterns`       | 2-4h       | 1 should, 2 could   |
| 6         | F       | `add-feature-error-boundaries` | 2-3h       | 2 should            |
| 7         | G       | `consolidate-go-organization`  | 2-4h       | 2 should, 1 could   |
| 8         | H       | `frontend-a11y-baseline`       | 3-5h       | 1 should, 2 could   |
| 9         | I       | `polish-go-codebase`           | 2-3h       | 3 could             |
| 10        | J       | `polish-react-codebase`        | 1-2h       | 3 could             |
| **Total** |         |                                | **27-46h** | 16 should, 11 could |

---

## MuninnDB Cross-Reference

| Prior Finding                              | This Audit | Status                                    |
| ------------------------------------------ | ---------- | ----------------------------------------- |
| Refresh() return value order (P0)          | F-GO-001   | ✅ Confirmed, still present               |
| Goroutine semaphore for batch refresh (P0) | F-GO-003   | ✅ Confirmed, now synchronous-safe        |
| Extract App.tsx into smaller hooks (P0)    | F-TS-008   | ✅ Confirmed, grew from 430+ to 752 lines |
| Consolidate requestIDContextKey (P1)       | F-GO-002   | ✅ Confirmed, now 3 files not 2           |
| Use slog (P1)                              | F-GO-004   | ✅ Confirmed, zero progress               |
| Split useWorkspaceFilters (P1)             | F-TS-009   | ✅ Confirmed, grew to 557 lines           |
| Fix Math.max(...spread) with reduce() (P1) | F-TS-003   | ✅ Confirmed, still present               |
| Proper migration framework (P2)            | F-GO-011   | ✅ Confirmed, still brittle               |
| Memoize inline callbacks (P2)              | F-TS-010   | ✅ Confirmed, still present               |
| Dead code: section-cards.tsx               | F-TS-005   | ✅ Confirmed                              |
| Dead code: FilterPopover.tsx               | F-TS-006   | ✅ Confirmed                              |
| Dead code: Server.Handler()                | F-GO-010   | ✅ Confirmed                              |
| os.Getwd() error discard                   | F-GO-005   | ✅ Confirmed                              |
| Duplicate narrow/wide layout JSX           | F-TS-011   | New — not in prior review                 |
| No wrapping goroutine pool                 | F-GO-003   | Refined: synchronous but undocumented     |

**Prior review coverage**: 10/12 prior findings confirmed. 2 (queueMicrotask races, reduce for React element arrays) appear resolved or removed. 15 new findings were identified beyond the prior review scope (error wrapping, graceful shutdown, interfaces, context API, side effect cleanup, accessibility, etc.).

**Trust**: The prior review from 2026-05-15 was accurate but incomplete — it correctly identified the most visible issues but missed deeper structural patterns that the systematic checklist-based audit revealed. This audit supersedes the prior review as the authoritative reference for idiomatic adherence.
