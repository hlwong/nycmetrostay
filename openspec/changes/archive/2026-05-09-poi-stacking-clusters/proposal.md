## Why

Non-transit POI markers (Dining, Shopping, Parks, Healthcare, Pharmacy) render as raw stacked markers with no clustering or overlap resolution. When multiple POIs in the same category share coordinates (e.g., two restaurants in the same building), their colored dots render on top of each other — only the topmost marker is visible, and users cannot discover or interact with the hidden markers. Transit POIs already avoid this problem via `MapMarkerClusterGroup` wrapping, but the other five categories lack equivalent protection.

## What Changes

- Wrap each non-transit POI category (Dining, Shopping, Parks, Healthcare, Pharmacy) in its own `MapMarkerClusterGroup` inside their existing `MapLayerGroup`, matching the pattern already used for Transit
- Provide per-category colored cluster icons so the cluster badge matches the POI color (orange for Dining, purple for Shopping, green for Parks/Pharmacy, red for Healthcare)
- Use a smaller cluster radius for non-transit categories (max 3 POIs each) so clustering only triggers when markers are at or very near the same coordinates — the stacking scenario — rather than aggregating meaningfully separate POIs
- Preserve existing `MapLayersControl` category toggling — each category remains an independently toggleable layer

## Capabilities

### New Capabilities

- `poi-marker-clustering`: All POI categories (not just Transit) render markers inside cluster groups that prevent stacking and provide click-to-spiderfy expansion when multiple markers occupy the same location

### Modified Capabilities

<!-- No existing spec requirements change — this is additive behavior within the existing POI rendering pipeline -->

## Impact

- **Affected code**: `frontend-v2/src/components/map/MapViewport.tsx` — the `poiLayerGroups` useMemo (lines ~330-355)
- **No API changes**, no new dependencies — `leaflet.markercluster` is already imported via `react-leaflet-markercluster`
- **No breaking changes** — existing Transit clustering is unchanged, all layer group names and toggle behavior preserved
- **Bundle size**: negligible — same dependency already loaded for Transit clustering
