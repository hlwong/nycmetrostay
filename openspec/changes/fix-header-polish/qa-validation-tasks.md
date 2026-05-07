# QA Validation — fix-header-polish

**Generated from:** `openspec/changes/fix-header-polish/specs/apartment-comparison-workbench/spec.md`
**Date:** 2026-05-06
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only (1440×900 minimum)

---

## Phase 1 — Header metrics and Best Score field

### QA-01: Best Score displays finalDecisionScore, not searchFitScore

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Header shows best final decision score"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Wait for DataTable to load with apartments (145 Bergen St has `finalDecisionScore` = 88, 2296 Adam Clayton Powell Jr Blvd has score = 50)
  3. `take_snapshot` → find "Best Score" header metric and its value
  4. `take_screenshot` → capture header area
- **Expected:** "Best Score" shows `max(finalDecisionScore)` = 88 (145 Bergen St). Verify against actual mock data — do NOT use hardcoded 71 or 49. Read the scores from the running app and confirm they match `finalDecisionScore`, not `searchFitScore`.

### QA-02: Non-actionable badges removed from read-only metric groups

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Header shows compare navigation button" + design.md D2
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. `take_snapshot` → inspect header SectionCards for any badges labeled "Live" or "Match"
  3. `take_screenshot` → capture full header width
- **Expected:** No "Live" or "Match" badges visible. Read-only metric groups (Listings, Median Rent, Best Score, Workspace Status) display labels only — no badges.

### QA-03: Hover on read-only metrics shows no transition/animation

- **Source:** `specs/apartment-comparison-workbench/spec.md` → design.md D2, D3
- **Interaction type:** hover
- **MCP tools:** `take_snapshot`, `hover`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. `take_snapshot` → find uid of read-only metric text (e.g., "Listings: 2" or "Median Rent")
  3. `hover(uid)` → hover over read-only metric
  4. Wait 200ms
  5. `take_screenshot` → capture visual state
- **Expected:** No opacity/scale/color animation on hover. Element appearance remains unchanged.

### QA-04: Scan/Focus buttons are actual buttons or removed

- **Source:** `design.md` → D2, D3
- **Interaction type:** visual + click
- **MCP tools:** `take_snapshot`, `click`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. `take_snapshot` → find "Scan" and "Focus" in the a11y tree
  3. If they exist as buttons (`<button>` role): `click(uid)` → verify something happens (or doesn't error)
  4. `take_screenshot`
- **Expected:** Scan/Focus either render as `<Button variant="outline">` with actual click handlers, or are completely removed from the DOM. They are NOT rendered as plain badges with cursor:pointer.

---

## Phase 2 — Compare navigation button

### QA-05: "Compare (N)" button renders in header with count

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Header shows compare navigation button"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. In DataTable, check 2 apartments (click checkboxes to select for comparison)
  3. `take_snapshot` → find "Compare" button in header section
  4. `take_screenshot` → capture header area with Compare button
- **Expected:** A "Compare (2)" button is visible in the section-cards header row. Shows the count of selected apartments.

### QA-06: "Compare (N)" disabled when compare set is empty

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Header shows compare navigation button" (empty set scenario)
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Ensure no apartments are checked for comparison in DataTable
  3. `take_snapshot` → find "Compare" button and check its disabled state
  4. `take_screenshot`
- **Expected:** "Compare" button is disabled (grayed out, non-clickable). Shows "(0)" or no count suffix.

### QA-07: "Compare (N)" click opens CompareSheet

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Header shows compare navigation button"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Check 2 apartments in DataTable for comparison
  3. `take_snapshot` → find Compare button uid
  4. `click(uid)` → click Compare button
  5. `wait_for(["CompareSheet", "Comparing"])` → wait for CompareSheet to appear
  6. `take_screenshot` → capture CompareSheet dialog
- **Expected:** CompareSheet opens with the selected apartments displayed. CompareSheet shows both checked apartments.

### QA-08: DataTable "Compare checked" button still works

- **Source:** `tasks.md` → task 4.4
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Check 2 apartments in DataTable
  3. `take_snapshot` → find the DataTable's "Compare checked" button uid
  4. `click(uid)` → click it
  5. `wait_for(["CompareSheet"])`
  6. `take_screenshot`
- **Expected:** DataTable's original compare button still works and opens the same CompareSheet. Verifies backward compatibility.

---

## Phase 3 — getStatusBadgeVariant utility

### QA-09: getStatusBadgeVariant returns correct variants via unit test

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Workflow status badges use distinct colors"
- **Interaction type:** visual (unit test)
- **MCP tools:** `evaluate_script` (to trigger test runner results)
- **Steps:**
  1. Run tests: `cd frontend-v2 && npx vitest run --reporter=verbose` (outside browser)
  2. Look for `getStatusBadgeVariant` test results in output
- **Expected:** All 5 status mappings pass: new→gray, maybe→yellow, toured→blue, shortlist→green, rejected→red.

---

## Phase 4 — SectionCards layout verification

### QA-10: Consistent spacing between metric groups

- **Source:** `tasks.md` → task 3.5
- **Interaction type:** visual
- **MCP tools:** `take_screenshot`, `evaluate_script`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. `take_screenshot` → capture full header width
  3. `evaluate_script` → inspect computed gap/margin between metric groups
- **Expected:** Metric groups have consistent spacing (flex gap or margin). No crowding or excessive gaps between groups.

### QA-11: No misleading cursor:pointer on non-interactive elements

- **Source:** `specs/apartment-comparison-workbench/spec.md` → tasks.md task 3.3
- **Interaction type:** visual + DOM inspection
- **MCP tools:** `take_snapshot`, `evaluate_script`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. `evaluate_script`: query read-only metric elements for `cursor` computed style
  3. `take_snapshot` → verify no non-interactive headers have pointer cursor
- **Expected:** Read-only metrics (Listings count, Median Rent, Best Score, Workspace Status) have `cursor: default` or no cursor override. Only Scan/Focus buttons (if present) have `cursor: pointer`.

---

## Summary

Total: 11 QA tasks across 4 phases.
