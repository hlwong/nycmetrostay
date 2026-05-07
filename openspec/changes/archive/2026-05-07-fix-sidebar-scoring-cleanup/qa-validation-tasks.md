# QA Validation — fix-sidebar-scoring-cleanup

**Change:** fix-sidebar-scoring-cleanup
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only

---

## Phase 1 — Scoring Config Layout

### QA-01: Sections collapsed by default, Commute Destination visible
  Source: specs/scoring-config-panel/spec.md — "Sections are collapsed by default"
  Interaction type: visual
  MCP tools: take_screenshot
  Steps:
    1. Navigate to localhost:5173
    2. Expand Scoring Config sidebar section
    3. take_screenshot → verify Budget/Bedrooms/Sqft sections are collapsed
    4. verify Commute Destination input is visible without scrolling
  Expected: Commute destination reachable, most sections collapsed
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 2 — Labels

### QA-02: Feature importance labels say "Required" and "Preferred"
  Source: specs/scoring-config-panel/spec.md — "Feature importance labels are non-misleading"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. Navigate to Scoring Config
    2. evaluate_script → read innerText of all importance dropdowns
    3. Verify labels are "Required", "Preferred", "Don't Care" (not "Must Have", "Nice to Have")
  Expected: Correct terminology
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

### QA-03: Spinbuttons have accessible labels
  Source: specs/scoring-config-panel/spec.md — "Number inputs have accessible labels"
  Interaction type: visual
  MCP tools: evaluate_script
  Steps:
    1. evaluate_script → check all `<input type="number">` in sidebar for `aria-labelledby` or `htmlFor` label
    2. Verify no unnamed number inputs
  Expected: All spinbuttons have programmatic labels
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 3 — Search

### QA-04: Search by neighborhood finds results
  Source: design.md — "matchesSearch — neighborhood support"
  Interaction type: fill
  MCP tools: fill, take_snapshot
  Steps:
    1. fill search input with "Upper West Side"
    2. take_snapshot → verify matching apartments shown
    3. Clear search → verify all apartments returned
  Expected: Neighborhood search returns results
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 4 — Bedroom Filter

### QA-05: "2BR+" label matches inclusive behavior
  Source: design.md — "Bedroom filter label — 2BR+"
  Interaction type: visual
  MCP tools: take_snapshot
  Steps:
    1. take_snapshot → read bedroom radio group labels
    2. Verify label says "2BR+" not just "2BR"
  Expected: Label communicates inclusive behavior
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL

## Phase 5 — Sort Dropdown

### QA-06: Sort dropdown keyboard accessible
  Source: (m6 fix)
  Interaction type: keyboard
  MCP tools: press_key, take_snapshot
  Steps:
    1. Tab to sort dropdown
    2. press_key Enter to open
    3. Arrow down to different option
    4. press_key Enter to select
    5. verify table sorted by new dimension
  Expected: Dropdown navigable via keyboard
  Actual: _(filled during execution)_
  Verdict: PASS / FAIL
