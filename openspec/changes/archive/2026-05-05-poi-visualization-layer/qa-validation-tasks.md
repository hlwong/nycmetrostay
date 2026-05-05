# QA Validation Tasks — poi-visualization-layer (refined)

**Change:** `poi-visualization-layer`  
**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only  
**Source spec:** `specs/poi-visualization/spec.md`

---

## Phase 1 — POI Data & Marker Rendering

### QA-01: Mock generator populates nearbyPOIs for all sample apartments
  Source: `design.md` → "Deterministic Mock Generator"
  Interaction type: evaluation_script
  MCP tools: evaluate_script, take_snapshot
  Steps:
    1. Load the app without selecting any apartment
    2. Select each of the 6 sample apartments via datatable row click
    3. After each selection, evaluate_script → check if `nearbyPOIs` array exists on the rendered apartment
    4. Verify at least transit POIs exist for all 6 apartments
  Expected: All 6 apartments have nearbyPOIs arrays with transit stations. Mock generator produces consistent results per lat/lng.

### QA-02: Transit POIs render as blue dots in cluster group
  Source: `spec.md` → "POI dots SHALL be category-colored and cluster" → "Selected apartment shows transit POI cluster"
  Interaction type: visual / evaluation_script
  MCP tools: take_screenshot, evaluate_script
  Steps:
    1. Select an apartment pin on the map
    2. Take screenshot at zoom 12 (clustered view) and zoom 16 (unclustered)
    3. At zoom 12, verify cluster count icons appear for dense transit areas
    4. At zoom 16, verify individual blue dot markers are visible
    5. evaluate_script → check for `.leaflet-markercluster` CSS class or cluster DOM elements
  Expected: Transit dots are blue (#3b82f6). Clusters appear at low zoom. Individual dots at high zoom.

### QA-03: Non-transit POIs limited to 3 per category
  Source: `spec.md` → "POI dots SHALL be category-colored" → "Other category POIs shown with 2–3 limit per category"
  Interaction type: evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select an apartment with nearbyPOIs expanded to 1600m
    2. evaluate_script → count colored circle markers per category (orange=dining, purple=shopping, green=parks, red=healthcare)
    3. Verify at most 3 per non-transit category
  Expected: Max 3 dining, 3 shopping, 3 parks, 3 healthcare. Transit unlimited.

---

## Phase 2 — Radius Tier & Plus Interaction

### QA-04: Plus badge visible at zoom ≥ 13 on selected pin
  Source: `spec.md` → "Radius tiers SHALL be expandable" → "Plus indicator signals expandable POI radius"
  Interaction type: visual / navigation
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. Select an apartment pin (ensures it has nearbyPOIs)
    2. Zoom to 12 → take snapshot: verify NO plus badge
    3. Zoom to 13 → take snapshot: verify plus badge appears on selected pin
    4. Zoom to 16 → take snapshot: verify plus badge still visible
  Expected: Plus badge only visible at zoom ≥ 13. Not visible at zoom 12 or below.

### QA-05: Plus badge only shows on selected pin, not all pins
  Source: Interaction UX concern — avoids visual clutter
  Interaction type: visual
  MCP tools: take_screenshot
  Steps:
    1. Ensure at least 3 pins visible on the map
    2. Select one pin
    3. Zoom to 13
    4. Take screenshot → verify only the selected pin has plus badge, other pins show score-only
  Expected: Only the selected apartment's PinScoreDial shows plus badge. Unselected pins show score dial only.

### QA-06: Clicking plus expands radius 400m → 800m
  Source: `spec.md` → "Radius tiers SHALL be expandable" → "Plus indicator signals expandable POI radius"
  Interaction type: click / visual
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select an apartment at zoom 13 (default radius should be 800m from zoom)
    2. Take baseline screenshot → count visible POI dots
    3. Identify plus badge on selected pin → click it
    4. Wait 500ms
    5. evaluate_script → verify radius tier changed to 1600 (next tier)
    6. Take screenshot → verify more POI dots visible
  Expected: Plus click advances tier. More POI dots appear when expanding to a tier with additional data.

### QA-07: Radius reset on selection change
  Source: `design.md` → "Reset to zoom-derived default when selection changes"
  Interaction type: click / visual
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select apartment A at zoom 13 (default 800m)
    2. Click plus to expand to 1600m
    3. Verify radius is 1600m
    4. Click on apartment B
    5. evaluate_script → verify radius reset to zoom-derived default (800m for zoom 13)
  Expected: New selection resets radius to zoom-derived default.

---

## Phase 3 — Labels & Legend

### QA-08: Transit station labels at zoom ≥ 14
  Source: `spec.md` → "POI labels SHALL be transit-only at high zoom" → "Transit station names appear at high zoom"
  Interaction type: visual / zoom
  MCP tools: take_screenshot
  Steps:
    1. Select an apartment with transit POIs
    2. Zoom to 14 → take screenshot → verify transit labels visible (e.g., "72 St")
    3. Verify non-transit dots have no labels
    4. Zoom to 13 → take screenshot → verify transit labels gone
  Expected: Labels appear next to transit dots at zoom ≥ 14 only. Max 5 labels visible (avoids overlap).

### QA-09: Category legend renders in bottom-left
  Source: `spec.md` → "POI labels SHALL be transit-only" → "Category legend in bottom-left corner"
  Interaction type: visual
  MCP tools: take_screenshot
  Steps:
    1. Select an apartment to show POI dots
    2. Take screenshot → verify legend panel in bottom-left of map viewport
    3. Verify all 5 category swatches are visible with names
    4. Verify legend is above Leaflet attribution but below map controls
    5. Drag map → verify legend stays fixed in viewport
  Expected: 5-color legend at bottom-left. Stays fixed during drag. Doesn't overlap attribution.

---

## Phase 4 — Cross-cutting & Edge Cases

### QA-10: Pins hidden → POIs also hide
  Source: Pressure test finding — POIs should not outlive their parent pin
  Interaction type: click / visual
  MCP tools: click(uid), take_screenshot
  Steps:
    1. Select an apartment → verify POI dots visible
    2. Click "Hide pins" button
    3. Take screenshot → verify apartment markers AND POI dots both hidden
    4. Click "Show pins" button → verify both return
  Expected: Hiding pins hides both apartment markers and POI dots. Showing restores both.

### QA-11: No nearbyPOIs → no crash, no POI rendering
  Source: Edge case — mock generator produces empty data
  Interaction type: evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Identify or create scenario where apartment has no nearbyPOIs
    2. Select that apartment
    3. Verify no POI dots appear on map
    4. Verify no legend appears
    5. Verify no console errors
    6. Verify other interactions (compare, view mode) still work
  Expected: Graceful degradation — no POI dots, no legend, no crashes.

### QA-12: Dark theme rendering
  Source: design.md → "Theme compatibility"
  Interaction type: emulation / visual
  MCP tools: emulate(colorScheme='dark'), take_screenshot
  Steps:
    1. emulate(colorScheme='dark')
    2. Select an apartment with POI data at zoom 14
    3. Take screenshot → verify POI dots, cluster icons, legend, and transit labels all visible against dark background
    4. Verify legend background (bg-popover/backdrop-blur-sm) readable in dark mode
    5. emulate() → clear
  Expected: All POI elements visible in dark theme. Legend background transparent enough for map tiles underneath.

---

## Phase 5 — Verification Gate

### QA-13: Build verification
  Source: `tasks.md` → 7.1
  Interaction type: build
  MCP tools: bash
  Steps:
    1. cd frontend-v2 && npm run build
    2. Verify zero TypeScript errors
  Expected: Clean build.

### QA-14: OpenSpec validation
  Source: `tasks.md` → 7.2
  Interaction type: spec compliance
  MCP tools: bash
  Steps:
    1. rtk openspec validate --type change poi-visualization-layer
  Expected: All spec requirements pass.

---

## Summary

| Phase | Capability | Tasks | Scope |
|-------|-----------|-------|-------|
| 1 | POI Data & Markers | QA-01, QA-02, QA-03 | Mock generator, cluster rendering, category limits |
| 2 | Radius & Plus | QA-04, QA-05, QA-06, QA-07 | Plus badge visibility, interactive expansion, reset on selection |
| 3 | Labels & Legend | QA-08, QA-09 | Transit labels at zoom ≥ 14, legend component |
| 4 | Cross-cutting | QA-10, QA-11, QA-12 | Pins-hide-POIs, empty data graceful, dark theme |
| 5 | Verification | QA-13, QA-14 | Build + spec validation |

**Total: 14 scenarios across 5 phases**
