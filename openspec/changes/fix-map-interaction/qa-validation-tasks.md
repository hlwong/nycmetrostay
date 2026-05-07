# QA Validation — fix-map-interaction

**Change:** fix-map-interaction
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only

---

## Phase 1 — Placeholder Text Removal

### QA-01: No placeholder text in map header
  Source: design.md — "Remove placeholder text"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script
  Steps:
    1. Navigate to localhost:5173
    2. take_snapshot → scan all text on page
    3. Verify no text contains "Quiet context surface"
  Expected: Placeholder text absent from entire page
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Pin Click + Dblclick

### QA-02: Single click selects apartment
  Source: specs/map-viewport-interaction/spec.md — "Single click selects pin"
  Interaction type: click
  MCP tools: take_snapshot, evaluate_script, click
  Steps:
    1. take_snapshot → record current selected apartment from header
    2. Click on a different apartment pin
    3. take_snapshot → verify "Selected" header changed
  Expected: Different apartment selected after click
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-03: Double click opens detail dialog
  Source: specs/map-viewport-interaction/spec.md — "Double-click opens detail"
  Interaction type: double-click
  MCP tools: click (dblClick=true)
  Steps:
    1. Select an apartment pin
    2. double-click the same pin
    3. take_snapshot → verify detail sheet/dialog is open
  Expected: Apartment detail view visible after double-click
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Compare Toggle

### QA-04: +Compare adds apartment to set
  Source: specs/map-viewport-interaction/spec.md — "Add to compare from popup"
  Interaction type: click
  MCP tools: click, evaluate_script
  Steps:
    1. Click pin to open popup
    2. Click "+ Compare"
    3. evaluate_script → read compare count
    4. Verify count increased by 1
    5. Verify button text changed to "− Remove"
  Expected: Button toggles between add and remove states
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-05: −Remove removes apartment from set
  Source: specs/map-viewport-interaction/spec.md — "Remove from compare from popup"
  Interaction type: click
  MCP tools: click, evaluate_script
  Steps:
    1. With apartment already in compare set, click "− Remove" on popup
    2. evaluate_script → read compare count
    3. Verify count decreased
    4. Verify button text changed to "+ Compare"
  Expected: Apartment removed, button reverts to add state
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-06: Toast on compare add/remove
  Source: specs/map-viewport-interaction/spec.md — "Toast notifications SHALL confirm"
  Interaction type: click
  MCP tools: click, take_snapshot
  Steps:
    1. Click "+ Compare" on popup
    2. take_snapshot → verify toast appears
    3. Click "− Remove"
    4. take_snapshot → verify toast appears
  Expected: Toast notification for both add and remove
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 4 — Selected Pin Visual Feedback

### QA-07: Selected pin is visually distinct
  Source: specs/map-viewport-interaction/spec.md — "Selected pin renders with visual distinction"
  Interaction type: visual
  MCP tools: take_screenshot, click, take_screenshot
  Steps:
    1. take_screenshot → baseline "before" image (no selection)
    2. Click a pin to select it
    3. take_screenshot → "after" image
    4. Compare: selected pin should have highlight ring, larger size, or distinct color
  Expected: Visual difference between selected and unselected pins
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-08: Deselect clears pin highlight
  Source: specs/map-viewport-interaction/spec.md — "Deselecting clears pin highlight"
  Interaction type: click
  MCP tools: evaluate_script, take_screenshot
  Steps:
    1. Click pin → select
    2. Click empty map space → deselect
    3. take_screenshot → verify no pin is highlighted
  Expected: All pins in default state after deselect
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
