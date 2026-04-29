## 0. Drawer lifting (prerequisite)

- [ ] 0.1 Lift drawer state to App level — `openDrawer`/`closeDrawer` available to both Board and MapTab
- [ ] 0.2 Pass drawer callbacks to Board and MapTab as props
- [ ] 0.3 Drawer renders at App level (outside tab content) so it overlays whichever tab is active

## 1. Setup

- [ ] 1.1 Install dependencies: `leaflet`, `idb-keyval`, `@googlemaps/polyline-codec`
- [ ] 1.2 Add Leaflet CSS import to `index.html` or `main.tsx`
- [ ] 1.3 Add Leaflet map container styles to `index.css` (height, z-index fix for markers)

## 2. Data hook

- [ ] 2.1 Create `useMapData.ts` hook — fetches `GET /api/map-data`, handles fallback to demo data
- [ ] 2.2 Create freshness computation utility — calculates age color (green/yellow/red/gray) from `POIDisplayRefreshedAt` and `CommuteRefreshedAt`

## 3. Map component

- [ ] 3.1 Create `MapTab.tsx` component with Leaflet map initialization and auto-fit bounds
- [ ] 3.2 Render apartment pins with freshness-colored borders
- [ ] 3.3 Wire pin click to call `openDrawer('edit', apartmentId)`
- [ ] 3.4 Render commute radius circles (Territory mode)
- [ ] 3.5 Render commute route polylines (Neighborhood/Street modes), decode Google encoded polyline with stored precision level

## 4. POI layers

- [ ] 4.1 Render POI dots per category, filtered by active toggles
- [ ] 4.2 Implement POI layer toggle controls (8 categories)
- [ ] 4.3 Optimize: only render POI dots within current map viewport

## 5. Controls

- [ ] 5.1 Implement detail mode toggle: [Territory] [Neighborhood] [Street]
- [ ] 5.2 Implement POI layer checkboxes panel
- [ ] 5.3 Add "X apartments not shown" count for missing coordinates
- [ ] 5.4 Add map refresh button

## 6. Tile caching

- [ ] 6.1 Implement IndexedDB tile cache with Leaflet custom tile layer
- [ ] 6.2 Cap cache at 5000 tiles with LRU eviction

## 7. Tab navigation

- [ ] 7.1 Add tab bar to App header: [Board] [Map]
- [ ] 7.2 Wire tab state to show/hide Board vs MapTab components

## 8. Verify

- [ ] 8.1 Start backend in Docker (`docker compose up -d backend`)
- [ ] 8.2 Start frontend in separate terminal (`cd frontend && npm run dev`), Vite proxies `/api` → `localhost:8000`
- [ ] 8.3 Verify map loads with pins from API data
- [ ] 8.4 Test all three detail modes render correctly
- [ ] 8.5 Test POI toggles show/hide dots
- [ ] 8.6 Test pin click opens drawer with correct apartment data
- [ ] 8.7 Test tile cache: reload page, tiles load from cache (check Network tab)
- [ ] 8.8 Run Biome lint and Prettier format checks
- [ ] 8.9 Run `tsc --noEmit` for type safety
