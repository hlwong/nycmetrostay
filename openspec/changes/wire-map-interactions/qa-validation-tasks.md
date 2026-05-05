# QA Validation Tasks — Wire Map Interactions (Implementation Gap Closure)

## Purpose
Chrome DevTools MCP-based validation of wire-map-interactions implementation gap scenarios. These close gaps left unimplemented in the original map-viewport-interaction change.

**Frontend setup:** `cd frontend-v2 && npm run dev` (Vite on localhost:5173)  
**QA tools:** chrome_devtools_click, evaluate_script, take_snapshot, take_screenshot

---

## Phase 1 — Pin Click Selection & Detail

### QA-01: Single click selects pin without drawer
Source: wire-map-interactions spec → "Single click selects pin and highlights table row" (MODIFIED from map-viewport-interaction)  
Interaction type: click
Steps:
  1. Take snapshot of current state (no selection visible)
  2. Identify first visible pin by uid from snapshot
  3. Click the pin element once
  4. Wait 500ms for any potential UI changes
  5. Evaluate JS: read `selectedId` from React app state — should equal clicked apartment's ID
  6. Verify NO drawer, dialog, or slide-over panel opened (no `.add-apartment-sheet`, no modal overlay)
  7. Take snapshot again to verify table row highlight (if visible in current view)
  8. Take screenshot of result state
Expected: selectedId set to clicked apartment's ID; corresponding datatable row highlighted; NO drawer/dialog/slide-over opens
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-02: Double-click opens read-only detail slide-over
Source: wire-map-interactions spec → "Double-click opens read-only detail slide-over" (MODIFIED from map-viewport-interaction)  
Interaction type: click (double)
Steps:
  1. Select a pin first (click any visible pin) — wait for card to appear
  2. Double-click the same pin element
  3. Wait 500ms for sheet animation
  4. Evaluate DOM: check if `.add-apartment-sheet` or equivalent class is present on page
  5. Verify sheet content shows apartment fields in read-only mode (no editable inputs)
  6. Verify rent is formatted as currency (e.g., "$2,850" pattern)
  7. Verify secondary-outline "Edit" button appears near address header
  8. Take screenshot of detail sheet
Expected: AddApartmentSheet opens on right side; all fields displayed read-only; rent in $X,XXX format; Edit button visible
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-03: Inline view-to-edit transition within mounted sheet
Source: map-viewport-interaction spec → "Inline view-to-edit transition" (referenced by wire-map-interactions)  
Interaction type: click
Steps:
  1. Open detail sheet via double-click on pin — wait for full render
  2. Take snapshot of sheet content — verify current mode is view/read-only
  3. Find and click the "Edit" button in the sheet header area (secondary-outline style)
  4. Wait 500ms for transition
  5. Verify same sheet panel remains mounted (not closed/reopened — no mount/unmount lifecycle change)
  6. Verify form fields are now editable inputs/textareas/selects instead of read-only display elements
  7. Take screenshot showing edit mode active
Expected: Sheet stays mounted; mode transitions from view to edit inline; same panel remains open with editable fields
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 2 — Compare Wire-up

### QA-04: Add to compare from floating card overlay on map
Source: wire-map-interactions spec → "Add to compare from floating card overlay on map" (MODIFIED from map-viewport-interaction)  
Interaction type: click
Steps:
  1. Select a pin (click any visible pin) — wait for floating card overlay to appear within MapViewport
  2. Take snapshot of card content — verify "Add to compare" button is present on the card
  3. Click the "Add to compare" button
  4. Wait 500ms for state update
  5. Evaluate JS: read `compareSelectedIds` from React app state — should include this apartment's ID
  6. Verify toast notification appears confirming addition (if applicable)
  7. Take screenshot of result state
Expected: "Add to compare" button visible on card; clicking adds apartment ID to compareSelectedIds[] via onCompareAdd prop; toast confirms if set reaches cap
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-05: Compare toast at cap (3 items)
Source: wire-map-interactions spec → "Add to compare from floating card overlay" (cap scenario)  
Interaction type: click + visual
Steps:
  1. Add 2 apartments to compare set — click "Add to compare" on two different pins, wait 500ms between each
  2. Select a third apartment and click "Add to compare" again
  3. Wait 500ms for UI update
  4. Evaluate DOM: check for toast/notification element presence in document
  5. Verify toast text mentions cap limit (e.g., "Maximum of 3 apartments", "Comparison set full")
  6. Evaluate JS: verify compareSelectedIds has exactly 3 items (not more)
Expected: Toast notification appears when attempting to add 4th apartment; comparison set remains at maximum of 3 items
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Summary Report Template

After executing all tasks, produce:

```markdown
=== QA VALIDATION REPORT ===
Date: [timestamp]
Change: wire-map-interactions
Frontend version: [commit hash or build info]

Phase 1 — Pin Click & Detail: X/3 PASS
Phase 2 — Compare Wire-up: X/2 PASS

TOTAL: X/5 scenarios passed, Z failed

=== FAILURES ===
[QA-XX] Scenario description:
  Spec says: <exact spec text from wire-map-interactions spec>
  What happened: <actual behavior observed via DOM + screenshot>
  Evidence: screenshot path + DOM snapshot excerpt
  Console errors: [list if any]
  Root cause hypothesis: <if identifiable>

=== RECOMMENDATIONS ===
1. Fix QA-XX by addressing root cause...
2. Consider updating spec if actual behavior is intentional...
3. Add Playwright smoke test for automated regression prevention...
```
