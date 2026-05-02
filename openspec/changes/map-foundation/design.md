## Context

This change is the foundation for the interactive map view (Change C). It has two concerns:

1. **Coordinates gap:** The backend `Apartment` model already stores `latitude` and `longitude` as `float64`. The API serializes them in JSON wrapped in `{ data: ... }` envelope (via `jsonResponse()` since initial commit). The frontend already expects and parses this envelope format. The only gap: the frontend `Apartment` interface has no `latitude`/`longitude` fields — so even when the API is reachable, the coordinate fields are silently dropped during JSON parsing.

2. **Map infrastructure:** The map component needs Leaflet installed, drawer state lifted to App level (so map can open the drawer too), and tab navigation between Board and Map. These are structural changes that don't depend on the map component itself.

## Goals / Non-Goals

**Goals:**
- Frontend `Apartment` type includes `latitude` and `longitude` as nullable numbers
- Coordinates flow from backend API response through to frontend state
- Demo data includes realistic NYC coordinates
- Map infrastructure prep: drawer lifting, Leaflet deps/CSS, tab navigation

**Non-Goals:**
- No new API endpoints
- No map rendering (handled by Change C)
- No tile caching (handled by Change B)

## Decisions

**Decision: nullable `number | null`, not `number`**
- Backend uses `0` as sentinel for "not geocoded yet". Frontend treats `0` as `null` for display, so the type allows `null` for clarity.
- Alternatives considered: always `number` (matches backend), `GeoPoint` struct (overkill for two fields).

**Decision: no transformation layer**
- Fields pass through raw from API. No coordinate system conversion, no clustering, no projection. That belongs in the map view (Change C).

**Decision: Leaflet over MapLibre** (moved from Change C)
- Leaflet: 50kb, simple API, mature tile cache ecosystem, OSM-native
- MapLibre: 250kb, vector tiles, 3D — powerful but overkill for point markers + polylines

**Decision: Tab navigation, not side-by-side layout** (moved from Change C)
- Map and board are distinct mental models — exploration vs comparison
- Tab keeps each view full-screen, no split-pane complexity

**Decision: Lift drawer state to App level** (moved from Change C)
- Currently `useDrawer` is called inside `App` but drawer is only triggered by Board
- MapTab needs to call `openDrawer()` too, so `openDrawer`/`closeDrawer` passed to both
- Drawer renders at App level (outside tab content) so it overlays whichever tab is active

**Decision: Leaflet.TileLayer with idb-keyval for tile caching** (moved from Change C)
- Tiles cached in IndexedDB as user pans/zooms
- No initial bulk download — small footprint, tiles accumulate naturally
- `idb-keyval` for simple async storage, no complex schema
- Alternatives considered: `leaflet-tilelayer-ambient` (ServiceWorker, more complex setup), browser cache alone (not persistent across sessions)

## Risks / Trade-offs

- [Risk] Demo data coordinates are approximations, not exact addresses. → Acceptable for visual testing.
- [Risk] IndexedDB tile cache grows unbounded. → Mitigated: cap at 5000 tiles, LRU eviction via `idb-keyval` size check.

## Migration Plan

No migration. Purely additive type fields. Frontend hot reload picks up the change immediately.

## Open Questions

None.
