## Why

The codebase has grown organically without a systematic audit of language-specific idioms. A prior lightweight code review surfaced several non-idiomatic patterns (e.g., Go error-return ordering, App.tsx god component, unbounded goroutines, brittle migration parsing). This change performs a structured, deep analysis of the full Go backend and React/TypeScript frontend to catalog idiomatic adherence and produce prioritized, actionable recommendations — closing the gap between "it works" and "it's well-crafted."

## What Changes

- **Go backend audit**: Review all `.go` files for idiomatic patterns — error handling, context propagation, stdlib usage, concurrency patterns, package structure, testing conventions, and configuration management.
- **React/TypeScript frontend audit**: Review all `.ts`/`.tsx` files for idiomatic patterns — component composition, hook extraction, state management, memoization, TypeScript strictness, rendering patterns, and error boundaries.
- **Findings report**: Produce a structured catalog of findings with severity (critical / should / could), file references, and concrete fix recommendations.
- **Prioritized implementation backlog**: Deliver a ranked task list suitable for phased implementation across subsequent OpenSpec changes.

## Capabilities

### New Capabilities

- `go-idiomatic-audit`: Systematic audit of all Go source files against Effective Go and common Go community idioms — error wrapping, context patterns, package naming, concurrency safety, testing table-driven patterns, and configuration.
- `react-idiomatic-audit`: Systematic audit of all React/TypeScript source files against React 18 best practices — component architecture, hook composition, memoization strategy, rendering patterns, TypeScript type safety, and accessibility.

### Modified Capabilities

<!-- None — this change introduces new analysis capabilities, it does not modify existing spec-level behavior. -->

## Impact

- **Code**: No production code changes. This is an analysis-only change producing documentation and recommendations.
- **Artifacts**: Creates audit checklists (checklists/ directory), findings catalog, and prioritized task backlog.
- **Follow-on**: Findings will seed future OpenSpec changes for targeted refactoring.
- **Risk**: None — read-only analysis. No API, database, or runtime behavior changes.
