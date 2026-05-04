## Why

The map view (Change C) needs two things before it can render: apartment coordinates in the frontend-v2 type, and the map infrastructure (Leaflet deps, drawer lifting, tab navigation). This change provides both — it's the foundation the map builds on.

The backend already computes and stores `latitude`/`longitude` for each apartment, but the frontend-v2 `Apartment` type doesn't capture them. Without these fields the map can't render apartment pins. The `{ data: ... }` response envelope was already in place since the initial backend commit.

Separately, the map needs Leaflet installed, drawer state lifted to App level, a tab bar for Board/Map navigation, and a tile cache that persists across sessions. These are structural changes that don't depend on the map component itself — they can be built now and wired up later.

## What Changes

- Add `latitude: number | null` and `longitude: number | null` to the frontend-v2 `Apartment` interface
- Verify `loadApartments()` passes through the latitude/longitude fields from API response
- Update demo apartment data to include realistic NYC coordinates
- Lift drawer state to App level (available to both Board and future MapTab)
- Install Leaflet + deps, add CSS/styles
- Implement Leaflet tile caching in IndexedDB so tiles persist across sessions
- Add tab bar to App header: [Board] [Map] (Map tab shows placeholder for now)

## Capabilities

### New Capabilities

- `apartment-coordinates`: Frontend-v2 Apartment type includes latitude/longitude fields, populated from backend API response and demo data.
- `map-infrastructure`: Leaflet deps installed, tile caching wired, drawer lifted to App level, tab navigation added.

### Modified Capabilities

_(none)_

## Impact

- `frontend-v2/src/types.ts` — Apartment interface (add lat/lng fields)
- `frontend-v2/src/data.ts` — demoApartments data (add coords)
- `frontend-v2/src/App.tsx` — drawer state lifted, tab bar added
- `frontend-v2/src/index.html` or `main.tsx` — Leaflet CSS import
- `frontend-v2/src/index.css` — Leaflet map container styles
- `frontend-v2/package.json` — add `leaflet`, `idb-keyval`
- `backend/internal/app/server.go` — no change (envelope already in place)

**Local dev:** Frontend-v2 runs in a separate terminal with `npm run dev` (Vite on `localhost:5173`, proxies `/api` → `localhost:8000`). Backend runs in Docker (`docker compose up -d backend`). Hot reload works without rebuilding containers.
