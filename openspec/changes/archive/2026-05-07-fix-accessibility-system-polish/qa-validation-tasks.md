# QA Validation — fix-accessibility-system-polish

**Change:** fix-accessibility-system-polish
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only

---

## Phase 1 — Tooltips

### QA-01: Tooltips appear on side panel sections
  Source: design.md — "Tooltip priority list: Sidebar collapsible sections"
  Interaction type: hover
  MCP tools: hover, take_snapshot
  Steps:
    1. Navigate to localhost:5173
    2. hover over a sidebar collapsible section header
    3. take_snapshot → verify tooltip text appears
  Expected: Tooltip visible on hover with descriptive text
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-02: Tooltips appear on map popup buttons
  Source: design.md — "Tooltip priority list: Map popup buttons"
  Interaction type: hover
  MCP tools: click (select pin), hover, take_snapshot
  Steps:
    1. Click a map pin to open popup
    2. hover over "Maps" button
    3. take_snapshot → verify tooltip
    4. hover over "Commute" button
    5. take_snapshot → verify tooltip
  Expected: Tooltips on both map popup action buttons
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-03: Tooltip on disabled "Compare checked" button
  Source: design.md — "Disabled Compare button"
  Interaction type: hover
  MCP tools: hover, take_snapshot
  Steps:
    1. With < 2 apartments selected, hover over "Compare checked" button
    2. take_snapshot → verify tooltip explains why disabled
  Expected: Tooltip: "Select 2–3 apartments to compare"
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Disabled Button Visual Distinction

### QA-04: Disabled buttons visually distinct from enabled
  Source: design.md — "Disabled button styling"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. evaluate_script → compare opacity of disabled vs enabled outline buttons
    2. Verify disabled buttons have opacity < 1 (e.g., 0.5)
    3. Verify disabled buttons have `cursor: not-allowed`
  Expected: Clear visual and cursor distinction between states
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Keyboard Shortcut Hints

### QA-05: Keyboard shortcut hints visible
  Source: design.md — "Keyboard shortcut hints"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script
  Steps:
    1. take_snapshot → scan for `<kbd>` elements or shortcut text hints
    2. Verify ⌘K or Ctrl+K hint visible near sidebar toggle
    3. Verify Esc hint visible near dialog close
  Expected: Shortcut hints rendered in sidebar header and dialog areas
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
