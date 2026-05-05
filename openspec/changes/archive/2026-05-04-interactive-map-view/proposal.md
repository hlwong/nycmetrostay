## Why

The comparison board is the only view in the app. Apartment proximity, neighborhood walkability, and commute routes are currently conveyed only through numbers. A map view makes spatial relationships immediately visible — which apartments are near each other, which have better walkable POI density, and how commute routes compare visually.

## What Changes

- New `MapTab` component with Leaflet-powered interactive map
- Tab navigation: existing "Board" tab + new "Map" tab in the app header
- Apartment pins on the map with age-colored borders (green → yellow → red based on data freshness)
- Pin click opens the existing apartment drawer (requires lifting drawer state from Board to App level so MapTab can also trigger it)
- Commute visualization: radius circles (territory mode) → cached route polylines (neighborhood/street mode)
- POI layer toggles: grocery, pharmacy, coffee, restaurant, gym, park, bar, subway (on by default)
- Explicit detail control: three-mode toggle `[Territory] [Neighborhood] [Street]`
- POI data sourced from Overpass (stored by backend), not Google Places
- Freshness indicator: pin border color gradient (green = fresh, yellow = waning, red = stale)

**Non-goals:**
- No real-time transit tracking
- No map-based search (e.g., "find apartments near this location")
- No Google Maps JS API — using Leaflet + OSM tiles
- No route animation or step-by-step directions display
- No tile-cache implementation in this change — map-foundation owns the Leaflet tile cache

## Capabilities

### New Capabilities

- `interactive-map-view`: Leaflet-based map tab rendering apartment pins, commute routes, POI layers, with detail controls and freshness indicators.

### Modified Capabilities

_(none)_

## Impact

- `frontend-v2/package.json` — add `leaflet`, `@googlemaps/polyline-codec`
- `frontend-v2/src/App.tsx` — tab navigation, MapTab import
- `frontend-v2/src/components/MapTab.tsx` — new component (map, pins, layers, controls)
- `frontend-v2/src/hooks/useMapData.ts` — new hook for fetching/caching map data
- `frontend-v2/index.html` — Leaflet CSS import
- `frontend-v2/src/index.css` — Leaflet map container styles

**Local dev:** Frontend-v2 runs in a separate terminal with `cd frontend-v2 && npm run dev` (Vite on `localhost:5173`, proxies `/api` → `localhost:8000`). Backend runs in Docker (`docker compose up -d backend`). Both backend and frontend-v2 can be developed independently with hot reload on the frontend-v2 side.
