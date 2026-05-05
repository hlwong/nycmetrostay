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
    2. For each pin with score N, verify the dial gauge uses HSL hue = (N/100)*120 at saturation 70%, lightness 55%
    3. Screenshot showing at least two distinct colors (e.g., a high-score pin in green vs low-score in orange/red)
  Expected: Score=94 → HSL(113, 70%, 55%) greenish; Score=86 → HSL(103, 70%, 55%) greenish; Scores should vary across pins.

### QA-03: Pin score display shows individual scores (not all zero)
  Source: `spec.md` → "Score dials SHALL use temperature color scale" + wire-map-interactions Task 4 fix
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. evaluate_script → inspect the PinScoreDial component values rendered for each pin (check `value` prop on AnimatedCircularProgressBar elements)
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

### QA-05: Clicking empty map space clears selection with fade-out
  Source: `spec.md` → "Clicking empty map space SHALL deselect" → "Empty space click clears selection with fade-out"
  Interaction type: click / visual (canvas/SVG fallback)
  MCP tools: evaluate_script, take_snapshot, take_screenshot, wait_for
  Steps:
    1. Ensure a pin is currently selected (click one if needed via QA-04 steps)
    2. Evaluate script → dispatch synthetic mousedown/mouseup on an empty area of the Leaflet map container (find coordinates outside all MapMarker SVG elements)
    3. Wait 500ms (fade-out animation time + state processing)
    4. take_snapshot → verify selectedId is null: table row no longer has selection highlight, apartment card overlay faded/hidden
    5. evaluate_script → check for CSS animation class `apartment-card--faded` on the card or opacity transition applied
    6. take_screenshot → capture clean state with no selection indicators
  Expected: selectedId becomes null; apartment card fades out via CSS opacity transition; table row highlight removed.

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
  MCP tools: take_snapshot, click(uid, dblClick=true), wait_for, take_screenshot
  Steps:
    1. Select a pin via single-click (QA-04 method)
    2. Take snapshot to identify the selected pin's MapMarker element uid
    3. click(uid, dblClick=true) → double-click on that pin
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

## Phase 3 — POI Display & Clustering

### QA-09: Selected apartment shows transit POI cluster dots
  Source: `spec.md` → "POI dots SHALL be category-colored and cluster in dense areas" → "Selected apartment shows transit POI cluster"
  Interaction type: visual / evaluation_script (deferred — no nearbyPOIs data yet)
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select an apartment pin
    2. Evaluate script → check if MapMarkerClusterGroup wrapper exists in DOM for transit POI dots
    3. If cluster group exists, verify subway/bus station markers appear as colored dots (blue-500 / #3b82f6)
  Expected: Transit POIs rendered as blue dots; grouped into clusters when zoom causes proximity overlap; cluster count reflects number of stations in that area.

### QA-10: Other category POIs shown with 2–3 limit per category
  Source: `spec.md` → "POI dots SHALL be category-colored and cluster" → "Other category POIs shown with 2–3 limit per category"
  Interaction type: visual / evaluation_script (deferred — no nearbyPOIs data yet)
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select an apartment pin
    2. Evaluate script → check for individual colored circle markers representing dining (orange), shopping (purple), parks (green), healthcare (red) POIs
    3. Verify at most 2-3 per category are rendered
  Expected: Up to 2-3 dots per non-transit category with correct color coding; subject to marker clustering when density warrants.

### QA-11: Plus indicator signals expandable POI radius
  Source: `spec.md` → "Radius tiers SHALL be expandable via plus indicator on pin" → "Plus indicator signals expandable POI radius"
  Interaction type: visual / click (deferred — plus indicator not yet wired)
  MCP tools: take_snapshot, click(uid), wait_for, take_screenshot
  Steps:
    1. Zoom to level >= 13 on a pin
    2. Take snapshot → verify small (+) badge appears overlaid at top-right of selected pin's score dial (PinScoreDial with plusIndicatorVisible prop active)
    3. Click the (+) badge and wait 500ms
    4. Evaluate script → verify radius tier changed from 400m to 800m; more POI dots visible on map
  Expected: Plus badge appears at zoom >= 13; clicking expands from 400m → 800m radius revealing additional POIs.

### QA-12: Multi-tier expansion up to 1600m
  Source: `spec.md` → "Radius tiers SHALL be expandable" → "Multi-tier expansion up to 1600m"
  Interaction type: click (deferred)
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. After expanding 400m → 800m via QA-11
    2. Click (+) again if more POIs exist within 1600m
    3. Evaluate script → verify radius tier changed to 1600m; all remaining POIs visible within that range
  Expected: Progressive expansion: 400m → 800m → 1600m with plus indicator persisting or reappearing at each stage.

---

## Phase 4 — Map State Labels & Badges

### QA-13: Map shows only functional badge ("Active" / "Filtered view")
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

### QA-14: Three-state shell alignment policy (local preview / empty backend / divergent cache)
  Source: `spec.md` → "Map state policy SHALL follow three-state shell alignment" → "Divergent cache triggers invalidation"
  Interaction type: evaluation_script / network
  MCP tools: evaluate_script, list_network_requests, take_screenshot
  Steps:
    1. Evaluate script → verify map surface can distinguish between three states: (a) local preview when shell is local-only, (b) no backend snapshot when GET /api/map-data returns empty, (c) invalid divergent cache when cached IDs ≠ shell state
    2. If divergent cache detected, verify map flags stale pins or shows explicit warning state
  Expected: Map surface explicitly handles all three states; divergent cached IDs trigger invalidation rather than silent rendering of stale geometry.

---

## Phase 5 — Compare Affordance & UX Refinements

### QA-15: Add to compare from floating card overlay
  Source: `spec.md` → "Compare affordance SHALL be accessible from map path" → "Add to compare from floating card"
  Interaction type: click / visual (wire-map-interactions scope)
  MCP tools: take_snapshot, click(uid), wait_for, take_screenshot
  Steps:
    1. Select an apartment pin on the map (ensure it's not already in compare set)
    2. Take snapshot → identify "+ Compare" button uid on floating card overlay
    3. Click the "+ Compare" button
    4. Wait 500ms (toast + state update time)
    5. take_snapshot → verify apartment ID added to compareSelectedIds[]; button text changes to "✓ Compare"; disabled state active
    6. Take screenshot → capture toast notification and updated button state
    7. Repeat for a second apartment to reach compare count of 2
    8. Click "+ Compare" on third distinct apartment
    9. Verify toast confirms cap reached if set would exceed 3 items
  Expected: "+ Compare" adds apartment ID to compareSelectedIds[]; toast notification at cap (max 3); button transitions to "✓ Compare" disabled state when already in set.

### QA-16: Dark theme rendering verification
  Source: design.md → "CSS and styling polish" + template best practices
  Interaction type: emulation / visual
  MCP tools: emulate(colorScheme='dark'), take_screenshot, take_snapshot
  Steps:
    1. emulate(colorScheme='dark')
    2. Take screenshot of full page in dark mode
    3. Take snapshot → verify all elements visible and readable (text contrast sufficient, card backgrounds distinguishable from map)
    4. emulate() → clear emulation
  Expected: All components render correctly in both light and dark themes; no invisible text, broken contrast, or overlapping elements.

---

## Phase 6 — Verification Gate Summary

### QA-17: Build verification (TypeScript compilation)
  Source: `spec.md` → "Verification Gate"
  Interaction type: build / terminal
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && npm run build
    2. Verify no TypeScript errors after markerX/markerY replacement with lat/lng
    3. Verify no warnings related to MapViewport, PinScoreDial, or apartment type changes
  Expected: Clean build with zero TypeScript compilation errors.

### QA-18: OpenSpec validation
  Source: `spec.md` → "Verification Gate" + `tasks.md` V.3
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
| 3 | POI Display & Clustering | QA-09, QA-10, QA-11, QA-12 | Transit cluster dots, category POIs with limits, plus radius expansion (deferred until data wired) |
| 4 | Map State Labels & Badges | QA-13, QA-14 | Active/Filtered label, three-state shell alignment |
| 5 | Compare Affordance & UX | QA-15, QA-16 | Map-path compare button (wire-map-interactions scope), dark theme rendering |
| 6 | Verification Gate | QA-17, QA-18 | Build check + OpenSpec validation |

**Total: 18 scenarios across 6 phases**
