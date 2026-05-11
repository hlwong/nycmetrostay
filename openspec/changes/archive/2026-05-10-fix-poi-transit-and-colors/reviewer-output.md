# Review: fix-poi-transit-and-colors

**Date:** 2026-05-10
**Verdict:** ✅ **PASS** — all spec requirements implemented, all automated tests pass, no blockers.

---

## Spec vs Implementation Cross-Reference

### spec: `transit-poi-fetching/spec.md`

| #   | Requirement                                                                                           | Status  | Evidence                                                                                                                                                                                                                       |
| --- | ----------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Overpass query includes `railway=station`, `public_transport=stop_position`, `highway=bus_stop` nodes | ✅ PASS | `providers.go:601-603` — three new node groups added to the single Overpass query                                                                                                                                              |
| 1a  | Transit nodes fetched in same query (no separate API call)                                            | ✅ PASS | Query structure unchanged — `[timeout:25]` unchanged, same `overpass()` call at line ~613                                                                                                                                      |
| 2   | `classifyPOI` returns `"subway"` for `railway=station` + `station=subway`                             | ✅ PASS | `providers.go:898`                                                                                                                                                                                                             |
| 2   | `classifyPOI` returns `"train"` for `railway=station` (no `station=subway`)                           | ✅ PASS | `providers.go:900`                                                                                                                                                                                                             |
| 2   | `classifyPOI` returns `"bus"` for `public_transport=stop_position`                                    | ✅ PASS | `providers.go:902`                                                                                                                                                                                                             |
| 2   | `classifyPOI` returns `"bus"` for `highway=bus_stop`                                                  | ✅ PASS | `providers.go:904`                                                                                                                                                                                                             |
| 2   | All transit sub-types route to frontend Transit layer with `#3b82f6` (blue)                           | ✅ PASS | `MapViewport.tsx:85-86` colors, `MapViewport.tsx:497-498` grouping condition                                                                                                                                                   |
| 3   | Transit POIs appear in `/api/map-data` `poiPoints` array                                              | ✅ PASS | `collectPOIPoints` at `providers.go:721` constructs `POIPoint` with `Type: category`; `GetMapData` (`store.go:531`) queries all `poi_points` rows unfiltered by category; API handler at `server.go:185` returns them directly |
| 3a  | Each entry has `name`, `latitude`, `longitude`, `distanceM`, `osmID`                                  | ✅ PASS | `POIPoint` struct at `models.go:246-257` — all fields populated in `collectPOIPoints`                                                                                                                                          |
| 4   | Transit POIs exempt from Place ID resolution                                                          | ✅ PASS | `shouldResolvePlaceID()` at `providers.go:938-940` returns `false` for `"subway"`, `"train"`, `"bus"`; called at line ~660 before Find Place API path                                                                          |
| 4a  | No Find Place API call for transit POIs                                                               | ✅ PASS | Guard at line ~660 skips the entire Place ID resolution loop body for transit types                                                                                                                                            |

### spec: `poi-marker-clustering/spec.md`

| #   | Requirement                         | Status  | Evidence                                        |
| --- | ----------------------------------- | ------- | ----------------------------------------------- |
| 5   | Dining badge `#f97316` (orange)     | ✅ PASS | `MapViewport.tsx:89` — unchanged                |
| 5   | Shopping badge `#a855f7` (purple)   | ✅ PASS | `MapViewport.tsx:91` — unchanged                |
| 5   | Parks badge `#22c55e` (green)       | ✅ PASS | `MapViewport.tsx:93` — unchanged                |
| 5   | Healthcare badge `#ef4444` (red)    | ✅ PASS | `MapViewport.tsx:95` — unchanged                |
| 5   | **Pharmacy badge `#06b6d4` (cyan)** | ✅ PASS | `MapViewport.tsx:92` — changed from `#22c55e`   |
| 5   | **Transit badge `#3b82f6` (blue)**  | ✅ PASS | `MapViewport.tsx:84-86` — all transit sub-types |

---

## Detailed Findings

### Correct: Implementation Matches Intent

1. **Overpass query is additive only** — three node tag groups appended to the existing 12-term query. No structural changes. Timeout (25s) and TTL (5 min) unchanged. Ways are NOT queried for transit tags (correct per design — stations as ways are buildings, not useful markers).

2. **Classification order is well-reasoned** — transit cases placed first in the `switch` block, before `shop` catch-all. `railway=station` + `station=subway` matched before bare `railway=station`, so subway stations don't fall through to generic `"train"`.

3. **Place ID exemption is minimal and correct** — `shouldResolvePlaceID()` is a pure function, easily testable. The guard is placed after the `poi.Name == ""` check but before the `categoryFallbacks` check, so transit POIs with names are still skipped. This is correct: transit stations with Overpass names (e.g., "Grand Central") should not trigger Google Find Place API calls.

4. **Frontend color consistency** — `POI_COLORS` and `CATEGORY_LABELS` are identical in both `MapViewport.tsx` and `POILegend.tsx` (verified via grep output: lines 82-111 in MapViewport, lines 1-30 in POILegend). `train` and `bus` both resolve to `#3b82f6` (blue) and label `"Transit"`.

5. **Category grouping extended** — `MapViewport.tsx:497-498`: `poi.type === "train" || poi.type === "bus"` added to the transit condition. Transit group has no cap (`cat === "transit"` at line ~533 exempts from the 10-per-category limit), matching the design decision.

6. **`getPOIColor()` exported** — `MapViewport.tsx:114` exports this function, enabling direct unit testing without component rendering.

### Fixed / Verified

- **Pharmacy color collision resolved** — changed from `#22c55e` (green, same as Parks) to `#06b6d4` (cyan) in both `MapViewport.tsx` and `POILegend.tsx`.

### Notes

#### Note 1: Tag overlap edge case (low severity, no action needed)

**Question:** What if a single OSM node has both `railway=station` AND `public_transport=stop_position`?

**Finding:** In `classifyPOI`, the switch is evaluated top-down:

```
1. railway=station + station=subway → "subway"
2. railway=station → "train"
3. public_transport=stop_position → "bus"
4. highway=bus_stop → "bus"
```

A node with both `railway=station` and `public_transport=stop_position` would be classified as `"train"` (or `"subway"`) — the more significant tag wins. This is correct behavior. A node with both `highway=bus_stop` and `public_transport=stop_position` would be classified as `"bus"` via the `public_transport` case (higher priority), which is also correct.

**Dedup:** The design doc states "Even if duplicated, dedup in `collectPOIPoints()` via OSM ID uniqueness." This statement is slightly misleading — `collectPOIPoints` does NOT contain explicit OSM-ID dedup logic. However, this is functionally irrelevant because:

- Overpass already deduplicates elements in its JSON response
- Each element passes through `classifyPOI` exactly once and gets exactly one category
- The same OSM node cannot appear in two different category groups

The design doc phrasing is about the theoretical case, but in practice Overpass handles it. No code change needed.

#### Note 2: Test name doesn't reflect expanded scope (cosmetic)

`TestClassifyPOISeparatesCoffeeAndBar` in `providers_test.go` now also tests four transit classification paths (subway, train, bus_stop, stop_position). The test name only mentions coffee and bar. This doesn't affect correctness but could confuse future readers. Consider renaming to `TestClassifyPOI` or adding a separate `TestClassifyPOITransit` function. Low severity.

#### Note 3: Category grouping test scope (acceptable)

`MapViewport.test.tsx` tests `getPOIColor("train") === "#3b82f6"` and `getPOIColor("bus") === getPOIColor("transit")`, confirming train/bus resolve to the same color as transit. It does NOT directly test the grouping `if` condition at lines 495-498 (which requires mounting the full component with POI data). The color equivalence test is sufficient coverage for the visual outcome; full grouping logic would require an integration test with Leaflet mocking. Acceptable.

#### Note 4: `railway=station` query matches ALL railway stations

The Overpass query `[railway=station]` matches any railway station, not just subway stations. This includes LIRR, Metro-North, PATH, etc. The `classifyPOI` function distinguishes subway (via `station=subway` tag) from train (everything else). This is correct per the spec and design doc. Note: some subway stations in NYC may be tagged `railway=station` without `station=subway` — those would classify as `"train"`, which is still rendered in the Transit layer. Acceptable trade-off given OSM tagging inconsistency.

---

## Validation Results (all passing)

| Check                                                                                  | Result                  |
| -------------------------------------------------------------------------------------- | ----------------------- |
| `go build ./...`                                                                       | ✅ Pass                 |
| `go vet ./...`                                                                         | ✅ Pass                 |
| `gofmt -l .`                                                                           | ✅ No unformatted files |
| `go test ./...` (all packages)                                                         | ✅ All pass             |
| `go test ./internal/integrations/ -run "TestClassifyPOI\|TestShouldResolvePlaceID" -v` | ✅ All pass             |
| `tsc --noEmit`                                                                         | ✅ No type errors       |
| `npx vitest run MapViewport.test.tsx`                                                  | ✅ 15/15 tests pass     |
| `openspec validate --all`                                                              | ✅ 40/40 passed         |

---

## Type Safety

- **Go:** `models.POIPoint.Type` is `string` — no enum, but the `shouldResolvePlaceID` function checks specific string values. The `classifyPOI` function returns string constants. No type issues.
- **TypeScript:** `POIPoint.type` is `string` in `types/index.ts:230`. `POI_COLORS` and `CATEGORY_LABELS` are `Record<string, string>`. `getPOIColor` returns `string`. No union type for POI types — all transit additions are string-compatible. No type errors.

---

## Performance

- Overpass query is 15 terms (was 12, +3 transit node groups). Still a single API call. Overpass server-side filter applies to the same bounding box. Transit nodes are sparse in NYC (dozens within a 1-mile radius vs. hundreds of restaurants/shops). No measurable performance impact.
- No new API calls — Place ID resolution skipped for transit types, saving Google API quotas.

---

## Remaining Manual QA Tasks (not automated)

Per `tasks.md` tasks 8.8–8.13:

- 8.8: Manual — verify transit stations appear on map near Grand Central
- 8.9: Manual — verify Pharmacy (cyan) vs Parks (green) color distinction
- 8.10: Manual — verify Transit layer toggle hides/shows all transit types
- 8.11: Manual — verify transit POI popup Maps + OSM links
- 8.12: Manual — verify POI counts include transit categories
- 8.13: Manual — verify no Find Place API calls for transit POIs

These are explicitly manual checks. The reviewer confirms no blockers exist in the automated implementation.

---

## Summary

**Verdict: PASS.** All 5 spec requirements across 2 spec files are fully implemented. All 9 validation gates pass. No regressions detected. Three cosmetic/minor notes identified — none are blockers. The implementation is ready for manual QA and archive.
