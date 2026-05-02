# Map data storage architecture

This document describes the backend layer that preserves spatial data for the map view.
The backend DB is the canonical home for apartment snapshots and derived map-data snapshots; the browser keeps only the current snapshot mirror in IndexedDB.

The backend computes POI summaries and commute results. The map stack adds retention so the frontend renders POI dots and route lines without re-running spatial queries on every read.

## Backend model

```mermaid
flowchart TD
  A[integrations / providers] --> B[persistence / store]
  B --> C[API assembly]
```

### Layer responsibilities

| Layer | Responsibility |
|---|---|
| Provider layer | Fetch external spatial data and normalize it into models |
| Store layer | Own the final SQLite schema and retain the spatial facts |
| API layer | Expose the read model and refresh routes |

## Snapshot policy

- The backend stores an append-only history of apartment snapshots.
- One current snapshot pointer identifies the active working set.
- Browser IndexedDB mirrors only the current snapshot for cache-first startup.
- If the current snapshot already exists, reads should not recompute map data on the fly.

## Data shapes

| Shape | Fields | Use |
|---|---|---|
| `POIPoint` | `id`, `apartmentId`, `name`, `type`, `latitude`, `longitude`, `distanceM`, `osmID` | Retained POI feature from Overpass or subway candidate data |
| `RoutePolyline` | `encoded`, `precision`, `duration`, `distance`, `stepsCount` | Compact route geometry plus metadata for frontend decoding |
| `MapDataApartment` | `id`, `addressInput`, `latitude`, `longitude`, `finalDecisionScore`, `commuteMinutes`, `POIDisplayRefreshedAt`, `CommuteRefreshedAt`, `GeocodedAt`, `poiPoints[]`, `routePolyline` | Lean frontend DTO for the map view |

### Shape notes

- `POIPoint` and `RoutePolyline` are storage shapes.
- `MapDataApartment` is the frontend DTO.
- None of them pull in board-only fields.

## Provider layer

- `poiDisplay()` is the source of truth for stored POI points.
- `subwayScoring()` contributes subway stations into the same POI store.
- `commute()` remains responsible for route metadata extraction.
- The provider layer does not write SQL directly.

## Store layer

- create/alter the tables
- insert/update/query POI rows
- store route polyline JSON on apartments
- assemble a lean map DTO

## API layer

- `GET /api/map-data`
- `POST /api/apartments/:id/refresh` with `map_data`
- envelope serialization via `{ data: ... }`

## Refresh semantics

The map layer refreshes through a dedicated `map_data` domain and materializes the current snapshot at refresh time.

- `map_data` maps to the provider calls needed for retained map geometry.
- `map_data` does **not** trigger `poiScoring` or `subwayScoring`.
- the refresh orchestrator may reuse shared provider helpers internally.
- the frontend does not need to know which provider calls rebuild the geometry.

## Consistency rules

| Rule | Behavior |
|---|---|
| POI rows | Replace-all per apartment refresh |
| Route polyline | Store as a compact encoded string plus metadata |
| Freshness | Reuse existing timestamps |
| Timestamp columns | No new columns required |
| API shape | Lean and deterministic |

## Endpoint contract

`GET /api/map-data` returns the current materialized list of `MapDataApartment` records wrapped in the existing API envelope.

The endpoint returns what the map needs and nothing more:

- apartment identity
- coordinates
- final decision score
- commute minutes
- staleness timestamps
- retained POIs
- retained route polyline

## Failure behavior

- if POI or route data is missing, the record still appears
- if the route is unavailable, `routePolyline` is `null`
- if there are no POI points, `poiPoints` is an empty array
- if the backend refresh fails, the frontend continues with fallback data

## File map

- `backend/internal/integrations/providers.go` — provider adapters and refresh orchestration
- `backend/internal/data/store.go` — schema, migrations, queries, DTO assembly
- `backend/internal/app/server.go` — refresh endpoints and map-data endpoint
- `backend/internal/models/models.go` — model structs
