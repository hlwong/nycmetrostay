## Why

The frontend-v2 UI uses a legacy mock-only `Apartment` type (`beds`, `baths`, `sqft`, `lat`/`lng`, `address`, `status`, `transit`) that doesn't match the Go backend's actual API shape (`bedrooms`, `bathrooms`, `squareFeet`, `latitude`/`longitude`, `addressInput`, `workflowStatus`, `computed.*`). The typed API client exists but is riddled with bugs (wrong PATCH URL, double-envelope return types, missing review endpoint) and only 2 of its 13 functions are consumed. MSW mock handlers use the old shape, so tests pass against dead shapes but would fail against real API responses. This blocks any actual backend-frontend integration.

## What Changes

- **Fix `api/client.ts` bugs**: correct `saveApartment` PATCH URL to include `/{id}`, strip double-envelope return types from `saveApartment`/`refreshApartment`/`loadScoring`, and add the missing `PATCH /api/apartments/{id}/review` client function
- **Unify types**: merge backend `Apartment` type into `src/types/index.ts`, replace legacy shape. Delete the separate `backend.ts` types file after migration
- **Update all 19 consumer files**: replace legacy field accesses (`beds`, `baths`, `sqft`, `lat`/`lng`, `address`, `status`, `transit`, `amenities`, `score`) with backend field accesses (`bedrooms`, `bathrooms`, `squareFeet`, `latitude`/`longitude`, `addressInput`, `workflowStatus`, `computed.commuteMinutes`, feature flags, `searchFitScore`)
- **Update MSW mock handlers**: replace seed data and response shapes to match Go backend types
- **Wire unused client functions**: connect `fetchMapData` to `MapViewport`, `sendTelemetry` to error boundaries, `loadScoring`/`saveScoring` to a scoring config panel (or stub), `refreshApartment`/`refreshBatch` to refresh UI triggers

## Capabilities

### New Capabilities
- `scoring-config-panel`: UI panel for viewing and editing scoring configuration (wired to `GET/PUT /api/scoring`)
- `api-telemetry-wiring`: Error boundaries and data flows that report telemetry via `POST /api/telemetry`
- `map-api-wiring`: MapViewport consumes `GET /api/map-data` instead of static mock POI data

### Modified Capabilities
- `frontend-api-layer`: endpoint paths and function signatures updated; legacy fallback functions removed; review endpoint added; response envelope handling corrected
- `apartment-comparison-workbench`: all apartment field accesses migrated from legacy names to backend names
- `apartment-data-table`: columns updated to use backend field names; reviewer column dropped
- `apartment-search-preferences`: migrated to `scoring-config-panel` (this capability is superseded)
- `frontend-structure`: type imports consolidated; `types/backend.ts` removed
- `address-first-apartment-intake`: create/update request shapes updated to backend field names
- `map-viewport-interaction`: map component wired to `fetchMapData` API
- `batch-refresh-visible`: refresh UI triggers wired to `refreshApartment`/`refreshBatch`

## Impact

- **Frontend files**: `src/types/index.ts` (rewrite), `src/types/backend.ts` (delete), `src/api/client.ts` (fix bugs, add review, strip double-envelope), `src/mocks/handlers.ts` (rewrite seed data), `src/hooks/useWorkspaceFilters.ts` (field migration), `src/App.tsx` (field migration), `src/components/apartment-data-table.tsx`, `src/components/map/MapViewport.tsx`, `src/components/app-sidebar.tsx`, `src/components/workspace/*.tsx`, `src/components/section-cards.tsx`, `src/utils/google-maps-url.ts`, and all associated test files
- **Backend files**: None — backend is the source of truth, no changes needed
- **Dependencies**: None
- **Breaking**: All existing mock-based tests will need updating; no production API consumers exist yet
