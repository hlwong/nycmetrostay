# QA Validation Tasks — poi-stacking-clusters

**Change:** poi-stacking-clusters  
**Specs:** specs/poi-marker-clustering/spec.md  
**Generated:** 2026-05-09  
**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only

---

## Phase 1 — POI Marker Clustering Rendering

### QA-01: Non-transit cluster groups render for categories with POIs

Source: specs/poi-marker-clustering/spec.md → "All POI categories use cluster groups" → "Non-transit markers are clustered"
Interaction type: visual
MCP tools: navigate*page, take_snapshot, list_network_requests, take_screenshot
Steps: 1. Navigate to localhost:5173 2. Switch to Map tab 3. Select an apartment with known POI data (Dining/Shopping/Parks/Healthcare/Pharmacy) 4. Verify map-data API request succeeds (list_network_requests → 200) 5. take_snapshot → confirm layer groups exist for all non-transit categories with POIs 6. take_screenshot → capture map with POI markers visible
Expected: Dining, Shopping, Parks, Healthcare, and Pharmacy markers each render inside MapMarkerClusterGroup wrapper
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

### QA-02: Same-location POIs show cluster badge and spiderfy on click

Source: specs/poi-marker-clustering/spec.md → "All POI categories use cluster groups" → "Same-location POIs cluster together"
Interaction type: click
MCP tools: take*snapshot, click(uid), take_screenshot, evaluate_script
Steps: 1. Navigate to an apartment with multiple Dining POIs at same/near-same coordinates (or reload from QA-01) 2. Zoom in to max zoom (18) where individual markers would be visible 3. take_screenshot → capture cluster badge for overlapping Dining markers 4. evaluate_script → verify cluster marker count ≥ 2 5. click(uid) on cluster badge 6. Wait 500ms for spiderfy animation 7. take_snapshot → verify individual spiderfied markers are now in the a11y tree 8. take_screenshot → capture spiderfied layout with individual markers visible and clickable
Expected: Cluster badge appears for overlapping POIs; click spiderfies markers so each is individually visible and clickable
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

### QA-03: Dispersed non-transit POIs render as individual markers (no cluster badge)

Source: specs/poi-marker-clustering/spec.md → "All POI categories use cluster groups" → "Dispersed non-transit POIs do not cluster"
Interaction type: visual
MCP tools: take*screenshot, evaluate_script
Steps: 1. Navigate to an apartment with non-transit POIs at clearly different locations 2. Zoom to level 15 3. evaluate_script → verify no cluster badges appear for non-transit categories (markers render individually) 4. take_screenshot → capture individual markers at separate locations
Expected: Dispersed POIs render as individual markers with no cluster badge
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

### QA-04: Dining cluster badge shows orange color

Source: specs/poi-marker-clustering/spec.md → "Cluster badges show per-category color" → "Dining cluster badge shows dining color"
Interaction type: visual
MCP tools: evaluate*script, take_screenshot
Steps: 1. Ensure at least 2 Dining POIs are close enough to cluster (same building) 2. evaluate_script → inspect cluster icon's style.backgroundColor or className for orange (#f97316) 3. take_screenshot → capture Dining cluster badge with orange background
Expected: Dining cluster badge background uses orange (#f97316)
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

### QA-05: Non-Dining cluster badges show correct per-category colors

Source: specs/poi-marker-clustering/spec.md → "Cluster badges show per-category color" → "Shopping/Parks/Healthcare/Pharmacy cluster badge" scenarios
Interaction type: visual
MCP tools: evaluate*script, take_screenshot
Steps: 1. For each non-Dining category that has ≥ 2 close POIs: verify cluster badge color 2. Shopping → evaluate_script for purple (#a855f7) 3. Parks → evaluate_script for green (#22c55e) 4. Healthcare → evaluate_script for red (#ef4444) 5. Pharmacy → evaluate_script for green (#22c55e) 6. take_screenshot → capture each category's cluster badge for visual reference
Expected: Each category's cluster badge uses its assigned color
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

---

## Phase 2 — Layer Toggle Preservation

### QA-06: Toggling Dining layer off hides Dining markers but keeps others

Source: specs/poi-marker-clustering/spec.md → "Category layer toggling is preserved" → "User toggles Dining layer off"
Interaction type: click
MCP tools: take*snapshot, click(uid), take_screenshot, wait_for
Steps: 1. Navigate to an apartment with Dining + other POI categories visible 2. take_snapshot → capture baseline state with all POI layers visible 3. Open MapLayersControl dropdown (click layers icon button) 4. take_snapshot → identify "Dining" checkbox uid 5. click(uid) → uncheck Dining 6. Wait 500ms for layer removal 7. take_snapshot → verify Dining markers/clusters gone from tree 8. take_screenshot → verify other categories (Transit, Shopping, etc.) still visible
Expected: Dining POI markers hidden; other categories remain visible
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

### QA-07: Toggling a non-transit layer on shows its markers

Source: specs/poi-marker-clustering/spec.md → "Category layer toggling is preserved" → "User toggles a non-transit layer on"
Interaction type: click
MCP tools: take*snapshot, click(uid), take_screenshot, wait_for
Steps: 1. From QA-06 state (Dining toggled off) 2. Open MapLayersControl dropdown 3. click(uid) → re-check Dining 4. Wait 500ms for layer addition 5. take_snapshot → verify Dining markers/clusters are back in tree 6. take_screenshot → verify Dining POI markers and any cluster badges appear
Expected: Parks POI markers (re-)appear when checked
Actual: *(filled during execution)\_
Verdict: PASS / FAIL

---

**Total scenarios:** 7 (QA-01 through QA-07)  
**Phases:** 2  
**Interaction types:** visual (4), click (3)
