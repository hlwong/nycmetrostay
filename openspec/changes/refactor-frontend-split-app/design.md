## Context

`App.tsx` (2,128 lines) is the sole frontend-v2 component file. It contains:
- 8 sub-components (ApartmentDrawer, PreferencesPanel, ComparisonRow, renderCell, RatingInput, TagList, PreferenceSelect, context freshness helpers)
- 11 `useState` hooks managing all app state
- 2 `useEffect` hooks for data loading and keyboard handling
- 8+ event handlers for CRUD, filtering, refreshing
- ~480 lines of inline JSX for the main page layout

The app has outgrown the single-file pattern. Every code review requires reading through 2,000+ lines of unrelated code. Every feature change touches the same file, increasing merge risk.

## Goals / Non-Goals

**Goals:**
- Reduce `App.tsx` from 2,128 to ~200 lines (pure orchestration)
- Each extracted module is self-contained: clear props, local state, single responsibility
- Each extraction is its own commit — buildable, reviewable in <5 minutes
- No behavioral changes — purely structural

**Non-Goals:**
- Not adding new features
- Not changing the type-checking setup (separate change)
- Not rewriting components with new patterns (e.g., compound components, context API)
- Not adding a state management library (Zustand, Redux, etc.)
- Not changing the CSS or visual design

## Decisions

### 1. Middle-ground extraction (move + clean props, don't over-split)

Each component is extracted as-is with explicit props interface, but not aggressively sub-split further. A 500-line `ApartmentDrawer.tsx` is acceptable if it's one coherent UI surface (the drawer form).

**Alternatives considered:**
- *Just move code*: Zero risk but doesn't improve the code, just relocates the monolith
- *Aggressive sub-splitting*: Drawer-body sections, field groups, etc. — more files, more review surface per PR, diminishing returns

### 2. Incremental ordering: biggest chunk first

Extract ApartmentDrawer (570 lines) first, then PreferencesPanel, then comparison table, then hooks. Each removal meaningfully shrinks the file for the next review.

**Rationale:** The biggest wins come from removing code from App.tsx. Starting with the largest component gives the most immediate review friction reduction.

### 3. Hooks layer for state extraction

Custom hooks (`useApartments`, `useFilters`, `useDrawer`) pull state logic out of the render component. This is the step that shrinks App.tsx from ~800 to ~200 lines.

**Alternatives considered:**
- *Context API*: Overkill for this size, adds indirection
- *State library (Zustand)*: New dependency, architectural shift beyond scope
- *Keep state in App*: Simpler but defeats the purpose of splitting

### 4. Folder structure: `components/` + `hooks/`

```
src/
├── components/
│   ├── ApartmentDrawer.tsx
│   ├── PreferencesPanel.tsx
│   ├── comparison/
│   │   ├── ComparisonTable.tsx
│   │   ├── ComparisonRow.tsx
│   │   └── CellRenderers.tsx
│   └── common/
│       ├── TagList.tsx
│       └── RatingInput.tsx
├── hooks/
│   ├── useApartments.ts
│   ├── useFilters.ts
│   └── useDrawer.ts
├── App.tsx (~200 lines, orchestration)
├── types.ts
├── api.ts
├── workbench.ts
└── data.ts
```

**Rationale:** Flat enough to not be overwhelming, grouped by concern. `comparison/` is a subdirectory because it has 3+ related files. Single files go directly in `components/`.

### 5. Each extraction is its own commit

No mega-refactor PR. Each commit:
- Extracts one coherent module
- Leaves the rest of App.tsx untouched
- Passes `tsc -b` and existing tests
- Is reviewable in <5 minutes

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| Extracting a component introduces a subtle behavioral change | Each commit runs `tsc -b` + tests before proceeding. Visual inspection of diff. |
| Prop drilling increases as components separate | Acceptable tradeoff. The app is small enough that explicit props are clearer than context. |
| More files = more surface area | 10-12 files total is manageable. Each file is smaller and more focused than the 2,128-line monolith. |
| Agent making the changes doesn't understand the domain | The tasks.md provides clear step-by-step instructions with file paths and verification criteria. |

## Migration Plan

No migration needed — this is a frontend-v2-only refactor with no data or API changes. Each commit is independently buildable. If any commit breaks something, revert that single commit.

## Open Questions

- None resolved all decisions above. If new questions emerge during implementation, address them in the commit or follow-up discussion.
