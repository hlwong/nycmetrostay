# QA Validation Tasks — Map Viewport Interactions

## Purpose
Chrome DevTools MCP-based validation of all map/workspace interaction scenarios from this change's spec files.

**Frontend setup:** `cd frontend-v2 && npm run dev` (Vite on localhost:5173)  
**QA tools:** chrome_devtools_click, evaluate_script, take_snapshot, take_screenshot, press_key

---

## Phase 1 — Map Rendering & Pin Display

### QA-01: OSM tiles render with Leaflet
Source: map-viewport-interaction spec → "Map renders OSM tiles with coordinate-anchored pins"  
Interaction type: visual/render
Steps:
  1. Navigate to localhost:5173
  2. Click Map tab (if visible) or verify map displayed
  3. Evaluate JS: `document.querySelector('.leaflet-container')` exists and has children
  4. Take screenshot of map area
Expected: Leaflet container present with OSM tile layers; no percentage-grid background
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-02: Pins at real NYC coordinates
Source: interactive-map-view spec → "Apartments with coordinates are pinned"  
Interaction type: visual/render
Steps:
  1. Take DOM snapshot of map area
  2. Evaluate JS: count `<img>` inside `.leaflet-marker-icon` (pin markers)
  3. Verify pin count matches apartment count with valid lat/lng
  4. Evaluate JS on a pin marker: verify position is within NYC bounds (lat ~40.5-40.9, lng ~-74.2 to -73.7)
Expected: Pins for each coordinate-having apartment; positions in valid NYC range
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-03: No-coords apartments excluded from map
Source: interactive-map-view spec → "Apartments without coordinates are excluded"  
Interaction type: visual/render
Steps:
  1. Evaluate JS: count apartments with lat=0 or lng=0
  2. Verify those have NO markers on the map
  3. Check if informational message shown ("X not shown")
Expected: No pins for no-coords apartments; info message present
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-04: Score dial uses temperature color scale
Source: map-viewport-interaction spec → "Score color maps to temperature scale"  
Interaction type: visual/render
Steps:
  1. Take DOM snapshot of pins
  2. For each pin with score dial, evaluate JS: read SVG/canvas HSL color
  3. Verify low scores (~30) use warm colors (red/orange), high scores (~85+) use cool colors (green/teal)
Expected: Pin dials colored per HSL(score/100 × 120, 70%, 55%)
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-05: Score dial adapts to zoom level
Source: map-viewport-interaction spec → "Score dial size adapts to zoom level"  
Interaction type: visual/render
Steps:
  1. Evaluate JS: get current zoom from Leaflet map object
  2. Verify dial + address text visibility matches threshold (≤12 no address, >12 shows address)
Expected: Low zoom = compact dial; high zoom = dial + truncated address
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 2 — Selection Interactions

### QA-06: Pin click selects without drawer
Source: wire-map-interactions spec → "Single click selects pin and highlights table row"  
Interaction type: click
Steps:
  1. Take snapshot of current state (no selection)
  2. Identify first visible pin by uid from snapshot
  3. Click the pin element
  4. Wait 500ms for any UI changes
  5. Evaluate JS: read `selectedId` from React app state
  6. Verify selectedId is set to clicked apartment's ID
  7. Verify NO drawer/sheet/panel opened (no `.add-apartment-sheet` or similar class)
  8. Take screenshot of result
Expected: Apartment selected, table row highlighted, NO drawer opens
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-07: Empty map space deselects
Source: map-viewport-interaction spec → "Empty space click clears selection with fade-out"  
Interaction type: click
Steps:
  1. Select a pin (click any visible pin) — wait 500ms for card to appear
  2. Take screenshot of selected state
  3. Click on empty map area (not on any pin)
  4. Wait 500ms
  5. Evaluate JS: read `selectedId` — should be null/undefined
  6. Verify card overlay is hidden/faded
  7. Verify table row highlight removed
Expected: selectedId cleared, card fades out, no selection visible
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-08: Drag preserves selection state
Source: map-viewport-interaction spec → "Panning map does not clear selection"  
Interaction type: drag/pan
Steps:
  1. Select a pin (click any visible pin)
  2. Evaluate JS: record `selectedId` before drag
  3. Drag on empty map area to pan the map
  4. Wait 500ms for map rendering
  5. Evaluate JS: read `selectedId` — should still match recorded value
  6. Pan back (drag again) to original view
Expected: selectedId remains unchanged throughout drag/pan operations
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-09: Double-click opens detail sheet
Source: wire-map-interactions spec → "Double-click opens read-only detail slide-over"  
Interaction type: click (double)
Steps:
  1. Select a pin (click any visible pin) — wait for card to appear
  2. Double-click the same pin element
  3. Wait 500ms
  4. Evaluate DOM: check if `.add-apartment-sheet` or equivalent class present
  5. Verify sheet content shows apartment fields in read-only mode
  6. Verify rent formatted as currency (e.g., "$2,850")
Expected: AddApartmentSheet opens right side in view mode; all fields read-only; rent $X,XXX format
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-10: View-to-edit transition within sheet
Source: map-viewport-interaction spec → "Inline view-to-edit transition"  
Interaction type: click
Steps:
  1. Open detail sheet (follow QA-09 steps)
  2. Take snapshot of sheet content
  3. Find and click the "Edit" button in sheet header area
  4. Wait 500ms
  5. Verify same sheet panel remains mounted (not closed/reopened)
  6. Verify form fields now editable inputs/textareas instead of read-only display
Expected: Sheet stays open, mode transitions view→edit, fields become editable
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 3 — Compare Functionality

### QA-11: Add to compare from floating card
Source: wire-map-interactions spec → "Add to compare from floating card"  
Interaction type: click
Steps:
  1. Select a pin (click any visible pin)
  2. Wait for floating card to appear on map
  3. Take snapshot of card content
  4. Find and click "Add to compare" button on the card
  5. Wait 500ms
  6. Evaluate JS: read `compareSelectedIds` from React state — should include this apartment's ID
Expected: Apartment added to compare set; compareSelectedIds updated in state
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-12: Compare toast at cap (3 items)
Source: wire-map-interactions spec → "Compare toast notification confirms the cap"  
Interaction type: click + visual
Steps:
  1. Add 2 apartments to compare set (click "Add to compare" on two different pins) — wait 500ms each
  2. Select third apartment, click "Add to compare" again
  3. Wait 500ms
  4. Evaluate DOM: check for toast/notification element presence
  5. Verify toast text mentions cap limit (e.g., "Maximum of 3 apartments")
Expected: Toast appears when attempting 4th apartment; set remains at 3 items
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 4 — Tab Navigation & State Sync

### QA-13: Map tab renders Leaflet map
Source: interactive-map-view spec → "Switching to Map tab renders the map"  
Interaction type: click
Steps:
  1. Take snapshot — verify current view is Board mode (no Leaflet)
  2. Click "Map" tab in header
  3. Wait 1000ms for map initialization
  4. Take screenshot
  5. Evaluate JS: `document.querySelector('.leaflet-container')` exists
Expected: Map view replaces comparison board with active Leaflet map
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-14: Row select highlights matching pin
Source: workspace-slide-over spec → "Selecting a row highlights the matching map pin"  
Interaction type: click
Steps:
  1. Navigate to Board view (if on Map)
  2. Take snapshot of apartment rows
  3. Click first visible apartment row
  4. Switch to Map tab (or verify if already on Map) — wait 500ms for pins to render
  5. Evaluate: check matching pin has highlighted/active visual state
Expected: Table row selection causes corresponding map pin to be visually highlighted
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-15: Pin select highlights matching row
Source: workspace-slide-over spec → "Selecting a pin highlights the matching row"  
Interaction type: click
Steps:
  1. Navigate to Map view
  2. Click a visible pin — wait 500ms for card and state updates
  3. Switch to Board/view results pane
  4. Take snapshot — verify corresponding apartment row is highlighted/selected
Expected: Pin selection causes matching table row to be selected/highlighted and scroll into view
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 5 — Drawer Provenance (map-drawer-source-state)

### QA-16: Drawer shows live backend provenance
Source: map-drawer-source-state spec → "Drawer opened from live backend data"  
Interaction type: click + visual
Steps:
  1. Select an apartment pin on Map view
  2. Double-click to open detail sheet
  3. Take snapshot of sheet header area
  4. Verify source/provenance indicator text visible showing "live backend" or equivalent
Expected: Drawer displays provenance as live backend data when opened from current state
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-17: Map-opened drawer shows freshness strip
Source: map-drawer-source-state spec → "Map-opened drawer shows freshness"  
Interaction type: visual
Steps:
  1. Open detail sheet from Map tab (double-click pin)
  2. Take snapshot of sheet content
  3. Verify freshness strip present at top of sheet
Expected: Freshness strip and refresh button visible in map-originated drawer
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-18: Board-opened drawer omits map chrome
Source: map-drawer-source-state spec → "Board-opened drawer omits map-specific chrome"  
Interaction type: visual
Steps:
  1. Navigate to Board view and select apartment row (single click)
  2. Open detail sheet from table row interaction
  3. Take snapshot of sheet content
  4. Verify freshness strip absent, refresh button absent
Expected: Drawer lacks map-specific controls when opened from Board/table context
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 6 — Search & Filtering Interactions

### QA-19: Search field filters results locally
Source: workspace-slide-over spec → "Typing a neighborhood narrows results"  
Interaction type: input (keyboard)
Steps:
  1. Navigate to Board/results view
  2. Take snapshot — count visible apartment rows (N before)
  3. Locate search input in sidebar
  4. Type "Williamsburg" (or any neighborhood present in data)
  5. Wait 300ms for debounce
  6. Take snapshot — count visible rows after filter
  7. Verify fewer rows shown, all matching search string
Expected: Results pane filters to apartments whose address/neighborhood contains search string
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-20: Clearing search restores results
Source: workspace-slide-over spec → "Clearing the search field restores"  
Interaction type: input (keyboard)
Steps:
  1. Ensure search is active (follow QA-19 steps)
  2. Locate and clear search input (set value to empty string) — wait 300ms
  3. Take snapshot — count visible rows
  4. Verify row count returns to pre-search level
Expected: All previously filtered apartments restored when search is cleared
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 7 — Map State Indicators

### QA-21: Map shows "Active" badge by default
Source: map-viewport-interaction spec → "Map shows only state label badge"  
Interaction type: visual
Steps:
  1. Navigate to Map view with no filters applied
  2. Take snapshot of map viewport area (top-left corner)
  3. Verify small label/badge reads "Active"
Expected: Badge at top-left reads "Active" when no filtering active
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-22: Map badge updates to "Filtered view" on filter
Source: map-viewport-interaction spec → "Map shows only state label badge"  
Interaction type: click + visual
Steps:
  1. Apply a filter (e.g., select bedroom count from filter controls) — wait 300ms for UI update
  2. Take snapshot of top-left corner area
  3. Verify badge text changed to "Filtered view"
Expected: Badge updates to reflect current filter state
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Summary Report Template

After executing all tasks, produce:

```markdown
=== QA VALIDATION REPORT ===
Date: [timestamp]
Change: map-viewport-interaction
Frontend version: [commit hash or build info]

Phase 1 — Map Rendering & Pins: X/5 PASS
Phase 2 — Selection Interactions: X/4 PASS
Phase 3 — Compare Functionality: X/2 PASS
Phase 4 — Tab Navigation & Sync: X/3 PASS
Phase 5 — Drawer Provenance: X/3 PASS
Phase 6 — Search & Filtering: X/2 PASS
Phase 7 — Map State Indicators: X/2 PASS

TOTAL: X/22 scenarios passed, Z failed

=== FAILURES ===
[QA-XX] Scenario name:
  Spec says: <exact spec text>
  What happened: <actual behavior observed>
  Evidence: screenshot path + DOM snapshot excerpt
  Console errors: [list if any]
  Root cause hypothesis: <if identifiable>
```
