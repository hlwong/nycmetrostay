# QA Validation Tasks — map-viewport-interaction

**Change:** `map-viewport-interaction`  
**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only (per template)  
**Source spec:** `specs/map-viewport-interaction/spec.md`

---

## Phase 1 — Map Tiles & Pin Rendering

### QA-01: OSM tile layer renders with coordinate-anchored pins
  Source: `spec.md` → "Map tiles SHALL use Leaflet-owned OSM rendering" → "Map renders OSM tiles with coordinate-anchored pins"
  Interaction type: visual / navigation
  MCP tools: navigate_page, take_snapshot, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ (or reload if already loaded)
    2. Wait for map container to initialize (~2000ms)
    3. take_snapshot → verify Leaflet map container exists in DOM (search for `.leaflet-container` or `#map-*`)
    4. take_screenshot → capture baseline map rendering with OSM tiles and apartment pins at real lat/lng positions
  Expected: Map shows OpenStreetMap tile layer; each apartment pin is positioned at its real NYC coordinates (not fake percentage grid). No HTML button overlay visible.

### QA-02: Score dials render temperature color scale correctly
  Source: `spec.md` → "Score dials SHALL use temperature color scale" → "Score color maps to temperature scale"
  Interaction type: visual
  MCP tools: take_screenshot, evaluate_script, lighthouse_audit
  Steps:
    1. Take snapshot of all pins on the map
    2. For each pin with score N, verify the dial gauge uses the interpolated HSL color (4-stop: red→orange→yellow→green based on score)
    3. Screenshot showing at least two distinct colors (e.g., a high-score pin in green vs low-score in orange/red)
  Expected: Score color varies across pins; high scores greenish, mid scores yellowish/orange, low scores red.

### QA-03: Pin score display shows individual scores (not all zero)
  Source: `spec.md` → "Score dials SHALL use temperature color scale"
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. evaluate_script → inspect the PinScoreDial component values rendered for each pin (check Badge text content)
    2. Verify at least 3 pins show non-zero scores matching initialApartments data (94, 89, 86, 92, 90)
  Expected: All pins display their own correct individual scores, not all zeros.

---

## Phase 2 — Pin Click & Selection Interactions

### QA-04: Single-click on pin selects apartment without opening drawer
  Source: `spec.md` → "Pin click SHALL select without opening detail immediately" → "Single click selects pin and highlights table row"
  Interaction type: click / keyboard (canvas/SVG fallback)
  MCP tools: evaluate_script, take_snapshot, take_screenshot, wait_for
  Steps:
    1. Take baseline snapshot showing current selected apartment
    2. evaluate_script → dispatch synthetic mousedown→mousemove(0)→mouseup on a different pin's MapMarker SVG element to simulate single-click
    3. Wait 500ms (interaction processing time + any animation)
    4. take_snapshot → verify the previously unselected apartment is now highlighted in table row (check for `bg-muted/30` class or similar selection indicator)
    5. Verify NO AddApartmentSheet, dialog, or slide-over panel opened
    6. take_screenshot → capture evidence of pin selection + table highlight without drawer
  Expected: Pin click sets selectedId to clicked apartment's ID; corresponding table row highlights; no drawer/dialog/slide-over opens.

### QA-05: Clicking empty map space clears selection
  Source: `spec.md` → "Clicking empty map space SHALL deselect" → "Empty space click clears selection"
  Interaction type: click / visual (canvas/SVG fallback)
  MCP tools: evaluate_script, take_snapshot, take_screenshot, wait_for
  Steps:
    1. Ensure a pin is currently selected (click one if needed via QA-04 steps)
    2. Evaluate script → dispatch synthetic mousedown/mouseup on an empty area of the Leaflet map container (find coordinates outside all MapMarker elements)
    3. Wait 500ms (state processing time)
    4. take_snapshot → verify selectedId is null: table row no longer has selection highlight, MapPopup auto-dismissed
    5. take_screenshot → capture clean state with no selection indicators
  Expected: selectedId becomes null; MapPopup auto-dismisses; table row highlight removed.

### QA-06: Map drag/pan preserves selection state
  Source: `spec.md` → "Drag and pan SHALL preserve selection state" → "Panning map does not clear selection"
  Interaction type: mouse (canvas/SVG synthetic events)
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. Select a pin via QA-04 method
    2. Take snapshot to record selected apartment ID and table highlight state
    3. Evaluate script → dispatch synthetic drag on map container: mousedown at (cx, cy), mousemove×N series to simulate pan, mouseup at offset position
    4. Wait 500ms (map rendering time after pan)
    5. take_snapshot → verify the same apartment remains selected; table row still highlighted
    6. Evaluate script → re-center on same pin and verify it appears as still-selected
    7. take_screenshot → evidence of selection persisted through pan
  Expected: Panning does not mutate selectedId; selected pin remains highlighted after drag/pan completes.

### QA-07: Double-click on pin opens detail slide-over in view mode
  Source: `spec.md` → "Double-click or Enter key SHALL open detail slide-over" → "Double-click opens read-only detail slide-over"
  Interaction type: click (dblClick) / keyboard fallback
  MCP tools: take_snapshot, click(uid, dblClick=true) or evaluate_script (synthetic rapid clicks), wait_for, take_screenshot
  Steps:
    1. Select a pin via single-click (QA-04 method)
    2. Take snapshot to identify the selected pin's MapMarker element uid
    3. Perform rapid double-click on that pin (dispatch two clicks within 300ms)
    4. Wait 800ms (AddApartmentSheet slide-over animation time)
    5. take_snapshot → verify AddApartmentSheet opened with all fields displayed in read-only mode (no editable inputs; rent formatted as $X,XXX currency via Intl.NumberFormat)
    6. Verify "Edit" button (secondary-outline variant) is visible near address header
    7. take_screenshot → capture detail slide-over in view mode
  Expected: AddApartmentSheet opens on right side with read-only fields; rent formatted as currency; Edit button present for inline transition to edit mode.

### QA-08: Inline view-to-edit transition within mounted sheet
  Source: `spec.md` → "Double-click or Enter key SHALL open detail slide-over" → "Inline view-to-edit transition within mounted sheet"
  Interaction type: click
  MCP tools: take_snapshot, click(uid), wait_for, take_screenshot
  Steps:
    1. Open AddApartmentSheet in view mode via QA-07 steps
    2. Take snapshot to identify the "Edit" button uid
    3. click(Edit button uid) → click the secondary-outline Edit button
    4. Wait 500ms (transition animation time)
    5. take_snapshot → verify same sheet panel remains mounted but fields are now editable inputs/textareas/selects instead of read-only text
    6. Verify no close/reopen occurred (same DOM container present, only field types changed)
    7. take_screenshot → capture edit mode state
  Expected: Sheet remains mounted; fields transition from read-only text to editable inputs without closing/reopening.

---

## Phase 3 — Map State Labels & UX

### QA-09: Map shows only functional badge ("Active" / "Filtered view")
  Source: `spec.md` → "Map viewport SHALL show only functional badges" → "Map shows only state label badge"
  Interaction type: visual
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. Navigate to http://localhost:5173/ (fresh load)
    2. Take snapshot of map viewport top-left area
    3. Verify exactly ONE label badge is visible reading "Active" (no decorative badges like "Heat map", "Transit layer", or "Pins")
    4. Apply a filter (e.g., change sort to "Price: low to high" via sidebar Select)
    5. Wait 300ms for state update
    6. Take snapshot → verify badge now reads "Filtered view"
  Expected: Default = "Active"; any sort/filter applied = "Filtered view". No decorative badges present.

### QA-10: Add to compare from map popup
  Source: `spec.md` → "Compare affordance SHALL be accessible from map path" → "Add to compare from floating card"
  Interaction type: click / visual
  MCP tools: take_snapshot, click(uid), wait_for, take_screenshot
  Steps:
    1. Select an apartment pin on the map (ensure it's not already in compare set)
    2. Take snapshot → find "+ Compare" button uid in MapPopup
    3. Click the "+ Compare" button
    4. Wait 500ms (toast + state update time)
    5. take_snapshot → verify apartment ID added to compareSelectedIds[]; button text changes to "✓ Compare"; disabled state active
    6. Take screenshot → capture toast notification and updated button state
    7. Repeat for a second apartment to reach compare count of 2
    8. Click "+ Compare" on third distinct apartment
    9. Verify toast confirms cap reached if set would exceed 3 items
  Expected: "+ Compare" adds apartment ID to compareSelectedIds[]; toast notification at cap (max 3); button transitions to "✓ Compare" disabled state when already in set.

### QA-11: Dark theme rendering verification
  Source: design.md → "CSS and styling polish"
  Interaction type: emulation / visual
  MCP tools: emulate(colorScheme='dark'), take_screenshot, take_snapshot
  Steps:
    1. emulate(colorScheme='dark')
    2. Take screenshot of full page in dark mode
    3. Take snapshot → verify all elements visible and readable (text contrast sufficient, card backgrounds distinguishable from map)
    4. emulate() → clear emulation
  Expected: All components render correctly in both light and dark themes; no invisible text, broken contrast, or overlapping elements.

---

## Phase 4 — Verification Gate Summary

### QA-12: Build verification (TypeScript compilation)
  Source: `spec.md` → "Verification Gate"
  Interaction type: build / terminal
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && npm run build
    2. Verify no TypeScript errors after markerX/markerY replacement with lat/lng
    3. Verify no warnings related to MapViewport, PinScoreDial, or apartment type changes
  Expected: Clean build with zero TypeScript compilation errors.

### QA-13: OpenSpec validation
  Source: `spec.md` → "Verification Gate"
  Interaction type: spec compliance
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && rtk openspec validate --type change map-viewport-interaction
    2. Verify all spec requirements pass validation
  Expected: All scenarios from every requirement pass; no pending spec violations.

---

## Summary

| Phase | Capability | Tasks | Scope |
|-------|-----------|-------|-------|
| 1 | Map Tiles & Pin Rendering | QA-01, QA-02, QA-03 | OSM tiles, score dials, temperature colors |
| 2 | Pin Click & Selection | QA-04, QA-05, QA-06, QA-07, QA-08 | Single-click select, empty-space deselect, drag preserve, double-click view mode, inline edit transition |
| 3 | Map State Labels & UX | QA-09, QA-10, QA-11 | Active/Filtered label, compare affordance, dark theme |
| 4 | Verification Gate | QA-12, QA-13 | Build check + OpenSpec validation |

**Total: 13 scenarios across 4 phases**
