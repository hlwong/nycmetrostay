## Context

The app currently has a single view: the comparison board (table of apartments with 19 rows each). Users need to understand spatial relationships — which apartments are near each other, which have better walkable POI density, how commute routes compare — but this is conveyed only through numbers. This change adds a map as the primary spatial view, accessible via a tab alongside the existing board.

## Goals / Non-Goals

**Goals:**
- Leaflet-based interactive map showing all NYC boroughs
- Apartment pins with data freshness-colored borders
- Pin click → existing apartment drawer (no new interaction pattern)
- Commute routes: radius circles (territory) → cached polylines (neighborhood/street)
- POI layer toggles for 8 categories
- Three-mode explicit detail control: Territory / Neighborhood / Street
- Lazy IndexedDB tile caching (cache as you zoom, no bulk download)
- Tab navigation: Board (existing) + Map (new)

**Non-Goals:**
- No Google Maps JS API (Leaflet + OSM tiles only)
- No real-time transit or live routing
- No map-based apartment search
- No route animation or turn-by-turn display
- No clustering of apartment pins (max ~50 apts, not needed)

## Decisions

**Decision: Leaflet over MapLibre**
- Leaflet: 50kb, simple API, mature tile cache ecosystem, OSM-native
- MapLibre: 250kb, vector tiles, 3D — powerful but overkill for point markers + polylines
- Alternatives considered: Google Maps JS (already have key, but heavy and tile-uncacheable), OpenLayers (heavy, steep learning curve)

**Decision: Leaflet.TileLayer with idb-keyval for tile caching**
- Tiles cached in IndexedDB as user pans/zooms
- No initial bulk download — small footprint, tiles accumulate naturally
- `idb-keyval` for simple async storage, no complex schema
- Alternatives considered: `leaflet-tilelayer-ambient` (ServiceWorker, more complex setup), browser cache alone (not persistent across sessions)

**Decision: Tab navigation, not side-by-side layout**
- Map and board are distinct mental models — exploration vs comparison
- Tab keeps each view full-screen, no split-pane complexity
- Alternatives considered: side panel (competes for space), drawer overlay (map is secondary, contradicts "map is primary" goal)

**Decision: Lift drawer state to App level**
- Currently `useDrawer` is called inside `App` but the drawer is only triggered by Board
- MapTab needs to call `openDrawer()` too, so `openDrawer`/`closeDrawer` are passed to both Board and MapTab
- Drawer renders at App level (outside the tab content) so it overlays whichever tab is active
- Alternatives considered: duplicate drawer state in MapTab (inconsistent), drawer-only-in-Board (map can't show detail)

**Decision: Three explicit detail modes, not zoom-driven**
- Territory: commute radius circles, POI cluster dots, large pins with address+score
- Neighborhood: dashed route polylines, individual POI dots, medium pins
- Street: solid routes with names, POI labels on hover, compact pins
- User controls detail regardless of zoom — consistent experience
- Alternatives considered: zoom-driven (automatic but opaque), accuracy slider (continuous, too many states)

**Decision: Freshness color gradient on pin borders**
- Green (< 1 week) → Yellow (1-3 weeks) → Red (> 3 weeks) → Gray (never fetched)
- Computed from oldest data point per apartment (geocode, commute, POI, subway)
- Alternatives considered: tooltip only (hidden until hover), badge on pin (cluttered), drawer-only (requires click)

**Decision: POI categories from Overpass, not Google Places**
- Free, no rate limit, sufficient data quality for apartment comparison
- Categories mapped to Overpass tags: shop=supermarket, amenity=cafe, etc.
- Alternatives considered: Google Places (paid, rate-limited, better reviews), hybrid (unnecessary complexity)

**Decision: Existing drawer for apartment detail**
- Reuses existing 19-row comparison panel
- No new UI pattern to learn
- Adds freshness strip + refresh buttons at top when opened from map

**Decision: Frontend runs locally for hot reload**
- `npm run dev` in separate terminal, Vite proxy to Docker backend at `localhost:8080`
- Enables instant hot reload without Docker rebuild cycle
- Documented in proposal impact section

## Risks / Trade-offs

- [Risk] Leaflet polyline decoding for Google encoded polylines requires a decoder. → Mitigated: `@googlemaps/polyline-codec` package (tiny, standalone).
- [Risk] Large POI datasets (20 categories × 20 POIs × 20 apts = 8000 dots) could slow rendering. → Mitigated: only show POIs for visible viewport using Leaflet `eachLayer` filter. Toggle layers off by default except Essentials.
- [Risk] IndexedDB tile cache grows unbounded. → Mitigated: cap at 5000 tiles, LRU eviction via `idb-keyval` size check.
- [Risk] Map tab loads slow on first visit (tiles streaming in). → Mitigated: show "Loading map…" skeleton, tiles cache for subsequent visits.
- [Risk] Drawer + map interaction conflicts (drawer covers map). → Mitigated: drawer slides from right, map remains visible on left. Pin remains interactive.
- [Risk] Polyline decoder renders slightly off paths if precision mismatches. → Mitigated: backend stores precision level (Change B), frontend passes it to `@googlemaps/polyline-codec` decoder.

## Migration Plan

1. Add Leaflet dependency and CSS
2. Create MapTab component (initially with demo data)
3. Add tab navigation to App
4. Connect to `GET /api/map-data` endpoint (from Change B)
5. Test with Docker backend + local frontend
6. No rollback needed — additive feature, board tab unaffected

## Open Questions

- Should POI dots show labels on hover or click? Leaning toward hover tooltip (lightweight, no state).
- Should the map auto-fit bounds to show all apartment pins on load? Yes, `map.fitBounds()` around all pins.
- How to handle apartments with no coordinates (lat/lng = 0)? Exclude from map, show count: "2 apartments not shown (no coordinates)".
