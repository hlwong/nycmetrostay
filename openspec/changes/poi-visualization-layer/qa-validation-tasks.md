# QA Validation Tasks — poi-visualization-layer

**Change:** `poi-visualization-layer`  
**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only (per template)  
**Source spec:** `specs/poi-visualization/spec.md`

---

## Phase 1 — POI Data & Marker Rendering

### QA-01: Selected apartment has nearbyPOIs populated
  Source: `spec.md` → "Nearby POI data SHALL be present in apartments when selected" → "Selected apartment has nearbyPOIs populated"
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_snapshot, take_screenshot
  Steps:
    1. Select an apartment pin on the map
    2. Evaluate script → inspect the apartment object or DOM for rendered POI markers
    3. Verify at least transit POIs are present within the selected apartment's nearby data
    4. take_screenshot → capture POI dots visible on map
  Expected: selected apartment has `nearbyPOIs` array containing at least transit stations with distanceMeters populated.

### QA-02: Transit POI cluster group renders with colored dots
  Source: `spec.md` → "POI dots SHALL be category-colored and cluster" → "Selected apartment shows transit POI cluster"
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select an apartment pin on the map
    2. Evaluate script → check if MapMarkerClusterGroup exists in DOM for transit POI dots
    3. Verify transit markers appear as blue-500 (`#3b82f6`) dots
    4. At low zoom, verify clusters are formed (cluster count icon visible for dense areas)
    5. take_screenshot → capture transit POI cluster rendering
  Expected: Transit POIs rendered as blue dots; grouped into clusters when zoom causes proximity overlap.

### QA-03: Other category POIs shown with 2–3 limit per category
  Source: `spec.md` → "POI dots SHALL be category-colored and cluster" → "Other category POIs shown with 2–3 limit per category"
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Select an apartment pin on the map
    2. Evaluate script → count colored circle markers for dining (orange), shopping (purple), parks (green), healthcare (red)
    3. Verify at most 2-3 per non-transit category are rendered
    4. take_screenshot → capture full POI dot set with category colors
  Expected: Up to 2-3 dots per non-transit category with correct color coding.

---

## Phase 2 — Radius Tier Expansion

### QA-04: Plus indicator visible at zoom ≥ 13 on selected pin
  Source: `spec.md` → "Radius tiers SHALL be expandable via plus indicator" → "Plus indicator signals expandable POI radius"
  Interaction type: visual / click
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. Zoom to level ≥ 13 on a selected pin
    2. Take snapshot → verify small (+) badge appears overlaid at top-right of the selected pin's PinScoreDial
    3. take_screenshot → capture plus indicator visual
  Expected: Plus badge appears on selected pin's score dial when zoom ≥ 13 and a higher radius tier is available.

### QA-05: Clicking plus expands from 400m to 800m radius
  Source: `spec.md` → "Radius tiers SHALL be expandable" → "Plus indicator signals expandable POI radius"
  Interaction type: click / visual
  MCP tools: click(uid), evaluate_script, wait_for, take_screenshot
  Steps:
    1. Select a pin at zoom ≥ 13, ensure plus badge is visible
    2. Take baseline snapshot counting visible POI dots
    3. Click the plus (+) badge on the selected pin
    4. Wait 500ms (state processing + re-render time)
    5. Evaluate script → verify radius tier changed from 400 to 800
    6. Take snapshot → verify more POI dots visible on map
    7. take_screenshot → capture expanded POI set
  Expected: Radius expands from 400m → 800m; additional POI dots appear on map.

### QA-06: Multi-tier expansion up to 1600m
  Source: `spec.md` → "Radius tiers SHALL be expandable" → "Multi-tier expansion up to 1600m"
  Interaction type: click / visual
  MCP tools: click(uid), evaluate_script, take_screenshot
  Steps:
    1. After expanding 400m → 800m via QA-05, verify plus badge persists if more POIs exist at 1600m
    2. Click plus again
    3. Wait 500ms
    4. Evaluate script → verify radius tier changed to 1600
    5. Verify plus indicator is now hidden (max tier reached)
    6. take_screenshot → capture fully expanded POI set
  Expected: Progressive expansion: 400m → 800m → 1600m. Plus indicator hidden at max tier.

---

## Phase 3 — Transit Labels & Legend

### QA-07: Transit station names appear at zoom ≥ 14
  Source: `spec.md` → "POI labels SHALL be transit-only at high zoom" → "Transit station names appear at high zoom"
  Interaction type: visual / evaluation_script
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Zoom to ≥ 14 on a selected pin with transit POIs
    2. Take snapshot → verify transit station name labels (e.g., "72 St") visible next to blue dots
    3. Verify no labels for non-transit category dots
    4. take_screenshot → capture transit labels
  Expected: Transit station names appear as labels at zoom ≥ 14. Non-transit POIs remain unlabeled.

### QA-08: Category legend in bottom-left corner
  Source: `spec.md` → "POI labels SHALL be transit-only at high zoom" → "Category legend in bottom-left corner"
  Interaction type: visual
  MCP tools: take_snapshot, take_screenshot
  Steps:
    1. Select an apartment pin so POI dots are displayed
    2. Take snapshot → verify a fixed legend component exists in bottom-left corner of map viewport
    3. Verify legend shows colored swatches for all categories: transit (blue), dining (orange), shopping (purple), parks (green), healthcare (red)
    4. Verify legend is positioned above Leaflet attribution controls
    5. take_screenshot → capture legend
  Expected: Category color legend fixed in bottom-left; all 5 category swatches visible with names.

---

## Phase 4 — Theme & Verification

### QA-09: Dark theme rendering with POI dots
  Source: design.md → "POI category colors visible in both themes"
  Interaction type: emulation / visual
  MCP tools: emulate(colorScheme='dark'), take_screenshot, take_snapshot
  Steps:
    1. emulate(colorScheme='dark')
    2. Select an apartment pin to show POI dots
    3. Take screenshot → verify all POI dots, cluster icons, and legend visible against dark background
    4. Verify text contrast sufficient for legend labels
    5. emulate() → clear emulation
  Expected: All POI elements render correctly in dark theme; no invisible elements or broken contrast.

### QA-10: Build verification (TypeScript compilation)
  Source: `spec.md` → "Verification Gate" → "Build and spec compliance"
  Interaction type: build / terminal
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && npm run build
    2. Verify no TypeScript errors after adding markercluster dependency and POI rendering changes
  Expected: Clean build with zero TypeScript compilation errors.

### QA-11: OpenSpec validation
  Source: `spec.md` → "Verification Gate" → "Build and spec compliance"
  Interaction type: spec compliance
  MCP tools: bash (terminal)
  Steps:
    1. cd frontend-v2 && rtk openspec validate --type change poi-visualization-layer
    2. Verify all spec requirements pass validation
  Expected: All scenarios from every requirement pass.

---

## Summary

| Phase | Capability | Tasks | Scope |
|-------|-----------|-------|-------|
| 1 | POI Data & Marker Rendering | QA-01, QA-02, QA-03 | nearbyPOIs data, transit cluster, category limits |
| 2 | Radius Tier Expansion | QA-04, QA-05, QA-06 | Plus indicator, 400→800→1600 expansion |
| 3 | Transit Labels & Legend | QA-07, QA-08 | High-zoom labels, category color legend |
| 4 | Theme & Verification | QA-09, QA-10, QA-11 | Dark theme, build, OpenSpec validation |

**Total: 11 scenarios across 4 phases**
