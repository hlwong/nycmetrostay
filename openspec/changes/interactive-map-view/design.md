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
- No tile-cache implementation in this change (handled by map-foundation)

**Prerequisites (handled by other changes):**
- map-foundation: drawer lifting, Leaflet deps/CSS, tab navigation, tile cache
- store-map-data: POI storage, route polyline, `GET /api/map-data`

Tile caching is intentionally not owned here. This change consumes the prewired Leaflet tile layer from map-foundation and only verifies the behavior in integration tests.

## Map view layer contract

The interactive map is a rendering-and-interaction layer only. It should not reach down into storage or shell state directly; it consumes the shell contract and the map DTO, then emits interaction callbacks upward.

```
Layer 0: backend map data
  GET /api/map-data
        ↓
Layer 1: frontend-v2 data hook
  useMapData()
        ↓
Layer 2: shell contract
  AppShell owns drawer, active tab, banners
        ↓
Layer 3: map surface
  MapTab owns Leaflet + map controls + pin interactions
        ↓
Layer 4: leaf renderers
  pin icons, route shapes, POI dots, controls, legend
```

### Responsibilities by layer

- **Data hook layer** reads map DTOs from browser IndexedDB first, only hits the backend on explicit refresh or cache miss, and does not render Leaflet.
- **Shell layer** owns the shared drawer and tab state; the map can request `openDrawer()` but cannot own the drawer itself.
- **Map surface** owns all view-specific controls: detail mode, POI toggles, viewport filtering, and auto-fit.
- **Leaf renderers** should remain purely visual and receive their state via props.

### Hook topology inside MapTab

The map surface should also be layered internally so data fetching, map state, and rendering stay separated.

```
MapTab
├─ useMapData()        // hydrate cache + explicit refresh path
├─ useMapState()       // detail mode, POI toggles, refresh/loading flags
├─ useLeafletMap()     // map init, fitBounds, invalidation, tile lifecycle
└─ renderers
   ├─ ApartmentPins
   ├─ RouteLayer
   ├─ PoiLayer
   └─ MapControlPanel
```

### Suggested internal responsibilities

- `useMapData()` should own only transport concerns: hydrate browser IndexedDB first, fetch `GET /api/map-data` only on cache miss or explicit refresh, fall back to demo pins only when no cache and no backend data are available, and expose the data source.
- `useMapState()` should own only UI concerns: Territory/Neighborhood/Street mode, category toggles, and any local banner or loading indicator specific to the map.
- `useLeafletMap()` should own only Leaflet lifecycle concerns: initialize once, fit bounds on first open, invalidate size when shown again, and coordinate viewport filtering/debounce.
- Renderers should remain props-only so the map can be tested by state snapshot rather than by hidden side effects.

### Map render contracts

Keep renderers small and props-only:

- `MapControlPanel`: mode/toggle/refresh/reset controls
- `ApartmentPins`: coordinates, freshness, selected/open state; emits pin clicks
- `RouteLayer`: commute minutes + route polyline; render-only
- `PoiLayer`: POI points + active categories + viewport; render-only

### Sequence flows

#### Open the map tab

```
Header tab click
  ↓ activeTab = Map
AppShell renders MapTab
  ↓
useMapData() hydrates from browser IndexedDB cache
  ↓
cache miss only: fetch /api/map-data
  ↓
MapTab initializes Leaflet and fits bounds
```

#### Click a pin

```
ApartmentPins pin click
  ↓ onOpenDrawer('edit', apartmentId)
AppShell drawer state
  ↓
ApartmentDrawer opens with the same apartment record used by the board
```

#### Change detail mode

```
MapControlPanel mode toggle
  ↓ onChangeMode('Neighborhood' | 'Street')
useMapState updates mode
  ↓
RouteLayer / PoiLayer rerender with new display logic
```

#### Toggle POI layers

```
MapControlPanel checkbox click
  ↓ onTogglePoi(category)
useMapState updates active categories
  ↓
PoiLayer rerenders with filtered points
```

### Failure and fallback flows

Fail soft, never dead-end:

- `GET /api/map-data` fails during explicit refresh or cache miss → show demo pins only and let the shell banner explain the fallback.
- Coordinates missing → omit the pin and increment the not-shown count.
- Route missing → show the commute fallback or nothing, depending on minutes.
- POIs missing → render the map without dots; toggles remain available.

### Map data contracts

The map surface relies on a small set of frontend-v2-facing shapes and should treat them as read models.

#### `ApartmentPins` input shape

- `id`
- `addressInput`
- `latitude`
- `longitude`
- `finalDecisionScore`
- freshness timestamps / derived border color

#### `RouteLayer` input shape

- `commuteMinutes`
- `routePolyline`
- `detailMode`
- freshness context

#### `PoiLayer` input shape

- `poiPoints[]`
- active category toggles
- current viewport bounds
- current detail mode

#### `MapControlPanel` input shape

- `mode`
- `poiToggles`
- `loading`
- `notShownCount`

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
- `useMapData` returns lean map data from browser IndexedDB cache or `GET /api/map-data` on cache miss / explicit refresh
- Full apartment fetched from existing store by ID when drawer opens
- No merge — map doesn't need `positiveTags`, drawer doesn't need `poiPoints`
- Alternatives considered: merged state (bloated), separate stores (duplication)

**Decision: Map read-only for coordinates**
- Geocoding is a board concern, not a map concern
- Map displays, board manages data
- Alternatives considered: geocode button on map (blurs mental model), auto-geocode (silent side-effect)

**Decision: Demo fallback — pins only, no POIs/routes**
- When backend unreachable and no cache exists, map renders with demo apartment coordinates
- POI and route layers empty — no synthetic data
- Alternatives considered: synthetic POIs (false precision), empty state (no map at all)

**Decision: Refresh — all apartments, brief spinner**
- Single "Refresh" button triggers `map_data` domain for all apartments
- Brief spinner overlay during fetch
- Alternatives considered: refresh visible only (complex), per-apt only (tedious)

**Decision: Load strategy — cache-first on tab click, explicit refresh only**
- `useMapData()` reads browser IndexedDB first and only fetches backend data on cache miss or explicit refresh
- No optional background revalidate path
- Cache hydration runs in parallel with Leaflet map initialization
- Alternatives considered: eager network fetch on tab click (too expensive), background revalidate (violates explicit refresh rule)

**Decision: Current snapshot lives in browser IndexedDB**
- Browser cache stores only the current snapshot
- The backend DB remains canonical and retains snapshot history
- Explicit refresh replaces the current browser snapshot; no TTL-based invalidation
- Alternatives considered: localStorage (too small and synchronous), browser history ring (more UI and storage complexity)

**Decision: Error state — demo pins + auto-dismiss banner**
- On fetch failure with no cached data, map shows demo pins with an offline banner
- If cached data already exists, keep showing the cached map data and surface the error banner instead of replacing it with demo data
- Banner auto-dismisses after 5s
- Alternatives considered: dead screen with retry (frustrating), silent fallback (hidden problem)

**Decision: Frontend-v2 runs locally for hot reload**
- `npm run dev` in separate terminal, Vite proxy to Docker backend at `localhost:8080`
- Enables instant hot reload without Docker rebuild cycle
- Documented in proposal impact section

## Pressure-test notes

- Freshness borders should use one canonical helper that looks at the oldest non-nil timestamp among the data the map actually shows. Keep the rule stable between pins and tests.
- POI toggles must read from backend-retained map categories, not from the scoring classifier’s collapsed buckets.
- The map refresh button should speak `map_data` to the backend-facing refresh layer, even if the backend composes that domain from `poiDisplay` and `commute`.

## Risks / Trade-offs

- [Risk] Large POI datasets (20 categories × 20 POIs × 20 apts = 8000 dots) could slow rendering. → Mitigated: viewport filter with 200ms debounce on `moveend`. Only 5 of 8 toggles on by default.
- [Risk] Map tab loads slow on first visit (tiles streaming in). → Mitigated: cache hydration + Leaflet init in parallel. Tile cache (map-foundation) eliminates repeat cost.
- [Risk] Drawer + map interaction conflicts (drawer covers map). → Mitigated: drawer slides from right, map remains visible on left. Pin remains interactive.
- [Risk] Polyline decoder renders slightly off paths if precision mismatches. → Mitigated: backend stores precision level (store-map-data), frontend-v2 passes it to `@googlemaps/polyline-codec` decoder (dep installed in map-foundation).
- [Risk] Overlapping Territory circles at dense apartment clusters. → Mitigated: 15% fill keeps circles subtle. Users switch to Neighborhood/Street for detail.
- [Risk] Color-blind users can't distinguish POI categories by color alone. → Mitigated: hover tooltip shows category name explicitly.

## Migration Plan

1. map-foundation: Leaflet deps/CSS installed, tab bar added, tile cache wired, drawer lifted
2. store-map-data: `GET /api/map-data` endpoint live with POI points and route polylines
3. This change: MapTab component connects to tab bar, hydrates from browser IndexedDB and refreshes the backend data on explicit user action
4. Test with Docker backend + local frontend-v2
5. No rollback needed — additive feature, board tab unaffected

## Cross-change summary

See `docs/architecture/map-stack.md` for the full stack narrative.

In short: the map surface consumes the lean DTO, renders pins/routes/POIs with Leaflet, and opens the shared drawer through shell-owned callbacks.

## Open Questions

None — all resolved via grill session.
