## Why

The interactive map needs per-apartment POI locations (for map dots) and commute route polylines (for route lines). Currently the backend discards individual POI locations after computing aggregate scores, and doesn't store the transit route geometry. This change adds storage and retrieval for that spatial data.

## What Changes

- New `poi_points` table: `apartment_id` (FK), `name`, `type` (grocery, cafe, pharmacy, etc.), `latitude`, `longitude`, `distance_m`, `osm_id`, `fetched_at`
- New `route_polyline` column on `apartments` table: stores encoded polyline string + metadata as JSON from Google Directions API response
- Modify Overpass handler to persist individual POI feature locations (not just aggregate scores)
- Modify commute handler to persist route polyline when Directions API returns it
- New endpoint: `GET /api/map-data` — returns all apartments with their POI points and route polylines
- New endpoint: `POST /api/apartments/:id/refresh-map-data` — re-fetches POI points and/or route for a single apartment
- Staleness tracking: reuse existing `POIDisplayRefreshedAt` (for POI points) and `CommuteRefreshedAt` (for route) — no new columns needed
- New endpoints follow the `{ data: ... }` envelope pattern established by map-foundation

## Capabilities

### New Capabilities

- `map-data-storage`: Backend stores individual POI locations (from Overpass) and commute route polylines (from Google Directions) per apartment. Exposes them via a dedicated map data endpoint with staleness metadata.

### Modified Capabilities

_(none — existing scoring behavior is unchanged, this only adds data retention)_

## Impact

- `backend/internal/data/store.go` — migration for new table and columns
- `backend/internal/models/models.go` — new `POIPoint` struct
- `backend/internal/integrations/providers.go` — store POI locations and route polyline
- `backend/internal/app/server.go` — new HTTP endpoints
- `backend/internal/app/config.go` — no change (same API keys used)

**Local dev:** Backend rebuilt via `docker compose up --build -d backend`. Frontend-v2 runs separately (`cd frontend-v2 && npm run dev`) and can test against live endpoints or mock data.
