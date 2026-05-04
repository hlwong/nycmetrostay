# map-viewport-interaction Specification (Implementation Gap Closure)

This change re-implements two spec requirements that were defined in the original `map-viewport-interaction` change but left unimplemented due to Leaflet marker event handling complexity. No new requirements are added — these close existing gaps.

## MODIFIED Requirements

### Requirement: Pin click SHALL select without opening detail immediately
**Source:** map-viewport-interaction spec (Requirement: "Pin click SHALL select without opening detail immediately")

#### Scenario: Single click selects pin and highlights table row
- **WHEN** a user clicks an apartment pin on the map
- **THEN** `selectedId` is set to that apartment's ID
- **THEN** the corresponding datatable row is highlighted
- **THEN** NO drawer, dialog, or slide-over panel opens

### Requirement: Double-click or Enter key SHALL open detail slide-over
**Source:** map-viewport-interaction spec (Requirement: "Double-click or Enter key SHALL open detail slide-over")

#### Scenario: Double-click opens read-only detail slide-over
- **WHEN** an apartment pin is selected and user double-clicks it
- **THEN** `AddApartmentSheet` opens on the right side with all fields displayed read-only
- **THEN** rent is formatted as currency ($X,XXX)
- **THEN** a secondary-outline "Edit" button appears near the address header

### Requirement: Compare affordance SHALL be accessible from map path
**Source:** map-viewport-interaction spec (Requirement: "Compare affordance SHALL be accessible from map path")

#### Scenario: Add to compare from floating card overlay on map
- **WHEN** an apartment is selected and the floating card overlay is visible within MapViewport
- **THEN** an "Add to compare" button appears on the card
- **THEN** clicking it adds the apartment ID to `compareSelectedIds[]` via `onCompareAdd` prop from App.tsx
- **THEN** if the set reaches 3 items, a toast notification confirms the cap

## Implementation Notes

The pin click handler uses a React-state-based click-timing heuristic (300ms gap) rather than Leaflet's native dblclick event. This avoids conflicts with drag/pan detection because:
1. The timing check is applied per-pin in React state, independent of container-level drag refs
2. Leaflet's marker click fires immediately; a second click within 300ms triggers the double-click path
3. Dragging the map does not fire marker clicks — only pointer-down-up sequences on the pin itself

The compare props were already defined in MapViewport.tsx and used internally by the "+ Compare" button — this change simply wires them from App.tsx state.

### Requirement: Verification Gate
All scenarios from every requirement MUST be manually tested in a running frontend-v2 instance using Chrome DevTools MCP before any task is marked complete. No change can be archived without passing verification.

Test infrastructure: `cd frontend-v2 && npm run dev` (Vite on localhost:5173).
QA agent uses: chrome_devtools_click, chrome_devtools_evaluate_script, chrome_devtools_take_snapshot, chrome_devtools_take_screenshot, and other Chrome DevTools MCP tools per openspec/QA-validation-template.md.

#### Scenario: Pin double-click opens detail slide-over
- **WHEN** an apartment pin is selected and user double-clicks it (verify via click(uid, dblClick=true))
- **THEN** `AddApartmentSheet` opens on the right side with read-only fields
- **THEN** rent is formatted as currency ($X,XXX)
- **THEN** screenshot evidence shows sheet panel in view mode

#### Scenario: Add to compare from floating card overlay
- **WHEN** an apartment is selected and the floating card overlay is visible
- **THEN** clicking "Add to compare" adds ID to `compareSelectedIds[]` (verify via snapshot diff)
- **THEN** if set reaches 3 items, toast notification appears
- **THEN** screenshot evidence shows updated compare state
