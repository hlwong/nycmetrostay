# Oracle Review: `replace-shopping-pois-with-groceries`

## Summary

The change is well-scoped, internally consistent, and correctly identifies a real problem (generic retail noise on the map). The artifacts (proposal, design, spec, tasks) align well with each other and with the codebase. No blockers found.

**Verdict: Ready to implement with one minor spec clarification recommended.**

---

## Findings

### 1. [MEDIUM] Proposal claims "No Modified Capabilities" — arguably inaccurate

The proposal states:

> **Modified Capabilities**: None. No existing spec-level requirement changes.

While technically correct that no existing spec's _requirements_ are changing, this change modifies `classifyPOI()`, which is a core function documented in the `transit-poi-fetching` spec's scenarios:

> `classifyPOI()` returns `"subway"` … `classifyPOI()` returns `"train"` … `classifyPOI()` returns `"bus"`

Those transit scenarios are unchanged, but the function's overall behavior changes (unrecognized shops now return `""` instead of `"shopping"`). This isn't a conflict — the transit spec only covers transit tags — but anyone reading the proposal might incorrectly assume this is purely a frontend display change.

**Recommendation**: Either (a) add `transit-poi-fetching` as a modified capability with a note that the change is additive (new requirement about unrecognized shops), or (b) add a sentence to the proposal's Impact section acknowledging the classifier function change touches code documented in that spec. Accepted as-is is also fine — this is a documentation concern, not a correctness issue.

---

### 2. [LOW] Spec doesn't cover `categoryFallbacks` removal (task 1.2)

The tasks include:

> 1.2 Remove `"Shopping"` from `categoryFallbacks` slice

This backend change has no corresponding spec requirement or scenario. The `categoryFallbacks` slice controls which POI names skip Google Place ID resolution. Since "Shopping" POIs will no longer exist after task 1.1, the removal is logically correct, but the spec doesn't validate it.

**Recommendation**: Add a brief scenario to the first requirement in `grocery-focused-poi-display/spec.md`:

> #### Scenario: Shopping fallback is removed from Place ID resolution skip list
>
> - **WHEN** the `categoryFallbacks` slice is inspected
> - **THEN** `"Shopping"` is not present

Acceptable to skip — the change is logically implied by removing the classification.

---

### 3. [LOW] Library/museum/bookstore/airport routing is underspecified

The spec says:

> #### Scenario: Library and museum POIs are not force-routed to Grocery layer
>
> - **WHEN** a `library`, `museum`, `bookstore`, or `airport` POI point is rendered on the map
> - **THEN** it is NOT placed in the "Grocery" layer group

This is correct but incomplete. After the change, these types fall through to the final `else` in MapViewport's category routing, which assigns them to `cat = "dining"`. The design acknowledges this ("they'll still render as ungrouped markers" — actually, they'll render in the "Dining" group, not ungrouped).

The design says "they won't appear in any grouped layer" but the code path makes them appear in "dining". This is a minor inconsistency between the design document and the actual code behavior.

**Recommendation**: Either update the design to say "they fall to the Dining group" (accurately), or implement the change to truly leave them ungrouped (e.g., add a separate "Attractions" group or a `default` case that skips). The current approach (fall to Dining) is harmless — these are low-volume categories.

---

### 4. [LOW] Task 2.2 has a confusing ordering dependency

```
2.2 Remove ShoppingCartIcon and StorefrontIcon imports if no longer referenced
    (check: ShoppingCartIcon used in POILegend.tsx; only remove if legend
    is updated in task 4.1)
```

At the time task 2.2 runs (before task 4), `ShoppingCartIcon` is still used in `POILegend.tsx`. The task note correctly says to defer import removal, but this creates two touch-points for the same import cleanup (first in 2.2 partial, then in 4.2 final). Slightly inefficient but not incorrect.

**Recommendation**: Move all `ShoppingCartIcon` import cleanup to task 4.2 only. Keep `StorefrontIcon` removal check in 2.2 (it stays — used for bodega). Or just rely on `tsc --noEmit` to catch dead imports.

---

### 5. [GOOD] `interactive-map-view` spec already uses "Grocery", not "Shopping"

The existing spec for `interactive-map-view` lists toggleable POI categories as:

> Grocery, Pharmacy, Coffee, Restaurant, Gym, Park, Bar, and Subway

This change **improves** spec-implementation alignment — the code was using "Shopping" while the spec already said "Grocery". The rename in task 3.1 fixes a pre-existing mismatch. No conflict.

---

### 6. [GOOD] `supermarket` entries in frontend constants were dead code

The `supermarket` entries in `poi-constants.ts` (`POI_COLORS`, `CATEGORY_LABELS`, `POI_ICONS`) were unreachable — `classifyPOI()` maps `shop=supermarket` → `"grocery"`, so no POI point ever has `type: "supermarket"`. Removing these entries (task 2.1) is safe cleanup, not a behavioral change.

---

### 7. [INFORMATIONAL] No test for unrecognized shop regression prevention

The existing test `TestClassifyPOISeparatesCoffeeAndBar` verifies transit types, coffee/bar separation, and restaurant classification — but has no case for unrecognized shop types returning `""`. After this change, adding a test case like:

```go
if got := classifyPOI(map[string]string{"shop": "clothes"}); got != "" { ... }
```

would protect against accidental re-introduction of the catch-all.

**Recommendation**: Add this test case to task 1.3 alongside the Place ID resolution test update. Not blocking.

---

### 8. [INFORMATIONAL] Risk not in design: MapLayers group removal

The `MapLayers` component creates toggle controls based on the `categoryGroups` object in `MapViewport.tsx`. Currently the groups are: `transit`, `dining`, `shopping`, `parks`, `healthcare`, `pharmacy`. After the change, `shopping` is replaced by `grocery`. The `MapLayers` component will dynamically render a "Grocery" toggle instead of "Shopping". This is the desired behavior, but if any component caches or references the old "Shopping" group name, it would break.

**Recommendation**: No action needed — the `MapLayers` component dynamically reads from `categoryGroups`. Just note this in implementation.

---

## Artifact Alignment Check

| Aspect                              | Status                | Notes                                                   |
| ----------------------------------- | --------------------- | ------------------------------------------------------- |
| Proposal → Spec                     | ✅ Aligned            | One capability, 4 requirements, 8 scenarios             |
| Spec → Tasks                        | ✅ Aligned            | All 4 spec requirements map to tasks in groups 1-4      |
| Design → Tasks                      | ✅ Aligned            | All 4 design decisions map to task groups               |
| Tasks → Code                        | ✅ Verifiable         | Each task references specific file:line locations       |
| `transit-poi-fetching` spec         | ✅ No conflict        | Only covers transit sub-types in `classifyPOI()`        |
| `interactive-map-view` spec         | ✅ Improved alignment | Spec already says "Grocery"                             |
| `poi-interaction` spec              | ✅ No conflict        | Category-agnostic                                       |
| `route-based-location-scoring` spec | ✅ No conflict        | Never references "shopping"                             |
| Scoring logic                       | ✅ Unaffected         | `poiScoring()` already filters to grocery/pharmacy only |

---

## Recommendations Summary

| #   | Severity | Recommendation                                                                                                                                      |
| --- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Medium   | Clarify in proposal whether `transit-poi-fetching` is a modified capability, or add a note about `classifyPOI()` behavior change. Acceptable as-is. |
| 2   | Low      | Optionally add spec scenario for `categoryFallbacks` removal.                                                                                       |
| 3   | Low      | Fix design statement "won't appear in any grouped layer" → "falls to Dining group" (or implement ungrouped).                                        |
| 4   | Low      | Consolidate `ShoppingCartIcon` import removal into task 4.2 only.                                                                                   |
| 7   | Info     | Add unrecognized-shop test case for regression prevention.                                                                                          |

**None of these are blockers.** The change is sound and ready to implement.
