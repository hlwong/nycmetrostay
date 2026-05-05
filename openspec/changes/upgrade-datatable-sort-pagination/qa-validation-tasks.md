# QA Validation Tasks — upgrade-datatable-sort-pagination

**Change:** `upgrade-datatable-sort-pagination`
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only
**Source spec:** `specs/apartment-data-table/spec.md`

---

## Phase 1 — Column Sorting

### QA-S01: Column header toggles sort direction
- **Source:** spec § "Column headers SHALL sort rows on click"
- **Interaction type:** click
- **MCP tools:** `take_snapshot`, `click(uid)`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Load http://localhost:5173/
  2. Take baseline snapshot → note first row address and rent
  3. `click(uid)` → click "Rent" column header
  4. Wait 300ms
  5. `evaluate_script` → verify first row has lowest rent
  6. `click(uid)` → click "Rent" header again
  7. Wait 300ms
  8. `evaluate_script` → verify first row has highest rent
  9. `click(uid)` → click "Rent" header a third time
  10. Wait 300ms
  11. `evaluate_script` → verify sort direction indicator is absent (cleared)
- **Expected:** First click sorts ascending, second click descending, third click clears.

### QA-S02: Sort indicator appears on active column
- **Source:** spec § "Active sort column shows visual indicator"
- **Interaction type:** visual
- **MCP tools:** `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Click "Score" column header
  2. `evaluate_script` → check for sort indicator classes/aria-sort on Score header
  3. Click "Rent" column header
  4. `evaluate_script` → verify Score no longer has sort indicator, Rent does
- **Expected:** Active column shows sort indicator (text arrow or aria-sort attribute); previously sorted column returns to neutral.

### QA-S03: Sorting one column clears sort on other columns
- **Source:** spec § "Sorting one column clears sort on other columns"
- **Interaction type:** click
- **MCP tools:** `click(uid)`, `evaluate_script`
- **Steps:**
  1. Click "Rent" header to sort ascending
  2. `evaluate_script` → verify rows sorted by rent ascending
  3. Click "Score" header
  4. `evaluate_script` → verify rows sorted by score descending, rent order is no longer primary
- **Expected:** Only one active sort column at a time.

## Phase 2 — Pagination

### QA-S04: Pagination appears when rows exceed page size
- **Source:** spec § "Datatable SHALL paginate when row count exceeds page size"
- **Interaction type:** visual
- **MCP tools:** `evaluate_script`, `take_snapshot`
- **Steps:**
  1. Count visible table rows
  2. If count ≤ 10 → skip with note: "Insufficient data for pagination testing — only N rows"
  3. If count > 10 → verify pagination controls (Next/Previous buttons, page indicator)
- **Expected:** Pagination controls hidden when ≤ page size.

### QA-S05: Pagination is hidden when rows fit on one page
- **Source:** spec § "Pagination is hidden when rows fit on one page"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`
- **Steps:**
  1. Verify no pagination controls visible when all rows fit on one page
- **Expected:** No pagination UI when row count ≤ 10.

## Phase 3 — Verification

### QA-V01: Build and type check
- **Source:** tasks.md § 3
- **MCP tools:** `bash`
- **Steps:**
  1. `cd /path/to/frontend-v2 && npm run build`
  2. Verify clean build
- **Expected:** Zero errors.

### QA-V02: OpenSpec validation
- **Source:** tasks.md § 3.4
- **MCP tools:** `bash`
- **Steps:**
  1. `rtk openspec validate --all`
  2. Verify all pass
- **Expected:** All validation passes.

---

## Summary

| Phase | Tasks | Scope |
|-------|-------|-------|
| Column Sorting | QA-S01..S03 | Sort toggle, indicator, single-column |
| Pagination | QA-S04..S05 | Show/hide pagination controls |
| Verification | QA-V01..V02 | Build + OpenSpec validation |
