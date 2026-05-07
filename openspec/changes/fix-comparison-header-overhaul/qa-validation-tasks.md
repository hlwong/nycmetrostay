# QA Validation — fix-comparison-header-overhaul

**Change:** fix-comparison-header-overhaul
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only

---

## Phase 1 — Best Score

### QA-01: Best Score uses finalDecisionScore
  Source: specs/apartment-comparison-workbench/spec.md — "Header shows best final decision score"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script
  Steps:
    1. Navigate to localhost:5173
    2. evaluate_script → compute max(finalDecisionScore) across all apartments
    3. take_snapshot → read "Best Score" header value
    4. Verify the displayed value matches the computed max(finalDecisionScore)
  Expected: Best Score matches finalDecisionScore math
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Status Badge Colors

### QA-02: Workflow status badges have distinct colors
  Source: specs/apartment-comparison-workbench/spec.md — "Workflow status badges use distinct colors"
  Interaction type: visual
  MCP tools: take_screenshot, evaluate_script
  Steps:
    1. take_screenshot → capture badge colors
    2. evaluate_script → read className or computed styles of status badges
    3. Verify "Shortlist" badge is green, "Toured" is blue, "New" is gray, etc.
  Expected: Different statuses have visually distinct badge colors
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Header Layout

### QA-03: SectionCards header not cluttered, no misleading badges
  Source: design.md — "Remove non-actionable badges"
  Interaction type: visual
  MCP tools: take_screenshot, evaluate_script
  Steps:
    1. take_screenshot → capture full header bar
    2. evaluate_script → verify non-interactive badges have cursor:default (not pointer)
    3. Verify metric groups have consistent spacing
  Expected: Clean header layout, only actionable elements have pointer cursor
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 4 — CompareSheet Delta Comparison

### QA-04: CompareSheet shows delta highlighting
  Source: specs/apartment-comparison-workbench/spec.md — "Comparison view highlights deltas"
  Interaction type: visual
  MCP tools: take_screenshot, click, evaluate_script
  Steps:
    1. Select 2 apartments for comparison
    2. Open CompareSheet
    3. take_screenshot → verify green highlight on lowest rent
    4. verify bold text on highest score
  Expected: Visual delta differences visible between apartments
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-05: CompareSheet ≠ DetailsDialog (visually distinct)
  Source: design.md — "Make CompareSheet visually distinct from DetailsDialog"
  Interaction type: visual
  MCP tools: take_screenshot (both views side by side)
  Steps:
    1. Open ApartmentDetailsDialog → take_screenshot
    2. Open CompareSheet → take_screenshot
    3. Compare: should have different layout, information density, or card style
  Expected: Two views are visually distinguishable
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 5 — Map Linked Badge Removal

### QA-06: "Map linked" badge absent from both dialogs
  Source: design.md — "Remove Map linked badge"
  Interaction type: visual
  MCP tools: take_snapshot
  Steps:
    1. Open ApartmentDetailsDialog → take_snapshot → verify no "Map linked" text
    2. Open CompareSheet → take_snapshot → verify no "Map linked" text
  Expected: No "Map linked" badge anywhere
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
