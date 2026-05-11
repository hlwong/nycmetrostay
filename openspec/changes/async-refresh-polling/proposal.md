## Why

Apartment refresh (POST /api/apartments/{id}/refresh) currently blocks for up to 47 seconds while calling Overpass, Google Directions, and geocoding APIs synchronously. The frontend waits for the full response before updating the UI, making the app feel broken when external APIs are slow. Background the work and notify the frontend when done.

## What Changes

- **BREAKING**: POST /api/apartments/{id}/refresh returns 202 Accepted immediately instead of 200 with the updated apartment
- POST /api/apartments/refresh (batch) returns 202 Accepted immediately
- Backend processes refresh domains in a background goroutine, writing results to SQLite
- Add `refresh_status` field to apartments: `idle` | `pending` | `completed` | `failed`
- Frontend fires refresh and polls GET /api/apartments/{id} every 2s until status is no longer `pending`
- Frontend shows "Refreshing…" loading state on the apartment card/row while pending
- Once completed, frontend triggers the existing `workspace.actions.refresh()` to reload apartment list and map data
- Staleness checks unchanged — existing timestamps still drive cache decisions

## Capabilities

### New Capabilities

- `async-apartment-refresh`: Non-blocking apartment refresh with polling-based frontend notification

### Modified Capabilities

- `location-refresh-invalidation`: Refresh endpoint changes from synchronous 200 to async 202; polling replaces blocking wait
- `frontend-api-layer`: refreshApartment() no longer awaits the response body; new polling helper for completion checks

## Impact

- Backend: server.go (handleRefreshApartment, handleRefreshBatch), providers.go (no changes to domain logic)
- Frontend: api/client.ts (refreshApartment, new pollForCompletion helper), AddApartmentSheet.tsx, ApartmentDetailsDialog.tsx
- Database: add `refresh_status TEXT NOT NULL DEFAULT 'idle'` column to apartments table
- Types: add `refresh_status` to Apartment model (frontend + backend)
- No new dependencies required
