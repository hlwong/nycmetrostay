## 1. Backend — envelope (already in place)

- [x] 1.1 `jsonResponse()` in `server.go` already wraps all responses in `{ data: ... }` via `models.APIResponse[T]`
- [x] 1.2 Confirmed: `handleListApartments` and `handleGetApartment` both use `jsonResponse()`
- [x] 1.3 Verified by backend test (`server_test.go` parses `{ data: ... }` format)

## 2. Frontend-v2 type

- [x] 2.1 Add `latitude: number | null` and `longitude: number | null` to `Apartment` interface in `types.ts`
- [x] 2.2 Verify no TypeScript compile errors (`tsc --noEmit`)

## 3. Frontend-v2 API parsing

- [x] 3.1 Confirm `loadApartments()` passes through latitude/longitude fields from `{ data: Apartment[] }` envelope (envelope parsing already correct, just need fields to flow)

## 4. Demo data

- [x] 4.1 Add approximate `latitude`/`longitude` values to each entry in `demoApartments` in `data.ts`

## 5. Map infrastructure (prep for Change C)

- [x] 5.1 Lift drawer state to App level — `openDrawer`/`closeDrawer` available to both Board and MapTab
- [x] 5.2 Pass drawer callbacks to Board and MapTab as props
- [x] 5.3 Drawer renders at App level (outside tab content) so it overlays whichever tab is active
- [x] 5.4 Install dependencies: `leaflet`, `idb-keyval`, `@googlemaps/polyline-codec`
- [x] 5.5 Add Leaflet CSS import to `index.html` or `main.tsx`
- [x] 5.6 Add Leaflet map container styles to `index.css` (height, z-index fix for markers)
- [x] 5.7 Add tab bar to App header: [Board] [Map]
- [x] 5.8 Wire tab state to show/hide Board vs Map placeholder (MapTab connected in Change C)
- [x] 5.9 Implement IndexedDB tile cache with Leaflet custom tile layer
- [x] 5.10 Cap cache at 5000 tiles with LRU eviction

## 6. Verify

- [x] 6.1 Start backend in Docker (`docker compose up -d backend`)
- [x] 6.2 Start frontend-v2 in separate terminal (`cd frontend-v2 && npm run dev`) — Vite proxies `/api` to `localhost:8000`
- [x] 6.3 Confirm apartments load from the browser IndexedDB current snapshot on startup, bootstrap from API only on cache miss, and coordinates are present in state
- [x] 6.4 Confirm tab toggle works (Board ↔ empty Map placeholder)
- [x] 6.5 Run Biome lint and Prettier format checks
