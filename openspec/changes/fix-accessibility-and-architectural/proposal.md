## Why

The frontend-v2 has accessibility gaps that violate WCAG 1.3.1 (meaningful structure): sortable columns lack `aria-sort` attributes and form fields are unlabeled, causing console errors and screen reader confusion. Additionally, App.tsx violates separation of concerns by embedding business logic (filtering, derived state, localStorage persistence) alongside component wiring, making it hard to reason about, test, or extend.

## What Changes

- Add `aria-sort` attribute (`none`/`ascending`/`descending`) to all sortable datatable column headers so screen readers communicate sort direction to keyboard users.
- Add `aria-label` to the Sort dropdown trigger so screen readers can identify its purpose.
- Externalize pagination state from React-table internals into parent-managed state in App.tsx, clamped on data changes — prevents page controls from vanishing when filter results shift between pages.
- Extract business logic (filter functions, derived state computations, localStorage persistence) from `App.tsx` into a dedicated `useWorkspaceFilters` hook in `src/hooks/`.
- Move mock apartment data (`initialApartments`) to `src/data/mock-apartments.ts` so App.tsx contains only component wiring and handler dispatch.

## Capabilities

### New Capabilities
- `frontend-accessibility`: WCAG 1.3.1 compliance for datatable sort headers (aria-sort) and sidebar form controls (explicit labels). Pagination state survives data changes without vanishing controls.

### Modified Capabilities
- None — this adds new requirements rather than changing existing behavioral contracts. The architectural refactor is implementation-level only.

## Impact

- **Frontend-v2 code:**
  - `src/components/apartment-data-table.tsx` — aria-sort on SortHeader, pagination state accept props
  - `src/components/app-sidebar.tsx` — aria-label on SelectTrigger
  - `src/App.tsx` — simplified to container; delegates filter logic and persistence
- **New files:**
  - `src/data/mock-apartments.ts` — apartment mock data extraction
  - `src/hooks/useWorkspaceFilters.ts` — filter state, derived state, localStorage persistence

No backend changes. No Docker or infrastructure changes. Frontend-v2 hot reload covers all updates.
