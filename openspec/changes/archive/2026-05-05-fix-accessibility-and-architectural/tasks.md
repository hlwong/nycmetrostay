# Tasks — Fix Accessibility and Architectural

## Phase 1: Pagination Persistence (P0)

- [x] **T1.1** Remove `getPageCount() > 1` guard in `apartment-data-table.tsx` CardFooter so pagination controls always render when external pagination props are provided
  - File: `frontend-v2/src/components/apartment-data-table.tsx`
  - Change: Replace `{table.getPageCount() > 1 && (` with just `(` (remove the conditional guard)

- [x] **T1.2** Verify pagination persists after filter change via Chrome DevTools MCP tools
  - Click Next to go to page 2
  - Toggle Laundry checkbox (filter reduces results to ≤5)
  - Confirm "Previous"/"Next" buttons and page indicator remain visible
  - Confirm "Next" is disabled when clamped to page 1

## Phase 2: Accessibility Labels (P0)

- [x] **T2.1** Add `aria-label` attributes to amenity checkbox `<button>` elements in sidebar
  - File: `frontend-v2/src/components/app-sidebar.tsx`
  - Wrap each Checkbox component with the aria-label pattern so screen readers announce "checkbox, Laundry", etc.

- [x] **T2.2** Verify no console errors for unlabeled form fields via Chrome DevTools MCP tools
  - Run `list_console_messages(types=["error"])` after full page load
  - Confirm zero "No label associated with a form field" warnings

## Phase 3: Architectural Refactor (P1)

- [x] **T3.1** Move mock apartment data from App.tsx to `src/data/mock-apartments.ts`
  - New file: `frontend-v2/src/data/mock-apartments.ts`
  - Exports `initialApartments` array with all 9 apartments
  - Imports `generateMockNearbyPOIs` from map component

- [x] **T3.2** Create `useWorkspaceFilters` hook in `src/hooks/useWorkspaceFilters.ts`
  - New file: `frontend-v2/src/hooks/useWorkspaceFilters.ts`
  - Encapsulates: searchQuery, bedrooms, sort, priceRange, amenity/transit/exclusion filters state
  - Provides derived state: filteredApartments, visibleApartments, selectedApartment, activeSelectedId, compareApartments, canCompare, medianRent
  - Provides actions: setSearchQuery, setBedrooms, setSort, setPriceRange, toggleAmenity, toggleTransit, toggleExclusion
  - Handles localStorage persistence (read on init, save on change)

- [x] **T3.3** Simplify App.tsx to use hook and wire components
  - File: `frontend-v2/src/App.tsx`
  - Replace ~300 lines of inline state/logic with single `useWorkspaceFilters()` call
  - Pass hook outputs as props to child components

## Phase 4: Verification Gate (P1)

- [x] **T4.1** Run Lighthouse audit — verify Accessibility score ≥ 92 (no regression)
  - Use Chrome DevTools MCP `lighthouse_audit(mode="snapshot", device="desktop")`

- [x] **T4.2** Run console message check — zero errors/warnings on page load
  - Use Chrome DevTools MCP `list_console_messages(types=["error", "warn"])`

- [x] **T4.3** Verify all sortable columns have correct aria-sort after click cycle
  - Click Rent → verify ascending → click again → verify descending → click again → verify none
  - Use Chrome DevTools MCP `evaluate_script()` to read `getAttribute('aria-sort')` on each `<th>`

- [x] **T4.4** Verify pagination state survives filter changes without vanishing
  - Go to page 2, apply Laundry filter, verify controls still visible and clamped to page 1
  - Use Chrome DevTools MCP `take_snapshot()` before/after comparison
