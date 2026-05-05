# map-viewport-interaction Specification (Implementation Gap Closure)

This change re-implements three spec requirements that were defined in the original `map-viewport-interaction` change but left unimplemented due to Leaflet marker event handling complexity, and fixes two code-level bugs discovered during implementation audit: pin score display variable mismatch (`apartment.score` → `item.score`) and map state label text mismatch ("Selected focus" → "Active").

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

### Requirement: Pin score display SHALL show individual scores per pin
**Source:** Code audit — `MapViewport.tsx` line uses `score={selected ? apartment.score : 0}` where `apartment` is the single selected apartment object, causing every non-selected pin to display score=0. This violates the requirement that each pin's score MUST reflect its own computed value. Fix: change to `score={item.score}` inside `apartments.map()` so each pin shows its own computed score.

#### Scenario: All pins show correct individual scores
- **WHEN** a user views the map with multiple apartments rendered as pins
- **THEN** each pin's PinScoreDial displays that apartment's own computed score (e.g., 94, 86, 89, 92, 90)
- **THEN** NO pin shows an empty/zero gauge except when the underlying score is actually zero
- **THEN** score dials use temperature color scale: `hsl(score/100*120, 70%, 55%)` producing distinct colors per score value

### Requirement: Map state label SHALL display "Active" by default
**Source:** map-viewport-interaction spec (Requirement: "Map viewport SHALL show only functional badges") + code audit — `App.tsx` `mapFocusLabel` ternary currently displays "Selected focus" when `mapFocusMode === "selected"`, violating the requirement that the label MUST read exactly "Active". Fix: change ternary to `mapFocusMode === "selected" ? "Active" : "Filtered view"`.

#### Scenario: Label shows "Active" by default and "Filtered view" on sort/filter change
- **WHEN** no sidebar filter or sort is applied (default state)
- **THEN** the map viewport badge displays exactly "Active"
- **WHEN** a user applies any sidebar filter or changes sort order
- **THEN** the label switches to "Filtered view"
- **THEN** NO decorative badges are present (e.g., "Heat map", "Transit layer", "Pins")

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

#### Scenario: All pins show correct individual scores (pin score display fix)
- **WHEN** user views the map with multiple apartment pins rendered
- **THEN** inspect PinScoreDial value props via `evaluate_script` — each pin displays its own computed score (e.g., 94, 86, 89, 92, 90)
- **THEN** NO pin shows zero/empty gauge when the underlying score is non-zero
- **THEN** screenshot evidence captures pins with distinct temperature colors

#### Scenario: Map label displays "Active" by default and "Filtered view" on sort/filter change (label text fix)
- **WHEN** map loads in default state (no filter/sort applied)
- **THEN** evaluate_script → badge text reads exactly "Active"
- **THEN** NO badge reads "Selected focus"
- **WHEN** user applies any sidebar sort or filter
- **THEN** label switches to "Filtered view" via snapshot diff
- **THEN** screenshot evidence shows correct label in both states
