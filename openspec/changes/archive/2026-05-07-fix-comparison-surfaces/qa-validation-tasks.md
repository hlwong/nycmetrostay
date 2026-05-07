# QA Validation — fix-comparison-surfaces

**Generated from:** `openspec/changes/fix-comparison-surfaces/specs/apartment-comparison-workbench/spec.md`
**Date:** 2026-05-06
**Frontend URL:** http://localhost:5173/
**Viewport:** Desktop only (1440×900 minimum)

---

## Phase 1 — CompareSheet delta comparison

### QA-01: Lowest rent highlighted in green

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Comparison view highlights deltas between apartments"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2+ apartments (via Compare button in header or DataTable)
  3. `wait_for(["CompareSheet"])`
  4. `take_snapshot` → find rent values for each apartment
  5. `take_screenshot` → capture full CompareSheet
- **Expected:** The apartment with the lowest rent shows green highlight (text color, border, or background indicator). Use actual mock data to identify which to highlight. Example: 2296 Adam Clayton Powell Jr Blvd ($3,100) is cheaper than 145 Bergen St ($3,950).

### QA-02: Highest score displayed in bold

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Comparison view highlights deltas between apartments"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2+ apartments
  3. `take_snapshot` → find score values
  4. `evaluate_script` → check `font-weight` computed style on highest score
  5. `take_screenshot`
- **Expected:** The apartment with the highest `finalDecisionScore` has bold font-weight (700 vs 400). Use actual mock data: 145 Bergen St (score 88) vs 2296 Adam Clayton Powell Jr Blvd (score 50). Bergen St should be bold.

### QA-03: Shared amenities subdued, unique amenities highlighted

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Comparison view highlights deltas between apartments"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2+ apartments
  3. `take_snapshot` → find amenity lists for each apartment
  4. `take_screenshot`
- **Expected:** Amenities that appear in both apartments are rendered in a subdued/muted style. Amenities unique to one apartment have a visible highlight indicator (blue dot, badge, or accent color).

### QA-04: CompareSheet layout visually distinct from DetailsDialog

- **Source:** `specs/apartment-comparison-workbench/spec.md` → design.md D2
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2 apartments
  3. `take_screenshot` → capture CompareSheet
  4. Close CompareSheet
  5. Open ApartmentDetailsDialog (click a row or pin)
  6. `take_screenshot` → capture DetailsDialog
- **Expected:** The two dialogs are visually distinct at a glance. CompareSheet uses a more compact card layout (multiple apartments side-by-side). DetailsDialog uses a single-column, fuller layout.

---

## Phase 2 — Remove "Map linked" badge

### QA-05: No "Map linked" badge in ApartmentDetailsDialog

- **Source:** `tasks.md` → task 4.1
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row or pin to open DetailsDialog
  3. `wait_for(["ApartmentDetailsDialog", "Details"])`
  4. `take_snapshot` → search for "Map linked" text
  5. `take_screenshot`
- **Expected:** No "Map linked" badge or text visible in ApartmentDetailsDialog. The a11y tree does not contain "Map linked" text.

### QA-06: No "Map linked" badge in CompareSheet

- **Source:** `tasks.md` → task 4.2
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2 apartments
  3. `wait_for(["CompareSheet"])`
  4. `take_snapshot` → search for "Map linked" text
  5. `take_screenshot`
- **Expected:** No "Map linked" badge or text visible in CompareSheet. The a11y tree does not contain "Map linked" text.

---

## Phase 3 — Status badge colors

### QA-07: Status badge colors correct in CompareSheet

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Workflow status badges use distinct colors"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2+ apartments
  3. `take_snapshot` → find status badges and their CSS classes
  4. `evaluate_script` → check badge variant class on each status
  5. `take_screenshot`
- **Expected:** Status badges use correct coloring: new=gray, maybe=yellow, toured=blue, shortlist=green, rejected=red. Each maps to a shadcn badge variant that produces the correct color.

### QA-08: Status badge colors correct in ApartmentDetailsDialog

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Workflow status badges use distinct colors"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment to open DetailsDialog
  3. `take_snapshot` → find status badge in dialog
  4. `evaluate_script` → check badge variant class
  5. `take_screenshot`
- **Expected:** Status badge in DetailsDialog uses correct color per `getStatusBadgeVariant()`.

### QA-09: Status badge colors correct in DataTable status column

- **Source:** `tasks.md` → task 2.3
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `evaluate_script`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. `take_snapshot` → find status column badges in DataTable rows
  3. `evaluate_script` → check badge variant class on each row's status
  4. `take_screenshot` → capture DataTable with visible status column
- **Expected:** Status badges in DataTable status column use correct colors per `getStatusBadgeVariant()`.

---

## Phase 4 — Unused field surfacing in detail dialog

### QA-10: positiveTags render as green badges

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Detail dialog shows tags and review data"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row to open DetailsDialog
  3. `take_snapshot` → search for positiveTags section, check if rendered as green badges
  4. `take_screenshot`
- **Expected:** If the apartment has `positiveTags`, they render as green/colored badges in a read-only section. If no tags exist, the section is absent (no empty container).

### QA-11: warningTags render as amber badges

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Detail dialog shows tags and review data"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row to open DetailsDialog
  3. `take_snapshot` → search for warningTags section, check if rendered as amber badges
  4. `take_screenshot`
- **Expected:** If the apartment has `warningTags`, they render as amber/yellow badges. If no tags exist, the section is absent.

### QA-12: Review ratings show when post-tour data exists

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Detail dialog shows tags and review data"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row to open DetailsDialog
  3. `take_snapshot` → search for review rating fields (layoutSpaceRating, buildingCommonRating, etc.)
  4. `take_screenshot`
- **Expected:** If the apartment has post-tour review ratings, they display as labeled numeric values (e.g., "Layout: 4/5"). If no review data, the section is absent.

### QA-13: Freshness indicator shows when data is stale

- **Source:** `specs/apartment-comparison-workbench/spec.md` → "Detail dialog shows tags and review data"
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row to open DetailsDialog
  3. `take_snapshot` → search for "Data may be stale" text or freshness timestamp
  4. `take_screenshot`
- **Expected:** If `displayContextStale` is true for the apartment, an amber "Data may be stale" badge is visible. If false, the most recent refresh timestamp is shown instead.

### QA-14: Source info displays when present

- **Source:** `tasks.md` → task 5.3
- **Interaction type:** visual
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `take_screenshot`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row to open DetailsDialog
  3. `take_snapshot` → search for source name, source listing ID text
  4. `take_screenshot`
- **Expected:** If `sourceName` or `sourceListingId` exist on the apartment, they display as a read-only text section in the detail dialog. If absent, the section is absent.

---

## Phase 5 — Score display validation

### QA-15: CompareSheet uses finalDecisionScore

- **Source:** `tasks.md` → task 1.2
- **Interaction type:** visual + validation
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `evaluate_script`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Open CompareSheet with 2+ apartments (e.g., 145 Bergen St and 2296 Adam Clayton Powell Jr Blvd)
  3. `take_snapshot` → find score values displayed for each apartment
  4. `evaluate_script` → verify values match `finalDecisionScore`, NOT `searchFitScore`
- **Expected:** Scores shown in CompareSheet match actual `finalDecisionScore` values from mock data. Not the old `searchFitScore`. Do NOT assume specific numeric values — verify against the actual data.

### QA-16: ApartmentDetailsDialog uses finalDecisionScore

- **Source:** `tasks.md` → task 1.1
- **Interaction type:** visual + validation
- **MCP tools:** `take_snapshot`, `click`, `wait_for`, `evaluate_script`
- **Steps:**
  1. Navigate to `http://localhost:5173/`
  2. Click an apartment row to open DetailsDialog
  3. `take_snapshot` → find score value in dialog
  4. `evaluate_script` → verify value matches `finalDecisionScore` (not `searchFitScore`)
- **Expected:** Score shown in ApartmentDetailsDialog matches `finalDecisionScore` for that apartment. 145 Bergen St should show 88, not 94 (its `searchFitScore`).

---

## Summary

Total: 16 QA tasks across 5 phases.
