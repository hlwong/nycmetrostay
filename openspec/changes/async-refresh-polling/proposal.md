## Why

Apartment refresh (POST /api/apartments/{id}/refresh) currently blocks for up to 47 seconds while calling Overpass, Google Directions, and geocoding APIs synchronously. The frontend waits for the full response before updating the UI, making the app feel broken when external APIs are slow. Background the work and notify the frontend when done.

## What Changes

- **BREAKING**: POST /api/apartments/{id}/refresh returns 202 Accepted immediately instead of 200 with the updated apartment
- POST /api/apartments/refresh (batch) returns 202 Accepted immediately
- Backend processes refresh domains in a background goroutine, writing results to SQLite
- Add `refresh_status` field to apartments: `idle` | `pending` | `completed` | `failed`
- Add lightweight `GET /api/apartments/{id}/status` endpoint returning only `{ id, refresh_status }` for efficient polling
- Frontend fires refresh and polls `GET /api/apartments/{id}/status` every 2s until status is no longer `pending`
- Frontend optimistically updates local state to show "Refreshing…" loading state on the apartment card/row while pending
- Once completed, frontend triggers the existing `workspace.actions.refresh()` to reload apartment list and map data
- Staleness checks unchanged — existing timestamps still drive cache decisions

## Capabilities

### New Capabilities

- `async-apartment-refresh`: Non-blocking apartment refresh with polling-based frontend notification

### Modified Capabilities

- `frontend-api-layer`: refreshApartment() no longer awaits the response body; new `pollForCompletion` helper for completion checks

## Impact

- Backend: server.go (handleRefreshApartment, handleRefreshBatch), providers.go (no changes to domain logic); new route `GET /api/apartments/{id}/status`
- Frontend: api/client.ts (refreshApartment, new pollForCompletion helper), AddApartmentSheet.tsx
- Database: add `refresh_status TEXT NOT NULL DEFAULT 'idle'` column to apartments table (with UPDATE for existing rows)
- Types: add `refresh_status` to Apartment model (frontend + backend)
- No new dependencies required
