## Why

react-doctor scan identified 3 categories of architectural debt: React 19 deprecated `useContext` API (×3), cascading `setState` forcing N+1 renders (×4), and derived `useState` from props causing stale first-render UI (×4). These are correctness and performance issues that compound under load.

## What Changes

**Phase 1 — React 19 API:** Replace `useContext()` with `use()` in 3 files (sidebar.tsx, toggle-group.tsx, map.tsx)

**Phase 2 — Cascading setState:** Consolidate multiple `setState` calls in `useEffect` into single `useReducer` dispatch (ScoringConfigPanel, MapViewport, place-autocomplete)

**Phase 3 — Derived state:** Replace `useState(prop)` + `useEffect` sync with inline `useMemo` computation (sidebar open state, POI zone toggle)

## Capabilities

### Modified Capabilities

None — internal refactoring, no behavioral changes.

## Impact

- **Frontend files**: sidebar.tsx, toggle-group.tsx, map.tsx, ScoringConfigPanel.tsx, MapViewport.tsx, place-autocomplete.tsx
- **No API, backend, or database changes**
- **No behavioral changes** — all outputs remain identical
