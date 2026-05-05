## Context

The frontend-v2 apartment comparison workbench has two categories of issues: accessibility gaps (aria-sort missing, unlabeled form controls) and architectural debt (App.tsx contains 400+ lines of business logic instead of being a thin container). A Chrome DevTools MCP pressure test revealed that the pagination guard (`getPageCount() > 1`) causes page controls to vanish when filters reduce results below page size — even though our spec requires them to persist.

## Goals / Non-Goals

**Goals:**
- Add `aria-sort` to all sortable datatable column headers (already implemented, verified)
- Remove the `getPageCount() > 1` pagination guard so controls always render when external pagination state is provided
- Add `aria-label` attributes to amenity checkbox buttons in the sidebar accordion
- Extract mock apartment data from App.tsx into `src/data/mock-apartments.ts`
- Extract all filter logic, derived state computations, and localStorage persistence from App.tsx into a new `useWorkspaceFilters` hook

**Non-Goals:**
- Adding skeleton/loading states (separate change)
- Adding empty-state "no results" UI (separate change)
- Fixing mobile responsive layout (desktop-only scope per project decision)
- Addressing map pin interaction patterns (already analyzed and deemed acceptable)

## Decisions

### 1. Remove `getPageCount() > 1` guard, always render pagination with external state

**Rationale:** With external pagination managed by the parent component, the table will never be on an out-of-bounds page because we clamp in App.tsx's useEffect. The guard was designed for internal React-table pagination where going beyond available pages would cause errors. With clamping, it's safe to always render controls. "Next" button naturally disables when at last page.

**Trade-off:** Pagination controls will always be visible even with ≤5 results (one page). This is slightly more visual noise but preserves user context — they can see the indicator and navigate if results later expand past one page.

### 2. Add aria-label to Checkbox buttons via component wrapper, not raw HTML

**Rationale:** The shadcn/ui `Checkbox` renders a `<button>` with only an SVG icon inside (no text content). Simply adding a prop won't work since the checkbox label is provided by adjacent text in a `<label>` element. We need each amenity checkbox to have its own aria-label for screen reader independence from the visual label layout.

**Trade-off:** Slight code duplication — instead of iterating labels and creating checkboxes inline, we'll wrap each Checkbox in a div with an explicit aria-label attribute on the button level.

### 3. Extract filter logic into `useWorkspaceFilters` hook

**Rationale:** App.tsx currently mixes three concerns:
- Component wiring (passing props to child components)
- Business logic (filter functions, derived state computations)
- State persistence (localStorage read/write)

The hook will encapsulate all three, returning a single object with `state`, `actions`, and `derived` properties. App.tsx becomes a thin orchestrator that calls hooks and wires their outputs to components.

**Trade-off:** Adds one new file but reduces App.tsx by ~300 lines. The hook signature is clean (single state + dispatch-style actions) matching React best practices.

### 4. Mock data goes into `src/data/mock-apartments.ts`

**Rationale:** Data should be separated from logic. The mock array imports `generateMockNearbyPOIs` which lives in a map component — this creates an implicit cross-module dependency that the hook will need to resolve cleanly.

## Risks / Trade-offs

1. **Pagination always visible:** Users who prefer minimal UI might find pagination controls cluttering when all results fit on one page. Mitigation: controls are small and subtle (outline buttons + small text).
2. **Checkbox aria-labels add verbosity:** Screen readers will announce "checkbox, Laundry" for each amenity. This is actually better UX than unlabeled checkboxes.
3. **Hook extraction risk:** If the hook has too many dependencies or side effects, it could become unwieldy. Mitigation: keep hook focused on workspace filters only; map state and compare state stay in App.tsx (they're UI concerns, not filter business logic).
