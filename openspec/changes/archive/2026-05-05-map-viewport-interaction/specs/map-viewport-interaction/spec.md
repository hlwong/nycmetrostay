# map-viewport-interaction Specification

## ADDED Requirements

### Requirement: Map tiles SHALL use Leaflet-owned OSM rendering
The map viewport SHALL render OpenStreetMap tiles via shadcn-map (Leaflet + React Leaflet) instead of percentage-positioned HTML buttons over a grid background. Apartment pins SHALL be anchored to real lat/lng coordinates using `L.marker(latlng)` or `<MapMarker position={[lat, lng]}>`.

#### Scenario: Map renders OSM tiles with coordinate-anchored pins
- **WHEN** the map tab is displayed
- **THEN** OpenStreetMap tile layers are rendered via Leaflet
- **THEN** each apartment pin is positioned at its real lat/lng coordinates
- **THEN** fake `markerX`/`markerY` percentage fields are no longer used for rendering

### Requirement: Pin click SHALL select without opening detail immediately
A single click on an apartment pin SHALL set the shared `selectedId` state and highlight the corresponding table row WITHOUT opening a drawer or dialog. This enables browsing-first scanning of multiple apartments before committing to any detail view.

#### Scenario: Single click selects pin and highlights table row
- **WHEN** a user clicks an apartment pin on the map
- **THEN** `selectedId` is set to that apartment's ID
- **THEN** the corresponding datatable row is highlighted
- **THEN** NO drawer, dialog, or slide-over panel opens

### Requirement: Drag and pan SHALL preserve selection state
Map drag/pan actions SHALL NOT mutate the current `selectedId`. If an apartment was selected before panning, it remains selected after the user pans away from its pin and back.

#### Scenario: Panning map does not clear selection
- **WHEN** a pin is clicked (apartment is selected)
- **THEN** dragging or panning the map preserves `selectedId`
- **THEN** re-centering on the same pin shows it as still-selected

### Requirement: Clicking empty map space SHALL deselect
Clicking an area of the map that contains no apartment pins SHALL clear the current selection. The selected apartment card overlay SHALL fade out via opacity transition, and the table row highlight SHALL be removed.

#### Scenario: Empty space click clears selection with fade-out
- **WHEN** a pin is currently selected
- **THEN** clicking on empty map space sets `selectedId` to null
- **THEN** the apartment card overlay fades out (CSS opacity transition)
- **THEN** the corresponding table row highlight is removed

### Requirement: Double-click or Enter key SHALL open detail slide-over
Double-clicking a selected pin or pressing Enter while focused on a pin SHALL open `AddApartmentSheet` in "view" mode — a read-only right-side slide-over panel showing all apartment fields. A secondary-outline "Edit" button within the view mode transitions to edit mode inline without closing/reopening the sheet.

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

### Requirement: Score dials SHALL use temperature color scale via AnimatedCircularProgressBar
Each apartment pin SHALL display an animated circular progress gauge showing its score. The gauge uses HSL hue mapping: hue = score/100 × 120 (score=0 → red at 0°, score=50 → teal/yellow at 60°, score=100 → green at 120°), saturation 70%, lightness 55%. The gauge background track is a subtle gray.

#### Scenario: Score color maps to temperature scale
- **WHEN** an apartment has score 30
- **THEN** its pin dial uses HSL(36, 70%, 55%) — warm orange-red tone
- **WHEN** an apartment has score 85
- **THEN** its pin dial uses HSL(102, 70%, 55%) — greenish-teal tone

#### Scenario: Score dial size adapts to zoom level
- **WHEN** zoom ≤ 12 (low zoom)
- **THEN** the pin shows only the score dial circle (~28px), no address text
- **WHEN** zoom > 12 (high zoom)
- **THEN** the pin shows the score dial plus truncated apartment address below it

### Requirement: Map viewport SHALL show only functional badges
The map surface SHALL display only one badge: a state indicator reading "Active" (default, no filtering) or "Filtered view" (when sort/filter applied). Decorative badges suggesting non-functional features are not displayed. The badge sits at top-left of the map viewport.

#### Scenario: Map shows only state label badge
- **WHEN** the map is displayed with default state (no sorting/filtering)
- **THEN** a small label badge reads "Active"
- **WHEN** sort or filter changes are applied on the board
- **THEN** the badge updates to "Filtered view"

### Requirement: Compare affordance SHALL be accessible from map path
The selected apartment card overlay SHALL include an "Add to compare" button that adds the currently selected apartment to the `compareSelectedIds[]` set. This enables users building comparison sets via the map without returning to table checkboxes.

#### Scenario: Add to compare from floating card
- **WHEN** an apartment is selected and the floating card overlay is visible
- **THEN** an "Add to compare" button appears on the card
- **THEN** clicking it adds the apartment ID to `compareSelectedIds[]`
- **THEN** if the set reaches 3 items, a toast notification confirms the cap

### Requirement: Verification Gate
All scenarios from every requirement MUST be manually tested in a running frontend-v2 instance using Chrome DevTools MCP before any task is marked complete. No change can be archived without passing verification.

Test infrastructure: `cd frontend-v2 && npm run dev` (Vite on localhost:5173).
QA agent uses: chrome_devtools_click, chrome_devtools_evaluate_script, chrome_devtools_take_snapshot, chrome_devtools_take_screenshot, and other Chrome DevTools MCP tools per openspec/QA-validation-template.md.

#### Scenario: Pin click selects without opening detail
- **WHEN** a user clicks an apartment pin on the map
- **THEN** `selectedId` is set to that apartment's ID (verify via snapshot diff)
- **THEN** NO drawer, dialog, or slide-over panel opens
- **THEN** screenshot evidence shows only card overlay + table highlight

#### Scenario: Empty space click clears selection with fade-out
- **WHEN** a pin is currently selected and user clicks empty map area
- **THEN** `selectedId` becomes null (verify via evaluate_script state inspection)
- **THEN** apartment card overlay fades out via CSS opacity transition
- **THEN** table row highlight is removed
- **THEN** screenshot shows clean state with no selection indicators

#### Scenario: Map drag preserves selection state
- **WHEN** a pin is selected and user drags/pan the map (via evaluate_script synthetic pointer events)
- **THEN** `selectedId` remains unchanged after drag completes
- **THEN** re-centering on same pin shows it as still-selected
- **THEN** screenshot evidence confirms selection persisted through pan
