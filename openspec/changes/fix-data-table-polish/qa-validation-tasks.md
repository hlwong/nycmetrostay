# QA Validation — fix-data-table-polish

**Change:** fix-data-table-polish  
**Frontend URL:** http://localhost:5173/  
**Viewport:** Desktop only  

---

## Phase 1 — Transit Column Display

### QA-01: Transit column shows full descriptions
  Source: specs/apartment-data-table/spec.md → "Transit column shows full transit description"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script
  Steps:
    1. Navigate to localhost:5173
    2. take_snapshot → locate Transit column header
    3. evaluate_script → read innerText of first row's transit cell
    4. Verify text matches "1m subway / 15m commute" (not "1m" or "On")
  Expected: Full transit description without truncation
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-02: Transit column handles missing commute
  Source: specs/apartment-data-table/spec.md → "Transit column shows full transit description"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. evaluate_script → check all transit cell values in table
    2. Verify no truncated values exist (no bare "Xm" or "On")
  Expected: All transit values are either full descriptions or "—"
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Comparison Labels

### QA-03: Collapsed header shows "compared"
  Source: specs/apartment-data-table/spec.md → "Comparison count labels SHALL be consistent"
  Interaction type: visual
  MCP tools: take_snapshot, evaluate_script, click
  Steps:
    1. Select 2 apartments via checkboxes
    2. Click Collapse button
    3. evaluate_script → read collapsed header badge text
    4. Verify text is "2/3 compared" (not "2/3 checked")
  Expected: "N/3 compared" in collapsed state
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-04: Expanded footer shows "compared"
  Source: specs/apartment-data-table/spec.md → "Comparison count labels SHALL be consistent"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. Expand the datatable if collapsed
    2. evaluate_script → read footer badge text
    3. Verify text is "N/3 compared" matching collapsed state
  Expected: Same terminology in expanded and collapsed states
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Keyboard Accessibility

### QA-05: Enter key selects apartment
  Source: specs/apartment-data-table/spec.md → "Data table rows SHALL be keyboard-accessible"
  Interaction type: keyboard
  MCP tools: take_snapshot, press_key, evaluate_script
  Steps:
    1. take_snapshot → get current selected apartment
    2. Tab to a different table row
    3. press_key Enter
    4. take_snapshot → verify selected apartment changed
  Expected: Enter on focused row selects that apartment
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-06: All rows show pointer cursor
  Source: specs/apartment-data-table/spec.md → "All rows show pointer cursor"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. evaluate_script → check cursor style on all table rows
    2. Verify all have `cursor: pointer` (including first row)
  Expected: No row has `cursor: auto`
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 4 — Bug Fix Verification

### QA-07: No nested-button console errors
  Source: design.md → "Fix nested button by making CollapsibleTrigger the only button"
  Interaction type: visual
  MCP tools: list_console_messages
  Steps:
    1. Collapse the datatable
    2. Expand the datatable
    3. list_console_messages(types=["error","warn"])
    4. Verify no messages about nested `<button>` or hydration errors
  Expected: Zero console errors from collapse/expand interaction
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-08: Compare set never exceeds 3
  Source: design.md → "Deduplicate limitCompareSelection"
  Interaction type: click
  MCP tools: take_snapshot, click, evaluate_script
  Steps:
    1. take_snapshot → locate checkboxes for all rows (12 apartments available)
    2. Click 4+ checkboxes in sequence
    3. evaluate_script → read compare count badge
    4. Verify count never shows > 3
  Expected: Compare set maxes at 3 items
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-09: Keyboard Tab navigation moves through table cells (N5)
  Source: specs/apartment-data-table/spec.md → "Data table rows SHALL be keyboard-accessible"
  Interaction type: keyboard
  MCP tools: take_snapshot, press_key, evaluate_script, take_screenshot
  Steps:
    1. Navigate to localhost:5173
    2. Click into table to focus first row
    3. press_key Tab → focus moves to next cell/row
    4. take_snapshot → verify focused element changed
    5. Repeat Tab 5+ times → verify focus cycles through rows in logical order
  Expected: Tab key navigates through table cells in logical left-to-right, top-to-bottom order. Focus indicator visible on each cell. No cells trap focus.
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-10: Escape key closes popup from focused cell (N5)
  Source: tasks.md → keyboard accessibility tasks
  Interaction type: keyboard
  MCP tools: take_snapshot, press_key, evaluate_script
  Steps:
    1. Tab to a table cell that opens a popup/action on click
    2. press_key Enter → open popup (if applicable)
    3. press_key Escape
    4. take_snapshot → verify popup closed, focus returns to table
  Expected: Escape closes any open popup/dialog and returns focus to trigger element
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
