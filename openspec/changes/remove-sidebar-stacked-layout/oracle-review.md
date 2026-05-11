I don't have write access. Here's the review — I'll output it directly.

---

# Oracle Review: `remove-sidebar-stacked-layout`

**Verdict:** ⚠️ **PASS WITH NOTES** — decision consistency is strong, but three implementation gaps and one spec inconsistency need attention.

---

## Decision Consistency Check

All design decisions are consistent and well-reasoned:

| Decision | Alignment |
|----------|-----------|
| Filter bar below header, above map | ✅ Filters affect both map and table; placing them at the top makes the filter→result flow obvious |
| Inline vs popover split | ✅ Matches usage frequency — search/sort/beds/price used constantly; amenities/transit/exclusions less so |
| Scoring as separate button | ✅ Scoring is configuration, not filtering. Separate icon button maintains distinction |
| Remove cache badge | ✅ Internal detail, not user-actionable |
| Keep stacked layout | ✅ Already the primary layout |

---

## Drift / Contradiction Check

### 🔴 Issue 1: FilterPopover component split not addressed

The current `FilterPopover` renders ALL filters in one component. The spec splits them across an inline bar AND a "More filters" popover. Task 1.2 says the popover should contain "same content as current sidebar FilterPopover" — but that includes search/sort/bedrooms/price which are already inline.

**Fix:** Split `FilterPopover` into `InlineFilterControls` + `AdvancedFilterAccordion`, or add a mode prop. Document the split in tasks.

### 🟡 Issue 2: "Save filter set" button has no home

The FilterPopover has a "Save filter set" button at the bottom. Neither the inline bar spec nor the "More filters" popover spec mention it. It needs a explicit placement decision.

**Recommendation:** Move it into the "More filters" popover alongside the accordion sections it saves.

### 🟡 Issue 3: Proposal Impact mentions ApartmentDataTable — but tasks don't touch it

The proposal says `ApartmentDataTable (action bar updated)` but no tasks modify the table. The inline filter bar is a separate component above the map.

**Fix:** Remove `ApartmentDataTable` from proposal Impact.

### 🟡 Issue 4: "Scoring changes persist" scenario under wrong requirement

In `scoring-popover/spec.md`, the "Scoring changes persist" scenario is nested under the **visual style** requirement. It should be under the **accessibility** requirement since it's about behavior.

**Fix:** Move "Scoring changes persist" scenario under "Scoring SHALL be accessible via popover button."

---

## Missing Edge Cases

1. **Narrow layout path** — The app has an `isNarrowLayout` path. The filter bar must render in both layouts. Add note to task 4.
2. **ScoringConfigPanel state on reopen** — The panel loads config on mount. Closing/reopening the popover unmounts/remounts it, triggering a reload. Consider `keepMounted` or verify this is acceptable.
3. **`app-sidebar.test.tsx` cleanup** — Task 5.1 removes `app-sidebar.tsx` but doesn't check for test files.
4. **`cacheAvailable` dead prop** — After sidebar removal, check if `workspace.cacheAvailable` is still used.

---

## Task Ordering

✅ Correct. Dependencies: InlineFilterBar + ScoringConfigPanel redesign → SiteHeader → App.tsx → Cleanup → Validation.

---

## Recommendations

1. **Split FilterPopover** into inline + accordion components (or use mode prop). Document in tasks.
2. **Place "Save filter set"** in "More filters" popover. Add to spec.
3. **Fix issue 3** (remove table from Impact) and **issue 4** (move scenario).
4. **Check for `app-sidebar.test.tsx`** and add removal task if it exists.
5. **Verify ScoringConfigPanel** doesn't reload unnecessarily on popover reopen.