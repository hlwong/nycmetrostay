## Why

The `map-viewport-interaction` change has been largely implemented (commit 371d6f18), but five issues remain:

1. **Pin click handlers are missing** — MapViewport.tsx renders `<MapMarker>` elements with no onClick handler, so clicking an apartment pin does nothing. The spec explicitly requires single-click to set selectedId and double-click to open AddApartmentSheet in view mode (Requirement: "Pin click SHALL select without opening detail immediately" and Requirement: "Double-click or Enter key SHALL open detail slide-over").

2. **Compare affordance not wired from App.tsx** — MapViewport.tsx already implements the "+ Compare" button internally with compareSelectedIds/onCompareAdd props, but these props are never passed to MapViewport in App.tsx. The spec requires "compare affordance accessible from map path."

3. **Pin score dials display 0 for all non-selected pins** — MapViewport.tsx uses `apartment.score` (the single selected apartment's score) instead of `item.score` (each pin's own score). Every non-selected pin shows 0, making the temperature color scale invisible and map scanning visually useless. This was introduced as part of task 2.x but has a variable reference bug.

4. **openViewMode handler missing in App.tsx** — No function exists that sets `apartmentSheetTarget`, `apartmentSheetMode("view")`, and opens the AddApartmentSheet. Double-click → view mode flow is completely broken.

5. **Map state label text mismatch** — MapViewport displays "Selected focus" when `mapFocusMode === "selected"` but spec Requirement (map-viewport-interaction § Requirement: Map viewport SHALL show only functional badges) requires the label to read "Active".

## What Changes

### Pin click handlers (MapViewport.tsx)
- Add onClick handler to each `<MapMarker>` element that calls `onSelectApartment(item.id)` with event propagation controlled by a click-timing ref.
- Use a 300ms click-timing heuristic: single-click (>300ms gap between clicks) selects the apartment; double-click (≤300ms gap) deselects and opens AddApartmentSheet in "view" mode.
- Pass `openViewMode` prop from App.tsx to MapViewport for the double-click action.

### Compare props wiring (App.tsx → MapViewport.tsx)
- Pass `compareSelectedIds={normalizedCompareSelectedIds}` as a prop to `<MapViewport>`.
- Pass `onCompareAdd={(id) => setCompareSelectedIds(prev => ...)} ` as a prop to `<MapViewport>`.

### openViewMode handler (App.tsx)
- Add `openViewMode(apartmentId: string)` function that finds the matching apartment, sets `apartmentSheetTarget`, `apartmentSheetMode("view")`, and opens the sheet.
- Pass this function as a prop to `<MapViewport>` for double-click handling.

### Pin score display fix (MapViewport.tsx)
- Change pin score dial from `score={selected ? apartment.score : 0}` to `score={item.score}` so each pin shows its own computed score regardless of selection state.

### Map state label text fix (App.tsx)
- Change `mapFocusLabel` ternary from `"Selected focus"` to `"Active"` to match spec requirement: map-viewport-interaction § Requirement: Map viewport SHALL show only functional badges.

## Non-goals
- Pin score display and label text fixes added as formal requirements in wire-change's own spec (they were code bugs, not originally in parent specs).
- All other behaviors remain covered by existing map-viewport-interaction specs.
- No drag/double-click conflict resolution beyond the 300ms timing heuristic (drag detection via dragRef already exists).
- No Enter key handler for detail open — double-click is sufficient per existing design decisions.
- No POI clustering or radius tier expansion (deferred to map-viewport-interaction tasks 7.x/8.x).

## Capabilities

### Modified Capabilities
- `map-viewport-interaction`: implement missing pin click handlers and compare props wiring from spec requirements.

## Impact

- `frontend-v2/src/components/map/MapViewport.tsx` — add onClick to MapMarker elements, accept openViewMode prop, fix pin score variable reference (`apartment.score` → `item.score`).
- `frontend-v2/src/App.tsx` — pass compareSelectedIds/onCompareAdd/openViewMode props to MapViewport; add openViewMode handler function; fix label text from "Selected focus" to "Active".
