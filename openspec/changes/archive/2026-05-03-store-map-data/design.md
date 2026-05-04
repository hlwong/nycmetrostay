## Context

The backend already runs Overpass queries for POI scoring and Google Directions for commute routing. Currently it extracts aggregate data (scores, distances, minutes) and discards the raw spatial data (individual POI locations, route polyline geometry). The map view needs this discarded data to render POI dots and route lines. The backend DB is the canonical home for the current apartment snapshot and hidden history; map-data is materialized from that current snapshot at refresh time.

## Backend layer model

This change sits in the backend data path and should stay narrowly focused on retention and retrieval. It does not know about the frontend-v2 shell or map rendering; it only preserves spatial data that other layers consume.

```
Layer 0: integrations / providers
  internal/integrations/providers.go
  - fetch Overpass / Directions
  - extract POI points and route polyline payloads
  - produce model objects for persistence
        ↓
Layer 1: persistence / store
  internal/data/store.go
  - schema migrations
  - insert/update/query poi_points
  - store route_polyline JSON on apartments
        ↓
Layer 2: API server
  internal/app/server.go
  - refresh endpoints
  - GET /api/map-data DTO endpoint
  - envelope serialization via jsonResponse()
```

### Responsibilities by layer

- **Integrations layer** is allowed to fetch external APIs and normalize raw responses into model structs.
- **Store layer** is allowed to mutate SQLite schema and persist/retrieve the retained map data.
- **API layer** is allowed to expose curated DTOs and refresh routes, but not to re-derive spatial data.
- **Frontend-v2 map layers** are out of scope for this change; they consume the DTO later through the map view.

### Data flow

```
Overpass / Directions → provider adapters → store writes → /api/map-data DTO
```

## Backend persistence topology

The backend should also stay layered inside this change. External fetching, persistence, and DTO assembly are separate concerns even though they work on the same refresh path.

```
Clients.Refresh
├─ domain selection / orchestration
├─ poiDisplay() / subwayScoring() / commute()
│  ├─ extract raw spatial data
│  └─ populate model fields + retention payloads
└─ Store methods
   ├─ InsertPOIPoints()
   ├─ UpdateRoutePolyline()
   ├─ GetMapData()
   └─ apartment save/load paths
```

### Provider adapter layer

- `poiDisplay()` is the source of truth for stored POI points because it has the broadest spatial set.
- `subwayScoring()` contributes subway stations into the same `poi_points` table, but only as station candidates and only when that data is already being computed.
- `commute()` remains responsible for route summary extraction and route polyline metadata.
- The provider layer should never write SQL directly; it should hand structured model values to the store layer.

### Store / query layer

- `InsertPOIPoints()` should replace the prior apartment rows atomically so repeated refreshes do not accumulate duplicates.
- `UpdateRoutePolyline()` should behave like a cache write: overwrite current route data or clear it when the route is unavailable.
- `GetMapData()` should assemble a lean DTO from existing stored values rather than re-running any provider logic.
- The store should remain the only place that knows the final SQLite schema and migration shape.

### API assembly layer

- `server.go` should expose `GET /api/map-data` and refresh routes only; it should not reconstruct raw POI geometry from scratch.
- The API layer should wrap responses in the existing `{ data: ... }` envelope and leave formatting decisions to the frontend-v2.
- `MapDataApartment` should remain a curated read model, not the full apartment record.

### Snapshot policy

- Apartment snapshots are append-only in the backend DB.
- One current snapshot pointer identifies the active record set.
- `GET /api/map-data` serves the current materialized snapshot only.
- Hidden history stays backend-only; the browser cache mirrors only the current snapshot.

### End-to-end backend flows

#### Refresh map data for one apartment

```
POST /api/apartments/:id/refresh { domains: ["map_data"] }
  ↓
server.go resolves apartment + preferences
  ↓
Clients.Refresh() executes map_data refresh path
  ↓
poiDisplay() captures retained POI points
  ↓
commute() captures retained route polyline metadata
  ↓
Store writes poi_points + route_polyline
  ↓
server returns refreshed apartment in { data: ... }
```

#### Read map data for the map tab

```
GET /api/map-data
  ↓
Store.GetMapData()
  ↓
join apartments + poi_points + route_polyline
  ↓
return lean MapDataApartment list for the current snapshot
  ↓
jsonResponse() wraps response in API envelope
```

### DTO contract

`GET /api/map-data` should return a curated `MapDataApartment` read model rather than the full apartment record. The intent is to give the map everything it needs and nothing it does not.

Expected top-level fields per apartment:

- `id`
- `addressInput`
- `latitude`
- `longitude`
- `finalDecisionScore`
- `commuteMinutes`
- `POIDisplayRefreshedAt`
- `CommuteRefreshedAt`
- `GeocodedAt`
- `poiPoints[]`
- `routePolyline`

Notes:

- `poiPoints[]` should contain the stored POI rows associated with the apartment, not recomputed aggregates.
- `routePolyline` should be the stored route payload, or `null` when no route is available.
- This DTO should not pull in comparison-board-only fields such as tags, review notes, or scoring breakdowns.

### Data shape catalog

The map stack relies on three stable shapes:

#### `POIPoint`

Stored POI row from Overpass/subway data: `id`, `apartmentId`, `name`, `type`, `latitude`, `longitude`, `distanceM`, `osmID`.

#### `RoutePolyline`

Retained Directions geometry: `encoded`, `precision`, `duration`, `distance`, `stepsCount`.

#### `MapDataApartment`

Map read model: `id`, `addressInput`, `latitude`, `longitude`, `finalDecisionScore`, `commuteMinutes`, `POIDisplayRefreshedAt`, `CommuteRefreshedAt`, `GeocodedAt`, `poiPoints[]`, `routePolyline`.

Notes:

- `POIPoint` and `RoutePolyline` are storage shapes.
- `MapDataApartment` is the frontend-v2 DTO.
- None of them should pull in board-only fields.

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
- No frontend-v2 infrastructure (handled by map-foundation change)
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
- Alternatives considered: store full Directions response (bloated), decode polyline to point array (larger, frontend-v2 can decode)

**Decision: Single `GET /api/map-data` endpoint**
- Returns all apartments with nested `poiPoints[]` and `routePolyline` objects
- Simpler than N+1 endpoint calls
- Alternatives considered: add to existing `/api/apartments` response (couples concerns, bloats board data)

**Decision: Reuse existing staleness timestamps, no new columns**
- POI points freshness → `POIDisplayRefreshedAt` (already exists, set when poiDisplay Overpass query runs)
- Route polyline freshness → `CommuteRefreshedAt` (already exists, set when commute Directions call runs)
- No new `poi_fetched_at` or `route_fetched_at` columns — avoids redundancy
- Frontend-v2 maps these existing timestamps to the freshness color indicator

## Risks / Trade-offs

- [Risk] Overpass returns many features; storing all of them increases DB size. → Mitigated: cap at 20 POIs per category per apartment, sorted by distance.
- [Risk] Polyline encoding changes between Google API versions. → Mitigated: store encoding version in metadata JSON, frontend-v2 decoder handles versions.
- [Risk] `GET /api/map-data` returns large payload with many POIs. → Mitigated: frontend-v2 filters by active layer toggles client-side. **Reality check:** payload is POI-dominated (~98%), not apartment-dominated. At realistic counts (81 POIs/apt across all categories), 20 apartments ≈ 293 KB, 50 apartments ≈ 733 KB. For v1's expected small N (3–5 apts per MEMORY.md), this is ~10–15 KB — acceptable. At scale, consider viewport-based filtering or per-apartment lazy loading.
- [Risk] Staleness timestamps drift from actual refresh times. → Mitigated: timestamps set atomically with data insert in same transaction.
- [Risk] Two Overpass queries (poiScoring + poiDisplay) return overlapping POIs, creating duplicate rows. → Mitigated: POI points are stored only from `poiDisplay` (the superset query). `poiScoring` does not store individual points.
- [Risk] Google polyline encoding precision not noted, decoder renders slightly off. → Mitigated: store `{ encoded, precision, duration, distance }` JSON. Precision defaults to 1 (5-digit) matching Google Directions default.

## Migration Plan

1. Migration adds `poi_points` table and two new columns on `apartments`
2. Existing apartments have NULL map data — map tab shows pins but no POI dots or routes initially
3. User triggers refresh → map data populates
4. Rollback: drop columns and table, no data loss for existing functionality

### Decision: map_data is a first-class refresh domain

The map layer should refresh through a dedicated `map_data` domain rather than asking the frontend-v2 to coordinate `commute` and `poi` separately.

- `map_data` maps to the provider calls needed for retained map geometry: `poiDisplay` and `commute`.
- `map_data` does **not** trigger `poiScoring` or `subwayScoring`; those remain scoring-specific domains.
- The refresh orchestrator may still reuse shared provider helpers internally, but the API contract should expose `map_data` as the map-facing unit of refresh.
- This keeps the frontend-v2 map view from needing to know which provider calls are required to rebuild spatial data.

## Pressure-test notes

- POI retention must preserve map-facing categories distinct from scoring categories. `amenity=cafe` and `amenity=bar` cannot collapse into `restaurant` on the map DTO, even if scoring still groups them elsewhere.
- Freshness computation should derive the pin age from the oldest non-nil relevant timestamp on the apartment, using one canonical helper shared with the frontend-v2 map view.
- `map_data` is the user-facing refresh domain. The backend may still implement it by calling `poiDisplay` and `commute` internally, but the frontend-v2 should only need one domain name.

## Cross-change summary

See `docs/architecture/map-stack.md` for the full stack narrative.

In short: the backend retains the map facts, the API exposes a lean map DTO, and the frontend-v2 map surface consumes that DTO without reconstructing spatial data.

## Open Questions

None.
