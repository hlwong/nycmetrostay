## Context

The backend already runs Overpass queries for POI scoring and Google Directions for commute routing. Currently it extracts aggregate data (scores, distances, minutes) and discards the raw spatial data (individual POI locations, route polyline geometry). The map view needs this discarded data to render POI dots and route lines.

## Goals / Non-Goals

**Goals:**
- Store individual POI locations (name, type, lat, lng, distance) per apartment
- Store commute route polyline per apartment
- Expose all map-relevant data via a single `GET /api/map-data` endpoint
- Support per-apartment map data refresh
- Track staleness with existing timestamps

**Non-Goals:**
- No new geocoding or routing logic (uses existing handlers)
- No real-time data fetching on read (always returns cached data)
- No spatial indexing or spatial queries (plain B-tree on apartment_id)
- No Google Places API integration (Overpass only)
- No frontend infrastructure (handled by map-foundation change)
- No map rendering (handled by interactive-map-view change)

## Decisions

**Decision: Separate `poi_points` table, not JSON blob**
- Individual rows with apartment_id FK allows easy per-apartment queries and staleness updates
- Alternatives considered: JSON column on apartments (simpler schema but harder to query/filter), embedded in POI scoring table (couples to scoring logic)

**Note: Overpass handler modification is shallow**
- The existing `poiDisplay()` Overpass query already returns `out tags center` — individual name, tags, lat, lng are available in `payload.Elements[]`
- No query change needed. Only the Go loop needs to collect individual features into a `[]POIPoint` slice (capped at 20/cat) alongside the existing aggregate counters
- The data is already there, just currently discarded after aggregation
- Same pattern for `subwayScoring` — station candidates (name, lat, lng, distance) already computed, stored as `type="subway"` in same `poi_points` table

**Decision: Polyline stored as encoded string + JSON metadata**
- Google Directions returns `overview_polyline.points` (encoded) and `legs[].steps[]` (metadata)
- Store encoded string (compact) + JSON with duration, distance, steps count
- Alternatives considered: store full Directions response (bloated), decode polyline to point array (larger, frontend can decode)

**Decision: Single `GET /api/map-data` endpoint**
- Returns all apartments with nested `poiPoints[]` and `routePolyline` objects
- Simpler than N+1 endpoint calls
- Alternatives considered: add to existing `/api/apartments` response (couples concerns, bloats board data)

**Decision: Reuse existing staleness timestamps, no new columns**
- POI points freshness → `POIDisplayRefreshedAt` (already exists, set when poiDisplay Overpass query runs)
- Route polyline freshness → `CommuteRefreshedAt` (already exists, set when commute Directions call runs)
- No new `poi_fetched_at` or `route_fetched_at` columns — avoids redundancy
- Frontend maps these existing timestamps to the freshness color indicator

## Risks / Trade-offs

- [Risk] Overpass returns many features; storing all of them increases DB size. → Mitigated: cap at 20 POIs per category per apartment, sorted by distance.
- [Risk] Polyline encoding changes between Google API versions. → Mitigated: store encoding version in metadata JSON, frontend decoder handles versions.
- [Risk] `GET /api/map-data` returns large payload with many POIs. → Mitigated: frontend filters by active layer toggles client-side. **Reality check:** payload is POI-dominated (~98%), not apartment-dominated. At realistic counts (81 POIs/apt across all categories), 20 apartments ≈ 293 KB, 50 apartments ≈ 733 KB. For v1's expected small N (3–5 apts per MEMORY.md), this is ~10–15 KB — acceptable. At scale, consider viewport-based filtering or per-apartment lazy loading.
- [Risk] Staleness timestamps drift from actual refresh times. → Mitigated: timestamps set atomically with data insert in same transaction.
- [Risk] Two Overpass queries (poiScoring + poiDisplay) return overlapping POIs, creating duplicate rows. → Mitigated: POI points are stored only from `poiDisplay` (the superset query). `poiScoring` does not store individual points.
- [Risk] Google polyline encoding precision not noted, decoder renders slightly off. → Mitigated: store `{ encoded, precision, duration, distance }` JSON. Precision defaults to 1 (5-digit) matching Google Directions default.

## Migration Plan

1. Migration adds `poi_points` table and two new columns on `apartments`
2. Existing apartments have NULL map data — map tab shows pins but no POI dots or routes initially
3. User triggers refresh → map data populates
4. Rollback: drop columns and table, no data loss for existing functionality

## Open Questions

- Should map data refresh be bundled with the existing "refresh domains" (geocode/commute/poi), or have its own domain? Leaning toward piggybacking on existing domains — POI refresh already calls Overpass, commute refresh already calls Directions.
