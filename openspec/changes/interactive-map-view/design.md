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

**Non-Goals:**
- No Google Maps JS API (Leaflet + OSM tiles only)
- No real-time transit or live routing
- No map-based apartment search
- No route animation or turn-by-turn display
- No clustering of apartment pins (max ~50 apts, not needed)

**Prerequisites (handled by other changes):**
- map-foundation: drawer lifting, Leaflet deps/CSS, tab navigation, tile cache
- store-map-data: POI storage, route polyline, `GET /api/map-data`

## Decisions

**Decision: Leaflet over MapLibre**
- Leaflet: 50kb, simple API, mature tile cache ecosystem, OSM-native
- MapLibre: 250kb, vector tiles, 3D — powerful but overkill for point markers + polylines
- Alternatives considered: Google Maps JS (already have key, but heavy and tile-uncacheable), OpenLayers (heavy, steep learning curve)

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

**Decision: OSM tile provider**
- Default `https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`
- Free, no key needed, universally readable
- Alternatives considered: CartoDB (cleaner aesthetic but unnecessary for v1), multi-provider toggle (overkill)

**Decision: Map component stays mounted on tab switch**
- Map stays in DOM when user switches to Board tab, hidden via CSS
- Avoids costly Leaflet re-initialization (tiles, layers, events) on every switch
- Alternatives considered: destroy on unmount (wasteful), conditional render (same problem)

**Decision: Custom divIcon pins, 3 sizes by mode**
- Territory: large pin with address + score badge
- Neighborhood: medium pin with address only
- Street: compact dot + score
- CSS-controlled, no image assets, freshness color on border
- Alternatives considered: default Leaflet markers (boring, no data), circle markers (no text)

**Decision: POI dots color-coded per category (semantic palette)**
- grocery=green, pharmacy=blue, restaurant=orange, coffee=brown
- gym=red, park=teal, bar=purple, subway=gray
- Instant visual scanning without hover
- Alternatives considered: icon markers (asset management), uniform dots + hover (forces interaction)

**Decision: Toggle defaults — 5 on by default**
- Grocery, pharmacy, restaurant, coffee, subway checked on load
- Gym, park, bar unchecked
- Balances context ("where's my food?") with clutter avoidance
- Alternatives considered: all off (barren map), all on (dot soup)

**Decision: Territory radius — fixed 0.15 mi/min heuristic**
- Commute minutes × 0.15 = circle radius in miles
- Rough walking/transit average, ballpark by design
- Accurate polylines available at Neighborhood/Street mode
- Alternatives considered: backend-derived (overhead), skip circles (loses scale cue)

**Decision: Polyline styling — single color, 3px weight**
- All routes same color (dark blue), distinguished by tracing to pin
- Freshness color on pin conveys data quality
- Alternatives considered: color-matched to pin (complex), per-apt palette (rainbow soup)

**Decision: Territory circle — 15% fill, thin border**
- Light fill lets POI dots and pins show through
- Same border color as routes for consistency
- Alternatives considered: gradient fill (complex), border-only (loses area sense)

**Decision: POI tooltip — name + walk time only**
- Format: "Key Food · 3 min"
- Category redundant (dot color conveys it), miles abstract (walk time actionable)
- Alternatives considered: name + category + distance (redundant), name + miles + minutes (cluttered)

**Decision: Missing coords — corner badge**
- Small gray pill in map corner: "2 not shown (no coordinates)"
- Auto-dismisses when all apartments have coordinates
- Alternatives considered: console only (invisible), inline text (intrusive)

**Decision: Zero commute — skip circle**
- No radius circle drawn when commuteMinutes is 0
- Gray freshness border on pin already signals "no data"
- Alternatives considered: minimum circle (misleading), phantom circle with ? (confusing)

**Decision: POI viewport filter — 200ms debounce on moveend**
- Filter POI dots to visible viewport on Leaflet `moveend` event, debounced 200ms
- Cuts re-renders by ~70% during drag, imperceptible lag to user
- Alternatives considered: every frame (wasteful), no debounce (choppy)

**Decision: Auto-fit — tight bounds, default Leaflet padding**
- `map.fitBounds()` around all apartment pins on first tab open
- Default padding, no custom margin
- Alternatives considered: generous padding (unnecessary at small N), fixed borough zoom (rigid)

**Decision: Hook data shape — lean DTO + lookup by ID**
- `useMapData` returns lean map data from `GET /api/map-data`
- Full apartment fetched from existing store by ID when drawer opens
- No merge — map doesn't need `positiveTags`, drawer doesn't need `poiPoints`
- Alternatives considered: merged state (bloated), separate stores (duplication)

**Decision: Map read-only for coordinates**
- Geocoding is a board concern, not a map concern
- Map displays, board manages data
- Alternatives considered: geocode button on map (blurs mental model), auto-geocode (silent side-effect)

**Decision: Demo fallback — pins only, no POIs/routes**
- When backend unreachable, map renders with demo apartment coordinates
- POI and route layers empty — no synthetic data
- Alternatives considered: synthetic POIs (false precision), empty state (no map at all)

**Decision: Refresh — all apartments, brief spinner**
- Single "Refresh" button triggers `map_data` domain for all apartments
- Brief spinner overlay during fetch
- Alternatives considered: refresh visible only (complex), per-apt only (tedious)

**Decision: Load strategy — eager on tab click**
- Data fetch starts immediately when Map tab is clicked
- Runs in parallel with Leaflet map initialization
- Alternatives considered: lazy on map ready (sequential), pre-fetch on hover (fragile)

**Decision: Error state — demo pins + auto-dismiss banner**
- On fetch failure, map shows demo pins with "Offline — using cached data" banner
- Banner auto-dismisses after 5s
- Alternatives considered: dead screen with retry (frustrating), silent fallback (hidden problem)

**Decision: Frontend runs locally for hot reload**
- `npm run dev` in separate terminal, Vite proxy to Docker backend at `localhost:8080`
- Enables instant hot reload without Docker rebuild cycle
- Documented in proposal impact section

## Risks / Trade-offs

- [Risk] Large POI datasets (20 categories × 20 POIs × 20 apts = 8000 dots) could slow rendering. → Mitigated: viewport filter with 200ms debounce on `moveend`. Only 5 of 8 toggles on by default.
- [Risk] Map tab loads slow on first visit (tiles streaming in). → Mitigated: eager data fetch + Leaflet init in parallel. Tile cache (map-foundation) eliminates repeat cost.
- [Risk] Drawer + map interaction conflicts (drawer covers map). → Mitigated: drawer slides from right, map remains visible on left. Pin remains interactive.
- [Risk] Polyline decoder renders slightly off paths if precision mismatches. → Mitigated: backend stores precision level (store-map-data), frontend passes it to `@googlemaps/polyline-codec` decoder (dep installed in map-foundation).
- [Risk] Overlapping Territory circles at dense apartment clusters. → Mitigated: 15% fill keeps circles subtle. Users switch to Neighborhood/Street for detail.
- [Risk] Color-blind users can't distinguish POI categories by color alone. → Mitigated: hover tooltip shows category name explicitly.

## Migration Plan

1. map-foundation: Leaflet deps/CSS installed, tab bar added, tile cache wired, drawer lifted
2. store-map-data: `GET /api/map-data` endpoint live with POI points and route polylines
3. This change: MapTab component connects to tab bar, pulls data from endpoint
4. Test with Docker backend + local frontend
5. No rollback needed — additive feature, board tab unaffected

## Open Questions

None — all resolved via grill session.
