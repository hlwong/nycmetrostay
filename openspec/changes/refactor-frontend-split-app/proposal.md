## Why

`App.tsx` is 2,128 lines containing all UI components, state management, and rendering logic in a single file. Code review requires reading through the entire monolith to understand any change, and merging is high-risk because every feature edit touches the same file. This refactor splits the monolith into focused modules to reduce review friction, improve change locality, and enable incremental commits as checkpoints.

## What Changes

- Extract `ApartmentDrawer` (~570 lines) into its own component file with explicit props interface
- Extract `PreferencesPanel` + `PreferenceSelect` (~220 lines) into their own component file
- Extract comparison table components (`ComparisonRow`, `renderCell`, context freshness helpers, ~500 lines) into a `comparison/` subdirectory
- Extract custom hooks (`useApartments`, `useFilters`, `useDrawer`) to pull state logic out of the render component
- Move small utility components (`TagList`, `RatingInput`) to `common/`
- `App.tsx` shrinks from 2,128 lines to ~200 lines of pure orchestration
- No behavioral changes — purely structural refactor

## Capabilities

### New Capabilities

(None — this is an internal refactor with no new user-facing capabilities)

### Modified Capabilities

(None — no existing capability requirements change, only code organization)

## Impact

- `frontend-v2/src/App.tsx` — shrinks from 2,128 to ~200 lines
- New files: `frontend-v2/src/components/` directory with 6-8 focused component files
- New files: `frontend-v2/src/hooks/` directory with 3 custom hooks
- `frontend-v2/src/workbench.ts` — no changes (already well-separated)
- `frontend-v2/src/types.ts` — no changes
- `frontend-v2/src/api.ts` — no changes
- No API changes, no test changes, no build config changes
