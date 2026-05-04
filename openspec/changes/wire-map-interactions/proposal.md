## Why

The `map-viewport-interaction` change has been largely implemented (commit 371d6f18), but two critical interaction requirements from the spec remain unimplemented:

1. **Pin click handlers are missing** — MapViewport.tsx renders `<MapMarker>` elements with no onClick handler, so clicking an apartment pin does nothing. The spec explicitly requires single-click to set selectedId and double-click to open AddApartmentSheet in view mode (Requirement: "Pin click SHALL select without opening detail immediately" and Requirement: "Double-click or Enter key SHALL open detail slide-over").

2. **Compare affordance not wired from App.tsx** — MapViewport.tsx already implements the "+ Compare" button internally with compareSelectedIds/onCompareAdd props, but these props are never passed to MapViewport in App.tsx. The spec requires "compare affordance accessible from map path."

Both behaviors are already defined in the existing `map-viewport-interaction` spec requirements — this change closes implementation gaps rather than introducing new features.

## What Changes

### Pin click handlers (MapViewport.tsx)
- Add onClick handler to each `<MapMarker>` element that calls `onSelectApartment(item.id)` with event propagation controlled by a click-timing ref.
- Use a 300ms click-timing heuristic: single-click (>300ms gap between clicks) selects the apartment; double-click (≤300ms gap) deselects and opens AddApartmentSheet in "view" mode.
- Pass `openViewMode` prop from App.tsx to MapViewport for the double-click action.

### Compare props wiring (App.tsx → MapViewport.tsx)
- Pass `compareSelectedIds={normalizedCompareSelectedIds}` as a prop to `<MapViewport>`.
- Pass `onCompareAdd={(id) => setCompareSelectedIds(prev => ...)} ` as a prop to `<MapViewport>`.

## Non-goals
- No new spec requirements — both behaviors are already captured in map-viewport-interaction specs.
- No drag/double-click conflict resolution beyond the 300ms timing heuristic (drag detection via dragRef already exists).
- No Enter key handler for detail open — double-click is sufficient per existing design decisions.

## Capabilities

### Modified Capabilities
- `map-viewport-interaction`: implement missing pin click handlers and compare props wiring from spec requirements.

## Impact

- `frontend-v2/src/components/map/MapViewport.tsx` — add onClick to MapMarker elements, accept openViewMode prop.
- `frontend-v2/src/App.tsx` — pass compareSelectedIds/onCompareAdd/openViewMode props to MapViewport; add openViewMode handler function.
