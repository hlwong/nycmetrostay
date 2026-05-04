## 1. Create-time enrichment flow

- [x] 1.1 Update `frontend-v2/src/hooks/useApartments.ts` so a successful create automatically requests `geocode` and `poi` refresh for the new apartment.
- [x] 1.2 Keep the create flow non-blocking in `frontend-v2/src/hooks/useApartments.ts` so the apartment still saves even if auto-enrichment fails.
- [x] 1.3 Preserve the existing manual refresh controls and retry behavior in `frontend-v2/src/App.tsx` and `frontend-v2/src/hooks/useApartments.ts`.

## 2. Map cache invalidation

- [x] 2.1 Add a cache invalidation helper in `frontend-v2/src/map/map-data-cache.ts` so create-time enrichment can clear or refresh the cached map snapshot.
- [x] 2.2 Invoke the map snapshot invalidation helper from the post-create enrichment path in `frontend-v2/src/hooks/useApartments.ts`.
- [x] 2.3 Keep `frontend-v2/src/components/MapTab.tsx` loading behavior compatible with the invalidated snapshot so the next map open can rehydrate fresh data.

## 3. Tests

- [x] 3.1 Extend `frontend-v2/src/App.test.tsx` to cover automatic geocode and POI enrichment after a new apartment is created.
- [x] 3.2 Add coverage in `frontend-v2/src/map/map-data-cache.test.ts` for cache invalidation or snapshot clearing.
- [x] 3.3 Update `frontend-v2/src/components/MapTab.test.tsx` to verify the next map load reflects the newly enriched apartment after cache invalidation.

## 4. Verify

- [x] 4.1 Run the frontend-v2 with hot reload only: `cd frontend-v2 && npm run dev -- --host 127.0.0.1`.
- [x] 4.2 No Docker rebuild is required for the planned frontend-v2-only implementation; only rebuild backend if the API contract changes unexpectedly.
- [x] 4.3 Run `cd frontend-v2 && npx tsc --noEmit` and `cd frontend-v2 && npm test -- --run src/App.test.tsx src/components/MapTab.test.tsx src/api.test.ts src/map/map-data-cache.test.ts`.
- [x] 4.4 Smoke-test in the browser that a new apartment gets geocoded, POI-enriched, and shows up on the next map open without manual map refresh.
