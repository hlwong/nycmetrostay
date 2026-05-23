# React/TypeScript Idiomatic Audit: Findings

Severity key: **critical** (causes bugs, crashes, or a11y failures), **should** (degrades performance/maintainability), **could** (stylistic improvement)

---

## Finding Template

```markdown
### [severity] Finding title

- **File**: `path/to/file.tsx`
- **Lines**: 42-48
- **Dimension**: component-composition / rendering-patterns / state-management / typescript-strictness / error-handling / accessibility / dead-code / context-api / side-effect-cleanup
- **Description**: What the code currently does that is non-idiomatic
- **Recommendation**: Concrete change to fix it
```

---

## Automated Findings

### Rendering Patterns

### [should] Math.min(...spread) on unbounded arrays in useWorkspaceFilters.ts

- **File**: `frontend-v2/src/hooks/useWorkspaceFilters.ts`
- **Lines**: 75-76
- **Dimension**: rendering-patterns
- **Description**: `Math.floor(Math.min(...rents) / 100) * 100` and `Math.ceil(Math.max(...rents) / 100) * 100` spread the entire array as function arguments. With V8's argument limit of ~125k, this could throw on large apartment datasets. Same pattern exists in the test file at `useWorkspaceFilters.test.ts:43-44`.
- **Recommendation**: Replace with `.reduce()`: `Math.min(...rents)` → `rents.reduce((a, b) => Math.min(a, b), Infinity)`. Same for `Math.max`.

### [should] Math.min(...spread) in CompareSheet.tsx

- **File**: `frontend-v2/src/components/workspace/CompareSheet.tsx`
- **Lines**: 253
- **Dimension**: rendering-patterns
- **Description**: `Math.min(...compareSet.map(a => a.rent))` spreads the mapped array as function arguments.
- **Recommendation**: Replace with `.reduce()`: `compareSet.reduce((min, a) => Math.min(min, a.rent), Infinity)`.

### [should] 15 biome-ignore comments across the codebase

- **File**: `frontend-v2/src/` (multiple files)
- **Lines**: various
- **Dimension**: state-management / typescript-strictness / accessibility
- **Description**: 15 `biome-ignore` comments suppress lint rules across 7 files. Categories:
  - `useExhaustiveDependencies`: 4 suppressions (mount-only effects that intentionally omit deps)
  - `noExplicitAny`: 1 suppression (shadcn map component factory)
  - `noArrayIndexKey`: 1 suppression (slider thumbs, always 0/1)
  - `useSemanticElements`: 3 suppressions (shadcn div-with-role patterns)
  - `noDocumentCookie`: 1 suppression (sidebar state persistence)
  - `noShadowRestrictedNames`: 1 suppression (Map component name)
  - `a11y/useKeyWithClickEvents`: 1 suppression (input-group click convenience)
- **Recommendation**: Add documentation comments to each suppression explaining why it's acceptable. Monitor for removal when shadcn versions update.

### Telemetry Sprawl

### [should] 12 sendTelemetry call sites across 3 files

- **File**: `frontend-v2/src/App.tsx` (7 calls), `frontend-v2/src/hooks/useWorkspaceFilters.ts` (4 calls), `frontend-v2/src/components/ErrorBoundary.tsx` (1 call)
- **Lines**: App.tsx:176,188,199,250,266,277,590,608,651; useWorkspaceFilters.ts:319,339,468,482; ErrorBoundary.tsx:25
- **Dimension**: error-handling
- **Description**: `sendTelemetry` is called from 13 locations across 3 files. While telemetry is valuable for observability, the high call density creates noise — every user action produces a telemetry call. The prior review counted 15-16 calls; current count is 13, suggesting some consolidation has occurred.
- **Recommendation**: Audit whether all 13 call sites produce actionable telemetry or if some are redundant. Consider batching related events or reducing to key user journeys.

### Dead Code

### [should] section-cards.tsx is only imported by its test file

- **File**: `frontend-v2/src/components/section-cards.tsx`
- **Lines**: entire file
- **Dimension**: dead-code
- **Description**: The `SectionCards` component is defined at `section-cards.tsx` but only imported by `section-cards.test.tsx`. It is not imported by any production module. This is dead code that should either be removed or if kept for future use, documented with a rationale.
- **Recommendation**: Remove the file and its test file, or document the intended future use case with an explicit `@deprecated` or `@todo` comment.

### TypeScript Strictness

### [should] 1 any type usage (suppressed with biome-ignore, shadcn-generated component)

- **File**: `frontend-v2/src/components/ui/map.tsx`
- **Lines**: 99-100
- **Dimension**: typescript-strictness
- **Description**: `ComponentType<any>` is used as a generic constraint in `createLazyComponent<T extends ComponentType<any>>`. This is documented with `// biome-ignore lint/suspicious/noExplicitAny: shadcn-map generated component factory generic` and is an acceptable use — the factory pattern inherently requires a broad type constraint.
- **Recommendation**: No action needed — acceptable suppression with clear documentation.
