# QA Validation — fix-forms-dead-code-data

**Change:** fix-forms-dead-code-data
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only

---

## Phase 1 — ErrorBanner

### QA-01: Error banner can be dismissed
  Source: design.md — "ErrorBanner dismiss — call setError(null)"
  Interaction type: click
  MCP tools: click, take_snapshot
  Steps:
    1. Trigger an error (e.g., refresh while backend is down, or force via console)
    2. take_snapshot → verify error banner visible
    3. Click dismiss button on error banner
    4. take_snapshot → verify banner disappeared
  Expected: Banner dismissed, error state cleared
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Duplicate Address

### QA-02: Duplicate address disables submit, error text visible
  Source: design.md — "Duplicate address — disable submit AND show error"
  Interaction type: fill, click
  MCP tools: fill, take_snapshot, click
  Steps:
    1. Open Add Apartment dialog
    2. fill address with "201 W 72nd St" (existing apartment address)
    3. take_snapshot → verify red error text "That address already exists."
    4. verify submit button is disabled
    5. Change address to "500 E 14th St"
    6. verify error text cleared, submit button enabled
  Expected: Submit disabled with duplicate, re-enabled when address changes
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Placeholders

### QA-03: Form fields have placeholder text
  Source: design.md — "Form placeholders"
  Interaction type: visual
  MCP tools: take_snapshot
  Steps:
    1. Open Add Apartment dialog in edit mode
    2. take_snapshot → verify "Listing URL" field has placeholder text
    3. verify "Detailed Note" textarea has placeholder text
  Expected: Both fields have descriptive placeholders
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 4 — Dead Code

### QA-04: No chart-area-interactive references, no empty divs
  Source: design.md — "Dead code removal"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. evaluate_script → verify no element matches "chart-area-interactive" component output
    2. Inspect site header → verify no empty hidden div
  Expected: No dead component rendering in DOM
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
