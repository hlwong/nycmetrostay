## Why

The frontend currently runs entirely on mock data (`src/data/mock-apartments.ts`) with localStorage-only filter persistence. To deliver a production-ready apartment search tool, the UI must connect to the Go backend's REST API (`/api/apartments`, `/api/preferences`, etc.) while gracefully handling loading states, network failures, and caching between requests.

## What Changes

- **Create `src/api/client.ts`** — typed fetch wrappers for all backend endpoints with `{ "data": ... }` envelope unwrapping
- **Define TypeScript types in `src/types/backend.ts`** mirroring Go models (`Apartment`, `Preferences`, etc.) to replace simplified mock-only types
- **Evolve `useWorkspaceFilters` hook** — add loading/error states, accept async data source instead of synchronous array input, extract mutation functions from App.tsx into hook's actions
- **Replace mock data import** in App.tsx with async `loadApartments()` call at startup
- **Wire preferences sync** — fetch `/api/preferences` on load, persist changes via `PUT /api/preferences` (replacing localStorage filter persistence)
- **Add loading states** to SectionCards and ApartmentDataTable for the "fetching" period

## Capabilities

### New Capabilities
- `frontend-api-client`: API client module wrapping all backend endpoints with error handling and response unwrapping

### Modified Capabilities
- `frontend-api-layer`: Existing spec already defines requirements (API fetch with fallback, save apartment with error handling, preferences sync, refresh behavior). This change implements those requirements.
- `apartment-search-preferences`: Filter persistence moves from localStorage-only to server-synced preferences API

## Impact

- **Frontend files**: `src/api/client.ts` (new), `src/types/backend.ts` (new), `src/hooks/useWorkspaceFilters.ts` (evolve), `src/App.tsx` (update data source), `src/components/apartment-data-table.tsx` (loading state prop), `src/components/section-cards.tsx` (loading state display)
- **Backend**: No changes required — all endpoints already exist and are stable
- **Dependencies**: None added — uses native `fetch()`, no external libraries
