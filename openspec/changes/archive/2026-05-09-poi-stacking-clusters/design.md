## Context

`MapViewport.tsx` renders POI markers via the `poiLayerGroups` useMemo. Each POI category (Transit, Dining, Shopping, Parks, Healthcare, Pharmacy) gets its own `MapLayerGroup` for independent toggling via the `MapLayersControl` dropdown.

Only Transit markers are wrapped in `MapMarkerClusterGroup` (from `react-leaflet-markercluster`, backed by `leaflet.markercluster`). The five non-transit categories render as flat arrays of `<POICircleMarker>` components inside their layer groups with no clustering or overlap handling.

**Consequence**: When multiple POIs in the same non-transit category share the same coordinates (e.g., two restaurants at the same building address), their colored dot markers stack perfectly on top of each other. Only the topmost marker is visible and interactable. Users cannot discover or open popups for the hidden markers underneath.

Non-transit categories are already capped at 3 POIs each (the `categoryCaps` logic in `categoryGroups`), so clustering large numbers of dispersed markers is not the concern. The problem is specifically **same-location stacking**.

`leaflet.markercluster` is already a dependency (used by Transit). It provides two relevant mechanisms:

- **Clustering**: Nearby markers (within `maxClusterRadius` pixels) are replaced by a count badge
- **Spiderfying**: Clicking a cluster at max zoom fans out the markers into a radial layout so each is individually visible and clickable

## Goals / Non-Goals

**Goals:**

- Prevent POI marker stacking within non-transit categories — every POI marker must be visible or discoverable through cluster click-to-spiderfy
- Preserve category-based toggling via `MapLayersControl`
- Use existing `leaflet.markercluster` dependency (no new packages)
- Match Transit's UX pattern for consistency
- Category-colored cluster icons for visual distinction

**Non-Goals:**

- Cross-category clustering (mixing Dining with Shopping in one cluster) — would break layer toggling and lose color information
- Changing the non-transit cap of 3 POIs per category
- Adding clustering at low zoom levels where markers are naturally sparse — the cluster radius is deliberately small for non-transit
- Changing the POI data pipeline or API

## Decisions

### Decision 1: Per-category cluster groups (Option 1) over shared cluster group (Option 2)

**Chosen**: Each non-transit category gets its own `MapMarkerClusterGroup` inside its existing `MapLayerGroup`.

**Rationale**:

- **Option 2 (shared cluster group)** would merge all non-transit categories into one layer, breaking independent toggling via `MapLayersControl`. Users couldn't hide just Dining markers — they'd get all-or-nothing. Spiderfying a mixed cluster would also fan out Dining, Pharmacy, and Parks markers together, which is confusing.
- **Option 1** is a natural generalization of the existing Transit pattern. The layer structure stays identical — only the inner content changes from flat markers to cluster-wrapped markers.
- Overhead of 5 total cluster groups (4 new + 1 existing Transit) is negligible — each contains ≤3 children.

### Decision 2: Smaller cluster radius for non-transit (30px vs. 60px for Transit)

**Chosen**: `maxClusterRadius={30}` for non-transit categories.

**Rationale**:

- Transit has no cap and can have dozens of nearby markers — a 60px radius is appropriate for meaningful aggregation.
- Non-transit categories have ≤3 markers. At zoom 15 in NYC (~40.7°N latitude), 30px ≈ 14m on the ground. This means only POIs at essentially the same location (same building or adjacent buildings) will cluster — which is exactly the stacking scenario we're fixing.
- Larger radii (40-60) would cause POIs hundreds of meters apart to cluster into a single badge, losing the per-POI spatial information that the cap design preserves.

### Decision 3: Category-colored cluster icons

**Chosen**: Pass `icon={count => <category-colored-badge/>}` to each cluster group using `group.color` from the existing `categoryGroups` map.

**Rationale**:

- Transit already uses a neutral gray badge. Adding category color immediately tells the user which POI type the cluster represents.
- Uses the existing `MapMarkerClusterGroup` `icon` prop (a callback receiving `markerCount`).
- No additional styling infrastructure needed — same `<div>` approach as Transit.

### Decision 4: No `spiderfyOnMaxZoom` override

**Chosen**: Keep the default behavior (clusters spiderfy on click, not automatically at max zoom).

**Rationale**:

- Transit doesn't auto-spiderfy; consistency matters.
- With max 3 POIs, a cluster of 2-3 is trivially spiderfiable on click. Auto-spiderfying would add visual noise at max zoom for no benefit.

## Risks / Trade-offs

**[Risk] Cluster badge for 2 overlapping POIs is visually heavier than individual dots**
→ **Mitigation**: The cluster icon inherits the same small sizing as Transit's badge (size-5 circle with 10px font). At zoom ≥14 where labels appear, spiderfying reveals individual named markers. At lower zooms, the cluster badge is a net improvement over hidden markers.

**[Risk] Category-cap of 3 makes clustering feel redundant at most zoom levels**
→ **Mitigation**: The 30px radius means markers only cluster when at essentially identical coordinates. In practice, most non-transit POIs won't cluster — they'll render as before but with the safety net that same-location markers will cluster and be spiderfiable instead of hiding beneath each other.

**[Risk] Existing tests for flat POI rendering may break**
→ **Mitigation**: `MapViewport.test.tsx` will need updates — `MapMarkerClusterGroup` wraps children differently in the DOM. Cluster groups are lazy-loaded, so test assertions about flat marker counts may need adjustment. Scope this in tasks.

## Open Questions

<!-- None remaining — decisions above resolve all exploration items -->
