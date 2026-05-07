# QA Validation — fix-table-map-layout

**Change:** fix-table-map-layout
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only

---

## Phase 1 — Split View Layout

### QA-01: Table and map visible simultaneously
  Source: specs/table-map-split-layout/spec.md — "Default split view"
  Interaction type: visual
  MCP tools: take_screenshot
  Steps:
    1. Navigate to localhost:5173
    2. take_screenshot → capture full viewport
    3. Verify DataTable renders in left panel
    4. Verify map renders in right panel
    5. Verify DataTable does NOT overlay the map (no pin/POI blocked)
  Expected: Both surfaces visible, no overlap
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-02: Resize handle drags panels
  Source: specs/table-map-split-layout/spec.md — "User resizes table panel"
  Interaction type: drag
  MCP tools: drag
  Steps:
    1. Locate the resize handle between panels
    2. Drag handle to the right (widen table)
    3. take_screenshot → verify table panel widened
    4. Drag handle to the left (narrow table, min 25%)
    5. take_screenshot → verify table at minimum width
  Expected: Panels resize smoothly, table stays within 25-50%
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Collapsed State

### QA-03: Collapsed table shows summary bar
  Source: specs/table-map-split-layout/spec.md — "Collapsed table shows summary"
  Interaction type: click
  MCP tools: click, take_screenshot
  Steps:
    1. Click collapse button on DataTable
    2. take_screenshot → verify narrow summary bar visible
    3. verify listing count visible
    4. verify comparison count "N/3 compared" visible
    5. verify map expanded to fill space
  Expected: Compact summary with expand affordance
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-04: Expand restores split view
  Source: specs/table-map-split-layout/spec.md — "Expanding restores split view"
  Interaction type: click
  MCP tools: click, take_screenshot
  Steps:
    1. From collapsed state, click expand button
    2. take_screenshot → verify split view restored
    3. verify table panel at previous width
  Expected: Split view restored at last width
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Map Responsiveness

### QA-05: Map resizes with panel changes
  Source: design.md — "Ensure Leaflet invalidateSize on resize"
  Interaction type: visual
  MCP tools: drag, evaluate_script
  Steps:
    1. evaluate_script → record current map dimensions
    2. Drag resize handle to change table panel width
    3. evaluate_script → verify map dimensions changed
    4. verify no grey/blank areas on map (Leaflet tiles re-rendered)
  Expected: Map fills available space, tiles re-render correctly
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
