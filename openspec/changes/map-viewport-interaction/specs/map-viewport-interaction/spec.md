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

### Requirement: POI dots SHALL be category-colored and cluster in dense areas
When a property is selected, nearby POI markers SHALL appear as colored dots on the map. Transit POIs are highest priority with unlimited count within radius tiers; other categories show 2–3 most popular per category. A `react-leaflet-markercluster` group handles clustering for dense NYC transit station density.

#### Scenario: Selected apartment shows transit POI cluster
- **WHEN** an apartment pin is selected
- **THEN** nearby subway/bus stations appear as colored dots (transit color)
- **THEN** these dots are grouped into clusters when zoom level causes proximity overlap
- **THEN** the cluster count reflects the number of transit POIs within that cluster area

#### Scenario: Other category POIs shown with 2–3 limit per category
- **WHEN** an apartment pin is selected and radius tier is active
- **THEN** 2–3 most popular dining, shopping, parks, healthcare dots appear (category-colored)
- **THEN** these are also subject to marker clustering when density warrants

### Requirement: Radius tiers SHALL be expandable via plus indicator on pin
POI display uses three radius tiers: default 400m (~5 min walk), expand to 800m, and further expand to 1600m (~20 min). The system SHALL provide a small plus (+) badge overlay at the top-right of the score dial circle when additional POIs are available beyond the current tier. Clicking the plus expands the radius and reveals more POI dots.

#### Scenario: Plus indicator signals expandable POI radius
- **WHEN** zoom level supports showing more POIs beyond 400m default
- **THEN** a small (+) badge appears overlaid on top-right of the selected pin's score dial
- **THEN** clicking the (+) expands from 400m to 800m radius

#### Scenario: Multi-tier expansion up to 1600m
- **WHEN** user has expanded from 400m → 800m and more POIs exist within 1600m
- **THEN** another (+) indicator appears (or the same one persists with updated context)
- **THEN** clicking expands to 1600m showing all POIs within that range

### Requirement: POI labels SHALL be transit-only at medium/high zoom
At medium/high zoom levels, only transit category dots SHALL display text labels (station name). Other categories remain unlabeled. A small color legend with category swatches is fixed in the bottom-left corner of the map viewport so users can decode dot colors. At low zoom (< 14), no POI labels are shown regardless of category.

#### Scenario: Transit station names appear at medium/high zoom
- **WHEN** zoom >= 14 and a transit POI dot is visible
- **THEN** its name (e.g., "72 St") appears as a label next to the dot
- **THEN** other category dots remain unlabeled

#### Scenario: Category legend in bottom-left corner
- **WHEN** any POI dots are displayed on the map
- **THEN** a fixed legend panel with color swatches and category names is visible in bottom-left corner
- **THEN** transit = blue, dining = orange, shopping = purple, parks = green, healthcare = red (or similar distinct palette)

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

### Requirement: Map state policy SHALL follow three-state shell alignment
Per the stabilize-map-shell-contract spec, the map surface SHALL maintain explicit handling for: (1) local preview when the shell is local-only, (2) no backend snapshot when the shell is API-backed but GET /api/map-data returns empty, and (3) immediate invalidation when cached map IDs diverge from the shell.

#### Scenario: Divergent cache triggers invalidation
- **WHEN** cached map data contains apartment IDs not present in current shell state
- **THEN** the map surface flags this as stale/invalidated
- **THEN** it either clears the divergent pins or shows an explicit warning state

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
