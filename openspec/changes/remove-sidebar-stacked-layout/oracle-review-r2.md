# Oracle Re-Review (Round 2): `remove-sidebar-stacked-layout`

**Verdict:** ✅ **PASS** — all 4 issues from Round 1 resolved. No new issues found.

---

## Round 1 Issue Resolution

### Issue 1: FilterPopover component split ✅ RESOLVED

**Then:** Tasks said popover should contain "same content as current sidebar FilterPopover" — including inline controls that are already in the bar.

**Now:** Tasks 1.1–1.2 properly split FilterPopover into inline controls (search, sort, bedrooms, price range) and advanced accordion section (amenities, transit, exclusions). Task 2.1 creates InlineFilterBar composing both parts. Clear separation.

### Issue 2: "Save filter set" button placement ✅ RESOLVED

**Then:** No spec or task mentioned where the button goes.

**Now:** 
- Spec: `inline-filter-bar/spec.md` has a new scenario — "Save filter set button in More filters popover" — confirming it's in the popover.
- Task 1.2: "Move 'Save filter set' button into the advanced accordion section."
- Task 2.2: Wire "More filters" popover to include "Save filter set" button.

Placement is correct — the button saves the filter configuration that lives in the "More filters" popover's accordion sections.

### Issue 3: ApartmentDataTable in proposal Impact ✅ RESOLVED

**Then:** Proposal Impact listed `ApartmentDataTable (action bar updated)` but no tasks modified it.

**Now:** Replaced with `FilterPopover.tsx (split into inline + accordion sections), ScoringConfigPanel.tsx (redesign to flat layout)`. Reflects actual work.

### Issue 4: "Scoring changes persist" scenario nesting ✅ RESOLVED

**Then:** Scenario was nested under the visual style requirement.

**Now:** Moved under "Scoring SHALL be accessible via popover button" — the accessibility/behavioral requirement. Correct placement.

---

## Edge Case Resolution

| Edge Case | Status | Evidence |
|-----------|--------|----------|
| Narrow layout path | ✅ Covered | Spec: "Filter bar SHALL render in both layout modes" + scenario. Task 5.3: render in both wide and narrow paths. |
| ScoringConfigPanel remount | ✅ Addressed | Task 3.4: "Ensure config doesn't reload unnecessarily on popover reopen." `useEffect([], load)` on the panel triggers reload on remount. Options: `keepMounted` on popover or accept reload. Documented. |
| app-sidebar.test.tsx | ✅ No action needed | File does not exist in codebase. Task 6.2 correctly checks but won't find anything. |
| cacheAvailable dead prop | ✅ Covered | Task 5.5: "Remove `cacheAvailable` prop and related cache badge references." Prop is only used in `app-sidebar.tsx` (being removed). Verified via grep — no other references. |

---

## Spec Completeness

### inline-filter-bar/spec.md ✅

All requirements covered:
- Filter bar location + contents
- Inline controls (search, sort, bedrooms, price)
- "More filters" popover (amenities, transit, exclusions, save button)
- Narrow layout compatibility
- No cache badge

5 requirements, 10 scenarios. Complete.

### scoring-popover/spec.md ✅

All requirements covered:
- Popover accessibility + persistence
- Visual consistency with FilterPopover (flat layout, dividers, typography)

2 requirements, 3 scenarios. Complete.

### Delta specs ✅

- `sidebar-navigation-structure`: All 4 requirements REMOVED with reasons and migration notes.
- `site-header-sidebar-trigger`: 3 requirements REMOVED with reasons (SidebarTrigger, Separator). Title/count typography preserved.

---

## Design Consistency

Re-verified against updated codebase:

- `handleSaveFilters` at `App.tsx:337` calls `workspace.actions.saveFilters()` — unchanged. The "Save filter set" button in the new popover will call the same callback via `onSaveFilters` prop.
- `isNarrowLayout` at `App.tsx:106,416` controls two layout branches. Task 5.3 correctly requires InlineFilterBar in both.
- `cacheAvailable` only referenced in `app-sidebar.tsx` (lines 44,64,157). Removing the sidebar file removes all references. No leaks.

---

## Task Ordering

Correct dependency chain. Groups 1 and 3 are parallel (both modify source files independently). Group 4 is also parallel to 1/3. Group 5 depends on 2 (InlineFilterBar exists) + 3 + 4. Clean ordering.

---

## Risks Re-assessed

- **ScoringConfigPanel reload on reopen**: Task 3.4 flags this. The panel loads via `useEffect([], load)` — if the popover unmounts on close, reopening triggers a refetch. Acceptable: scoring config is small, loads fast, and changes infrequently. If it becomes a UX issue, `keepMounted` on the Popover is a one-line fix.
- **No regression risk for existing filter behavior**: Same filter logic, same callbacks, just reorganized UI. Low risk.
- **Breaking change**: Sidebar removal is intentional. No backward compatibility needed.

---

## Summary

All 4 Round 1 issues resolved. All 4 edge cases addressed. Specs are complete and internally consistent. Task ordering is correct. No new issues found.

**Ready for implementation.**
