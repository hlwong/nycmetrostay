## Pressure-test baseline (current frontend-v2)

- `Cache-first` / `Active` labels are present in the current shell, but the `Local preview` / `No backend snapshot` lattice is not exposed yet.
- compare and edit still open as separate dialogs instead of a shell-scoped docked sheet.
- map data is still treated as cache-first UI state rather than shell-scoped reconciliation state.

## 0. Delivery gates

- [ ] 0.1 Land the shell-scoped map-data contract and runtime validation before any compare or POI polish depends on it.
- [ ] 0.2 Keep the user-facing map labels aligned with the browse/detail slide-over state lattice (`Active`, `Filtered view`, `Local preview`, `No backend snapshot`).

## 1. Map data contract

- [ ] 1.1 Update `backend/internal/models/models.go`, `backend/internal/data/store.go`, and `backend/internal/app/server.go` so `GET /api/map-data` accepts the current shell apartment IDs, returns only requested apartments, and reports reconciliation metadata such as `requestedApartmentIds` and `missingApartmentIds`.
- [ ] 1.2 Update `frontend-v2/src/api.ts`, `frontend-v2/src/hooks/useMapData.ts`, and `frontend-v2/src/map/map-data-cache.ts` so map-data payloads are runtime-validated, cached snapshots store their shell apartment identity set, and the map follows the three-state policy: local shell preview, explicit empty backend map state, or invalidated divergent cache.
- [ ] 1.3 Update `frontend-v2/src/hooks/useApartments.ts`, `frontend-v2/src/App.tsx`, and `frontend-v2/src/components/ApartmentDrawer.tsx` so map-origin refresh actions target only canonical shell apartment IDs with the `map_data` domain, are disabled or relabeled in local-only shell mode, and surface reconciliation failures or `not found` responses explicitly.
- [ ] 1.4 Update the map viewport label component so it reflects filter/sort state: "Active" when no filters, "Filtered view" when any filter/search is applied, and "Local preview" or "No backend snapshot" per the three-state policy.

## 2. Leaflet-owned rendering

- [ ] 2.1 Refactor `frontend-v2/src/components/MapTab.tsx` to replace the custom portal overlay with Leaflet-managed markers, circles, polylines, and popup interactions.
- [ ] 2.2 Update `frontend-v2/src/index.css` and shared drawer wiring in `frontend-v2/src/App.tsx` so map interactions preserve drag behavior, pin hit targets, and drawer opens for current shell apartments only.
- [ ] 2.3 Update user-facing copy in `frontend-v2/src/App.tsx` and any touched docs so provider keys are described by domain ownership: Leaflet/OSM for frontend-v2 rendering, Google Directions only for backend commute enrichment, and no implicit RentCast dependency for map flows.

## 3. Regression coverage

- [ ] 3.1 Add backend tests for scoped `GET /api/map-data`, reconciliation metadata, and missing-ID reporting.
- [ ] 3.2 Extend `frontend-v2/src/api.test.ts` and `frontend-v2/src/App.map.integration.test.tsx` with divergent cache-ID, scoped map-data response, runtime-validation, and map-to-drawer regression cases.
- [ ] 3.3 Extend `frontend-v2/src/components/MapTab.test.tsx` to cover Leaflet-owned layer rendering, POI interaction, and cache invalidation behavior without relying on the current custom overlay assumptions.

## 4. Verify

- [ ] 4.1 Run the frontend-v2 locally with `cd frontend-v2 && npm run dev` and verify the map against the local app state; rebuild the backend with `docker compose up -d backend` only if backend handlers or tests change.
- [ ] 4.2 Run `go test ./...`, `cd frontend-v2 && npm test -- --run src/App.map.integration.test.tsx src/components/MapTab.test.tsx src/api.test.ts`, `cd frontend-v2 && npm run build`, and `rtk openspec validate --all`.
