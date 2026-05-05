## 1. Data hook

- [x] 1.1 Create `useMapData.ts` hook — reads browser IndexedDB current snapshot first, fetches `GET /api/map-data` only on cache miss or explicit refresh, handles fallback to demo data
- [x] 1.2 Create freshness computation utility — calculates age color (green/yellow/red/gray) from `POIDisplayRefreshedAt` and `CommuteRefreshedAt`
- [x] 1.3 Define freshness helper against the oldest non-nil relevant timestamp set used by the map pins

## 2. Map component

- [x] 2.1 Create `MapTab.tsx` component with Leaflet map initialization and auto-fit bounds
- [x] 2.2 Render apartment pins with freshness-colored borders
- [x] 2.3 Wire pin click to call `openDrawer('edit', apartmentId)`
- [x] 2.4 Render commute radius circles (Territory mode)
- [x] 2.5 Render commute route polylines (Neighborhood/Street modes), decode Google encoded polyline with stored precision level

## 3. POI layers

- [x] 3.1 Render POI dots per category, filtered by active toggles
- [x] 3.2 Implement POI layer toggle controls (8 categories)
- [x] 3.3 Optimize: only render POI dots within current map viewport
- [x] 3.4 Keep POI toggle labels one-to-one with backend-retained categories (`grocery`, `pharmacy`, `coffee`, `restaurant`, `gym`, `park`, `bar`, `subway`)

## 4. Controls

- [x] 4.1 Implement detail mode toggle: [Territory] [Neighborhood] [Street]
- [x] 4.2 Implement POI layer checkboxes panel
- [x] 4.3 Add "X apartments not shown" count for missing coordinates
- [x] 4.4 Add map refresh button that explicitly refreshes cache
- [x] 4.5 Wire the map refresh button to the `map_data` domain and replace the cached browser IndexedDB current snapshot on success

## 5. Verify

- [x] 5.1 Start backend in Docker (`docker compose up -d backend`)
- [x] 5.2 Start frontend-v2 in separate terminal (`cd frontend-v2 && npm run dev`), Vite proxies `/api` → `localhost:8000`
- [x] 5.3 Verify map loads from the cached browser IndexedDB current snapshot on tab open, bootstraps from API only on cache miss, and refreshes only on explicit user action
- [x] 5.4 Test all three detail modes render correctly
- [x] 5.5 Test POI toggles show/hide dots
- [x] 5.6 Test pin click opens drawer with correct apartment data
- [x] 5.7 Verify the map-foundation tile cache: reload page, tiles load from cache (check Network tab)
- [x] 5.8 Run Biome lint and Prettier format checks
- [x] 5.9 Run `tsc --noEmit` for type safety
