## Context

The NYCMetroStay codebase has been built iteratively without a systematic idiomatic audit. The backend is pure Go (~12 source files) using stdlib `net/http` and `modernc.org/sqlite`; the frontend-v2 is React 18 + TypeScript 5 (~40 source files) with Biome for tooling. A prior lightweight code review (2026-05-15) identified several non-idiomatic patterns — backward error-return ordering in `Refresh()`, duplicated `requestIDContextKey`, `App.tsx` god component at 450+ lines, inline JSX callbacks causing re-renders, and `Math.max(...spread)` with V8 argument limit risk — but did not exhaustively catalog every file against language-specific best practices. This design defines the methodology, scope, and output format for that systematic audit.

## Goals / Non-Goals

**Goals:**

- Catalog all Go files against Effective Go idioms: error handling (wrapping, sentinels), context propagation, stdlib-only patterns, concurrency safety, package naming/organization, testing (table-driven), config management, structured logging (slog), graceful shutdown, interface design (consumption-side, small interfaces), dead code detection
- Catalog all TypeScript/React files against React 18 idioms: component composition, hook extraction, memoization strategy, rendering patterns (keyed lists, reduce vs. map, key stability), TypeScript type safety (no `any`, discriminated unions), error boundaries, accessibility, context API usage (memoized values), side effect cleanup (AbortSignal, useEffect cleanup), dead code detection
- Produce a structured findings catalog with severity (critical / should / could), file/line references, and concrete fix recommendations
- Deliver a prioritized, actionably scoped task backlog for phased refactoring

**Non-Goals:**

- Fixing any findings (implementation is deferred to follow-on OpenSpec changes)
- Performance benchmarking or profiling (outside scope of idiomatic analysis)
- Dependency audit (security, license, version currency)
- Test coverage audit (already addressed elsewhere)
- Architecture restructure planning (that's a design-level activity dependent on findings)

## Decisions

### 1. Two-phase audit: automated scan → manual deep review

**Decision**: Run automated tooling first (golangci-lint with idiomatic-focused linters, Biome rules, TypeScript strict checks) to filter low-hanging issues, then manually review the remaining surface area against idiomatic checklists.

**Rationale**: Automated tools catch formatting, naming, and structural violations quickly (~minutes). The manual phase then focuses on nuanced patterns (context plumbing, memoization strategy, error-bar design) that linters miss. This avoids spending human review time on things a linter flag already handles.

**Alternatives considered**: Pure manual review (too slow for ~52 files), or pure automated (misses semantic/nuanced idiomatic violations).

### 2. Checklist-driven audit with Go-specific and React-specific dimensions

**Decision**: Create structured checklists in `openspec/changes/idiomatic-code-analysis/checklists/` for each language, organized by audit dimension (error handling, concurrency, composition, etc.). Each checklist item maps to a severity and concrete pattern to look for.

**Rationale**: Checklists ensure consistent coverage across all files and make the audit reproducible. Severity tagging (`critical`, `should`, `could`) aligns with the code review priority matrix already stored in MuninnDB.

**Alternatives considered**: Freeform note-taking (inconsistent, hard to verify completeness).

### 3. Findings catalog as structured markdown with cross-reference links

**Decision**: Output findings to `openspec/changes/idiomatic-code-analysis/findings/` as categorized markdown files (`go-findings.md`, `react-findings.md`), each entry tagged with severity, file path, line range, checklist dimension, and concrete fix recommendation.

**Rationale**: Markdown is inline with the existing repo documentation standard and works well for PR review. Structured entries with consistent metadata (severity, file, line, dimension) enable filtering and prioritization.

### 4. Prioritized task backlog seeded from findings

**Decision**: After findings are cataloged, group related findings into themed follow-on OpenSpec changes (e.g., `fix-go-error-conventions`, `extract-app-hooks`), rank by severity × impact, and save as a prioritized task list.

**Rationale**: Individual findings are too granular for separate changes. Grouping by theme produces changes with coherent scope and testable boundaries.

### 5. Safe audit: read-only, no code changes

**Decision**: This change is entirely read-only analysis. No files are modified, no tests run, no builds triggered beyond what's needed for lint tool execution.

**Rationale**: Eliminates risk of analysis causing regressions and keeps the change scope tightly bounded.

## Risks / Trade-offs

- **False positives in automated tools** → All automated findings get human triage in the manual review phase; only confirmed issues enter the findings catalog.
- **Subjectivity in "idiomatic" assessment** → Checklists anchor assessment to published community standards (Effective Go, React docs, Airbnb React style guide) rather than personal preference.
- **Scope creep into architecture redesign** → Non-goal guardrail explicitly excludes architecture restructure; if architectural issues surface, they get noted as seeds for future exploration but not expanded in this change.
- **Findings may overlap with prior code review** → Prior review findings serve as validation baseline; this audit either confirms them with deeper evidence or refines them with updated context.
- **golangci-lint may not be installed locally** → Fallback to `go vet ./...` is available but catches far fewer idiomatic patterns; the manual review phase compensates for gaps in automated detection.
- **Accessibility audit scope is broad** → Split into four sub-tasks (semantic HTML, keyboard navigation, ARIA labels/roles, images/media) to make each independently completable. Still the largest single task group.
