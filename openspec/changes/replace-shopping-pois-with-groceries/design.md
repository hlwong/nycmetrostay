## Context

The `classifyPOI()` function in `backend/internal/integrations/poi.go` maps OpenStreetMap tags to display categories. For `shop` tags, it classifies `supermarket`/`grocery` → `"grocery"`, `convenience` → `"bodega"`, `books` → `"bookstore"`, and **everything else** → `"shopping"`. This catch-all produces POI markers for clothing stores, electronics shops, hardware stores, and other retail that is irrelevant to apartment hunting.

On the frontend, `MapViewport.tsx` groups `shopping`, `supermarket`, `grocery`, and `bodega` into a "Shopping" layer. It also incorrectly routes `library`, `museum`, `bookstore`, and `airport` types into the "Shopping" group as a catch-all.

Scoring is unaffected — `"shopping"` is never consumed by `poiScoring()` or `locationFit()`.

## Goals / Non-Goals

**Goals:**

- Remove noise from the map by stopping non-food retail shops from being classified and displayed
- Narrow the "Shopping" map layer to only grocery-relevant types (grocery, bodega)
- Rename the layer from "Shopping" to "Grocery" for clarity
- Fix miscategorization of library/museum/bookstore/airport into the shopping group

**Non-Goals:**

- Changing scoring logic (untouched)
- Adding new POI categories
- Changing the Overpass query (same query, just different classification of results)
- Cleaning up existing DB rows (old `type="shopping"` rows are harmless and will naturally age out on re-fetch)
- Adding grocery chain name detection (could be a future enhancement)

## Decisions

### Decision 1: Remove catch-all rather than adding a filter list

**Chosen:** Remove the `shop != "" && shop != "supermarket" && shop != "grocery" && shop != "convenience" && shop != "books"` → `"shopping"` fallback from `classifyPOI()`.

**Alternative considered:** Keep `"shopping"` but filter it out in `collectPOIPoints()` or on the frontend.

**Rationale:** Filtering downstream is fragile — if someone adds a new caller of `classifyPOI()`, the noise leaks back. Removing at the source is the simplest, most robust approach. `classifyPOI()` already explicitly handles every `shop` value of interest; unrecognized shops should simply not produce a category.

### Decision 2: Rename map layer group from "Shopping" to "Grocery"

**Chosen:** Rename the `shopping` group in `MapViewport.tsx` to `grocery` with label "Grocery", and keep `grocery` + `bodega` as the only member types. Remove the catch-all else clause that routes `library`/`museum`/`bookstore`/`airport` into it.

**Alternative considered:** Keep the "Shopping" layer name and just narrow the types.

**Rationale:** "Shopping" implies retail — not groceries. After this change, the layer contains only grocery stores and bodegas. The name should match the content. Library/museum/bookstore/airport POIs will still render on the map via their own classifications, but they fall to the Dining group with orange color (acceptable — these are low-volume informational POIs, and their original purple/green colors were not critical to their function).

### Decision 3: Remove redundant `supermarket` and `shopping` entries from frontend constants

**Chosen:** Remove `supermarket` and `shopping` from `POI_COLORS`, `CATEGORY_LABELS`, and `POI_ICONS` in `poi-constants.ts`. Remove `shopping` from `LEGEND_ITEMS` in `POILegend.tsx`.

**Rationale:** `supermarket` is redundant with `grocery` (they map to the same OSM tags via `classifyPOI()`). `shopping` no longer exists after the backend change. Keeping dead entries would be misleading.

### Decision 4: No DB migration needed

**Chosen:** No migration — leave existing `poi_points` rows with `type="shopping"` in place.

**Rationale:** These rows don't affect scoring. On the next POI display refresh, they'll be replaced with fresh points that won't include `"shopping"` types. A migration would add complexity without benefit.

## Risks / Trade-offs

- **[Low] Risk:** `classifyPOI()` is called from multiple code paths (`poiDisplay`, `poiScoring`, `collectPOIPoints`). Removing the fallback could have unintended side effects.
    - **Mitigation:** Audit all callers. `poiScoring()` already ignores non-grocery/non-pharmacy results via an explicit `if category != "grocery" && category != "pharmacy"` filter — the fallback output was already discarded. `collectPOIPoints()` and `poiDisplay()` use `classifyPOI()` for categorization; dropping the fallback just means fewer POI types in the result.

- **[Low] Risk:** Library/museum/bookstore/airport POIs fall to the Dining group with orange color after the catch-all is removed.
    - **Mitigation:** These are low-volume categories. The color change (from purple/green to orange) is cosmetic and acceptable. If needed later, a "Leisure" or "Attractions" layer group can be added with their original colors.

- **[Low] Risk:** Frontend references to `"shopping"` POI type in tests or utility code may cause dead code warnings.
    - **Mitigation:** The `"shopping"` string appears in `poi-constants.ts` (being removed) and `MapViewport.tsx` (being refactored). No test assertions reference the `"shopping"` type string specifically.
