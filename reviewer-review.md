# Reviewer Review: `replace-shopping-pois-with-groceries`

## Verdict: ✅ Ready to implement — 2 LOW corrections recommended, no blockers

The change is well-scoped, internally consistent, and correctly addresses a real UX problem (retail noise). The four artifacts (proposal, design, spec, tasks) align well. The proposal explains why no existing spec requirements change; each task maps to a specific file:line location; the design decisions are sound and well-reasoned.

---

## Oracle Review Validation

### Finding 1: "No Modified Capabilities" claim — AGREED (MEDIUM, not blocking)

The oracle notes the proposal could clarify that `classifyPOI()` behavior changes even though no existing spec-level requirements change. I verified: the `transit-poi-fetching` spec only references `classifyPOI()` for transit sub-types (`subway`, `train`, `bus` at openspec/specs/transit-poi-fetching/spec.md:38-50) — none of which change. The proposal already acknowledges this: _"…they describe transit sub-type classification only — the shopping fallback was never spec'd."_ This is sufficient. The oracle's concern is about perception, not correctness. **No action needed**, but adding a brief note in the "Impact" section wouldn't hurt.

### Finding 2: `categoryFallbacks` removal not spec-covered — AGREED (LOW)

Tasks include 1.2 (remove `"Shopping"` from `categoryFallbacks`), but no spec scenario covers it. Verified the code at `backend/internal/integrations/poi.go:65` — the `categoryFallbacks` slice contains `"Shopping"` alongside `"Grocery"`, `"Bodega"`, etc. Since no POI will have `type="shopping"` after 1.1, the removal is logically correct. **Recommended fix**: add a scenario to the first requirement in `specs/grocery-focused-poi-display/spec.md` covering the fallback slice.

### Finding 3: Design says "won't appear in any grouped layer" — DISAGREE with oracle's characterisation; the issue is more specific

The oracle says the design is inaccurate. I verified the code path:

- **design.md:45**: says _"they won't appear in any grouped layer (acceptable — they're low-volume informational POIs)"_
- **Actual code** (`MapViewport.tsx`, the final `else` in the category routing): types not matching any prior condition fall to `cat = "dining"`

Library/museum/bookstore/airport will render in the **Dining** group with orange color (`#f97316`), not "ungrouped." The design doc is incorrect. **This IS the oracle's finding**, but the recommendation should be clearer: either (a) fix the design to accurately say "fall to Dining group," or (b) implement truly ungrouped behavior. I recommend (a) — it's the simplest fix and the volume is low.

### Finding 4: Task 2.2 ordering dependency — AGREED (LOW)

At task 2.2 time, `ShoppingCartIcon` is still imported in `POILegend.tsx` (removed in task 4.1). The task note correctly says to defer, but the split is awkward. **Recommended**: consolidate `ShoppingCartIcon` cleanup entirely into task 4.2, or just rely on `tsc --noEmit` (task 5.2) to catch dead imports. Not blocking.

### Finding 5: `interactive-map-view` spec already says "Grocery" — AGREED (GOOD)

Verified at `openspec/specs/interactive-map-view/spec.md:98,101,106` — the spec lists "Grocery" as a toggleable category. The code currently uses "Shopping" as both the group key and the label. This change aligns implementation with the spec. Correct and good context.

### Finding 6: `supermarket` entries were dead code — AGREED (GOOD)

Verified at `backend/internal/integrations/poi.go:147-148`: `classifyPOI()` maps `shop=supermarket` → `"grocery"`. No POI point can have `type: "supermarket"`. The `POI_COLORS`, `CATEGORY_LABELS`, and `POI_ICONS` entries for `supermarket` were unreachable. Safe cleanup.

### Finding 7: No regression test for unrecognized shops — AGREED (INFORMATIONAL)

Verified at `backend/internal/integrations/providers_test.go:55-79`: `TestClassifyPOISeparatesCoffeeAndBar` tests transit, coffee, bar, restaurant — no case for unrecognized shops returning `""`. Oracle's recommendation to add a test case like `classifyPOI(map[string]string{"shop": "clothes"}) != ""` is good practice. **Not blocking**.

### Finding 8: MapLayers dynamic group rendering — AGREED (INFORMATIONAL)

Traced the code: `categoryGroups` is dynamically computed from `nearbyPOIs`, and `activeLayerGroupNames` is derived from group entry presence. The `MapLayers` component reads these dynamically. No hardcoded "Shopping" reference in the component. Change from "shopping" key to "grocery" key is safe. **No issue**.

---

## Additional Findings (Oracle Missed)

### 9. [MEDIUM] Library/museum/bookstore/airport will render with wrong color after change

This extends Finding 3. After removing the catch-all from `categoryGroups`, library/museum/bookstore/airport fall to `cat = "dining"`. The `categoryGroups` for "dining" uses `getPOIColor("dining")` = `#f97316` (orange). But these types have distinct colors in `POI_COLORS`:

| Type      | Current Color      | After Change Color | Shown In Group |
| --------- | ------------------ | ------------------ | -------------- |
| library   | `#22c55e` (green)  | `#f97316` (orange) | Dining         |
| museum    | `#a855f7` (purple) | `#f97316` (orange) | Dining         |
| bookstore | `#a855f7` (purple) | `#f97316` (orange) | Dining         |
| airport   | `#a855f7` (purple) | `#f97316` (orange) | Dining         |

This is a noticeable UX regression for these categories. Consider either:

- (a) Add a separate "Attractions" or "Entertainment" group (low-volume avoidance), or
- (b) Accept the color change (design doc should note it)

Also note: `POI_COLORS` still has entries for `airport`, `museum`, `bookstore`, `library` which become partially dead — still used by `POILegend` (library) but not by map rendering anymore.

### 10. [LOW] `Park` has no layer group

Tracing the code: the `categoryGroups` object includes a `parks` group (`key: "parks"`), routed by `poi.type === "parks" || poi.type === "park"`. In `classifyPOI()`, the tag `leisure=park` → `"park"`. So POIs with `type: "park"` route to the "parks" group — correct. The spec says "Park" should be toggleable. **No issue here** — just confirming it works.

### 11. [LOW] `getPOIColor("grocery")` after rename — verified safe

The current `categoryGroups.shopping.color` uses `getPOIColor("shopping")` → `#a855f7`. After rename to `grocery` group, it should use `getPOIColor("grocery")` → also `#a855f7` (verified at `poi-constants.ts:15`). No color change. **Safe**.

### 12. [INFORMATIONAL] Spec-to-implementation toggle count mismatch (pre-existing)

The `interactive-map-view` spec requires "at least 8 POI categories" with specific checkboxes for "Grocery, Pharmacy, Coffee, Restaurant, Gym, Park, Bar, and Subway." The implementation groups sub-types into 6 parent groups (Transit, Dining, Grocery, Parks, Healthcare, Pharmacy). This means Gym/Bar are subsumed under Dining/Healthcare, Coffee under Dining, etc. The 6-group layout doesn't match the 8-toggle spec requirement, but **this is a pre-existing issue** — not caused by this change. Noting for awareness only.

---

## Spec Quality Assessment

The `grocery-focused-poi-display/spec.md` has:

| Quality                 | Assessment                                                                                                                                                       |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Requirements normative? | ✅ Yes — SHALL/SHALL NOT used consistently                                                                                                                       |
| Scenarios testable?     | ✅ Yes — each has WHEN/THEN/AND structure with testable conditions                                                                                               |
| Coverage                | ⚠️ Missing `categoryFallbacks` scenario (Finding 2)                                                                                                              |
| Coverage                | ⚠️ First requirement doesn't cover backend edge case: `shop=""` (empty string) — would this fall through? It would, to `default: return ""`, but worth verifying |

### Recommendation for spec completeness

Add before task execution:

```markdown
#### Scenario: Shopping entry removed from Place ID skip list

- **WHEN** the `categoryFallbacks` slice is inspected after the change
- **THEN** `"Shopping"` is not present
- **AND** `"Grocery"` and `"Bodega"` remain present
```

---

## Task Completeness

| Task Group            | What's Covered                                                                                | Missing                                                                                                                                                                                                                                      |
| --------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Backend            | `classifyPOI()` fallback removal, `categoryFallbacks` update, test update, build verification | No test for unrecognized shop → `""` regression (Finding 7). Consider adding to task 1.3.                                                                                                                                                    |
| 2. Frontend constants | `POI_COLORS`, `CATEGORY_LABELS`, `POI_ICONS` cleanup                                          | Import cleanup delegated/awkward (Finding 4)                                                                                                                                                                                                 |
| 3. Frontend map       | Group rename, type narrowing, catch-all removal                                               | No task for verifying library/museum/bookstore/airport still render (even if wrongly colored)                                                                                                                                                |
| 4. Frontend legend    | Legend item removal, import cleanup                                                           | —                                                                                                                                                                                                                                            |
| 5. Validation         | Lint, type-check, build, spec validation                                                      | `openspec-diff` (5.5) depends on `openspec validate --all` (5.4) succeeding, which may not if spec needs the `categoryFallbacks` scenario — but `openspec validate` doesn't check scenario completeness, only requirement/scenario structure |

---

## Design Soundness

All four design decisions are well-reasoned:

1. **Remove at source (not filter downstream)** — correct. More robust. Prevents leaks from new callers.
2. **Rename "Shopping" → "Grocery"** — correct. Name matches content. Also aligns with spec.
3. **Remove `supermarket`/`shopping` from constants** — correct. Dead code removal.
4. **No DB migration** — correct. Old rows don't affect scoring. They'll age out on re-fetch. Minimal complexity.

**One design inaccuracy**: design.md:45 says library/museum/bookstore/airport "won't appear in any grouped layer." They'll appear in the Dining group (Finding 3 + Finding 9). Recommend fixing this statement.

---

## Alignment with Existing Code

| File                                                                     | Change                                                               | Verified Safe?                                                                                                                                                                                                                |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `backend/internal/integrations/poi.go:145-149`                           | Remove `shop != "" && shop != "supermarket" …` → `"shopping"` return | ✅ `poiDisplay()` skips `""` (line 49). `poiScoring()` filters to only `"grocery"` and `"pharmacy"` (line 94). `collectPOIPoints()` skips `""` (line 162). No unintended side effects.                                        |
| `backend/internal/integrations/poi.go:65`                                | Remove `"Shopping"` from `categoryFallbacks`                         | ✅ Since no POI will have `type="shopping"`, the string is dead. Removing it has no effect.                                                                                                                                   |
| `frontend-v2/src/lib/poi-constants.ts:13,15,27-28,41,43-44`              | Remove `shopping` and `supermarket` entries                          | ✅ `supermarket` was unreachable (dead code). `shopping` will no longer exist after backend change.                                                                                                                           |
| `frontend-v2/src/components/map/MapViewport.tsx:124-126,132-136,180-184` | Rename group, narrow routing, remove catch-all                       | ✅ Group rename is safe (MapLayers reads dynamically). Type narrowing to `grocery` + `bodega` is correct. Catch-all removal prevents misrouting. ⚠️ Fallthrough to `dining` for library/museum/bookstore/airport (Finding 9). |
| `frontend-v2/src/components/map/POILegend.tsx:94-98`                     | Remove `shopping` legend entry, clean up imports                     | ✅ `grocery` and `bodega` already have their own legend entries. Import dependency check is task 4.2.                                                                                                                         |
| `backend/internal/scoring/scoring.go`                                    | No changes                                                           | ✅ Grep confirmed: `"shopping"` string is not present. Scoring unaffected.                                                                                                                                                    |

---

## Recommendations Summary

| #   | Severity | What                                                                    | Action                                                       |
| --- | -------- | ----------------------------------------------------------------------- | ------------------------------------------------------------ |
| 1   | LOW      | Design says "won't appear in any grouped layer" but they fall to Dining | Fix design.md:45 to say "fall to the Dining group"           |
| 2   | LOW      | No spec scenario for `categoryFallbacks` removal                        | Add scenario to spec.md covering the slice                   |
| 3   | INFO     | Unrecognized shop regression test missing                               | Add test case to task 1.3 (optional)                         |
| 4   | INFO     | Task 2.2/4.2 import cleanup split                                       | Consolidate `ShoppingCartIcon` into task 4.2 only (optional) |
| 5   | INFO     | Library/museum/bookstore/airport color change after fallthrough         | Note in design or accept as-is (low volume)                  |

**None of these are blockers.** The change is sound. Recommend fixing #1 and #2 before implement, accepting #3–#5 as-is.
