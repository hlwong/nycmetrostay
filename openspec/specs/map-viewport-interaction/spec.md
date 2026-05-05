# map-viewport-interaction Specification

## Purpose

Define the interactive behavior of the map viewport component, including OSM tile rendering, pin click handling (single-click selection, double-click detail view), pin score display, map state labels, empty-space deselect, drag preservation, and compare affordance from the map path.

## Requirements

### Requirement: Map tiles SHALL use Leaflet-owned OSM rendering
The map viewport SHALL render OpenStreetMap tiles via shadcn-map (Leaflet + React Leaflet) instead of percentage-positioned HTML buttons over a grid background. Apartment pins SHALL be anchored to real lat/lng coordinates using `<MapMarker position={[lat, lng]}>`.

**Source:** map-viewport-interaction delta spec

#### Scenario: Map renders OSM tiles with coordinate-anchored pins
- **WHEN** the map tab is displayed
- **THEN** OpenStreetMap tile layers are rendered via Leaflet
- **THEN** each apartment pin is positioned at its real lat/lng coordinates
- **THEN** fake `markerX`/`markerY` percentage fields are no longer used for rendering

### Requirement: Pin click SHALL select without opening detail immediately
A single click on an apartment pin SHALL set the shared `selectedId` state and highlight the corresponding table row WITHOUT opening a drawer or dialog. This enables browsing-first scanning of multiple apartments before committing to any detail view. The handler uses click-timing detection (300ms gap threshold) to distinguish single vs double-click.

**Source:** map-viewport-interaction delta spec

#### Scenario: Single click selects pin and highlights table row
- **WHEN** a user clicks an apartment pin on the map
- **THEN** `selectedId` is set to that apartment's ID
- **THEN** the corresponding datatable row is highlighted
- **THEN** NO drawer, dialog, or slide-over panel opens

### Requirement: Drag and pan SHALL preserve selection state
Map drag/pan actions SHALL NOT mutate the current `selectedId`. If an apartment was selected before panning, it remains selected after the user pans away from its pin and back. Leaflet handles this natively — drag events don't fire marker click handlers.

**Source:** map-viewport-interaction delta spec

#### Scenario: Panning map does not clear selection
- **WHEN** a pin is clicked (apartment is selected)
- **THEN** dragging or panning the map preserves `selectedId`
- **THEN** re-centering on the same pin shows it as still-selected

### Requirement: Clicking empty map space SHALL deselect
Clicking an area of the map that contains no apartment pins SHALL clear the current selection. Uses a `MapEmptySpaceHandler` component with `useMapEvents({ click })` — Leaflet's native event system. The handler checks `e.propagatedFrom` to distinguish genuine empty-space clicks from clicks propagated by markers or other layers.

**Source:** map-viewport-interaction delta spec

#### Scenario: Empty space click clears selection
- **WHEN** a pin is currently selected
- **THEN** clicking on empty map space sets `selectedId` to null
- **THEN** the MapPopup auto-dismisses via Leaflet
- **THEN** the corresponding table row highlight is removed

### Requirement: Double-click or Enter key SHALL open detail slide-over
Double-clicking a selected pin SHALL open `AddApartmentSheet` in "view" mode — a read-only right-side slide-over panel showing all apartment fields. A secondary-outline "Edit" button within the view mode transitions to edit mode inline without closing/reopening the sheet.

**Source:** map-viewport-interaction delta spec

#### Scenario: Double-click opens read-only detail slide-over
- **WHEN** an apartment pin is selected and user double-clicks it
- **THEN** `AddApartmentSheet` opens on the right side with all fields displayed read-only
- **THEN** rent is formatted as currency ($X,XXX)
- **THEN** a secondary-outline "Edit" button appears near the address header

#### Scenario: Inline view-to-edit transition within mounted sheet
- **WHEN** the detail slide-over is in view mode
- **THEN** clicking the "Edit" button transitions to edit mode inline
- **THEN** the same sheet panel remains mounted (no close/reopen)
- **THEN** form fields become editable inputs/textareas/selects

### Requirement: Score dials SHALL use temperature color scale
Each apartment pin SHALL display a `PinScoreDial` component showing its score as a colored `Badge`. Colors use 4-stop HSL interpolation (red → orange → yellow → green based on score). Zoom-dependent rendering: score-only at zoom ≤ 14, score + truncated address at zoom > 14.

**Source:** map-viewport-interaction delta spec (Score dials requirement)

#### Scenario: All pins show correct individual scores
- **WHEN** a user views the map with multiple apartments rendered as pins
- **THEN** each pin's PinScoreDial displays that apartment's own computed score (e.g., 94, 86, 89, 92, 90)
- **THEN** NO pin shows an empty/zero gauge except when the underlying score is actually zero
- **THEN** score dials use interpolated temperature color scale producing distinct colors per score value

### Requirement: Map viewport SHALL show only functional badges
The map surface SHALL display only one badge: a state indicator reading "Active" (default, no filtering) or "Filtered view" (when sort/filter applied). Decorative badges suggesting non-functional features are not displayed.

**Source:** map-viewport-interaction delta spec

#### Scenario: Label shows "Active" by default and "Filtered view" on sort/filter change
- **WHEN** no sidebar filter or sort is applied (default state)
- **THEN** the map viewport badge displays exactly "Active"
- **WHEN** a user applies any sidebar filter or changes sort order
- **THEN** the label switches to "Filtered view"
- **THEN** NO decorative badges are present (e.g., "Heat map", "Transit layer", "Pins")

### Requirement: Compare affordance SHALL be accessible from map path
The selected apartment popup SHALL include an "Add to compare" button that adds the currently selected apartment to the `compareSelectedIds[]` set. This enables users building comparison sets via the map without returning to table checkboxes.

**Source:** map-viewport-interaction delta spec

#### Scenario: Add to compare from floating card overlay on map
- **WHEN** an apartment is selected and the MapPopup is visible
- **THEN** an "Add to compare" button appears on the popup
- **THEN** clicking it adds the apartment ID to `compareSelectedIds[]`
- **THEN** if the set reaches 3 items, a toast notification confirms the cap

## Implementation Notes

The pin click handler uses a React-state-based click-timing heuristic (300ms gap) rather than Leaflet's native dblclick event. This avoids conflicts because:
1. The timing check is applied per-pin using `lastClickTimeRef`, independent of map-level event handling
2. Leaflet's marker click fires immediately; a second click within 300ms on the same pin triggers the double-click path
3. Dragging the map does not fire marker clicks — Leaflet handles this natively

The `MapEmptySpaceHandler` component uses `useMapEvents({ click })` from react-leaflet and checks `e.propagatedFrom` to avoid deselecting when clicks originate from markers or other layers. The MapPopup only renders when `selectedApartmentId` matches the apartment's ID, preventing phantom popups on the fallback apartment after deselect.

### Requirement: Verification Gate
All scenarios from every requirement MUST be manually tested in a running frontend-v2 instance using Chrome DevTools MCP before any task is marked complete. No change can be archived without passing verification.

Test infrastructure: `cd frontend-v2 && npm run dev` (Vite on localhost:5173).
QA agent uses: chrome_devtools_click, chrome_devtools_evaluate_script, chrome_devtools_take_snapshot, chrome_devtools_take_screenshot, and other Chrome DevTools MCP tools per openspec/QA-validation-template.md.

#### Scenario: Pin double-click opens detail slide-over
- **WHEN** an apartment pin is selected and user double-clicks it
- **THEN** `AddApartmentSheet` opens on the right side with read-only fields
- **THEN** rent is formatted as currency ($X,XXX)
- **THEN** screenshot evidence shows sheet panel in view mode

#### Scenario: Add to compare from floating card overlay
- **WHEN** an apartment is selected and the floating card overlay is visible
- **THEN** clicking "Add to compare" adds ID to `compareSelectedIds[]`
- **THEN** if set reaches 3 items, toast notification appears
- **THEN** screenshot evidence shows updated compare state

#### Scenario: All pins show correct individual scores
- **WHEN** user views the map with multiple apartment pins rendered
- **THEN** each pin displays its own computed score (e.g., 94, 86, 89, 92, 90)
- **THEN** NO pin shows zero/empty gauge when the underlying score is non-zero
- **THEN** screenshot evidence captures pins with distinct temperature colors

#### Scenario: Map label displays "Active" by default and "Filtered view" on sort/filter change
- **WHEN** map loads in default state (no filter/sort applied)
- **THEN** badge text reads exactly "Active"
- **THEN** NO badge reads "Selected focus"
- **WHEN** user applies any sidebar sort or filter
- **THEN** label switches to "Filtered view"
- **THEN** screenshot evidence shows correct label in both states
