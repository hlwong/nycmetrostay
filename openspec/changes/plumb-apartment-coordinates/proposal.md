## Why

The backend already computes and stores `latitude`/`longitude` for each apartment, but the frontend `Apartment` type doesn't capture them. Additionally, the backend API returns bare arrays while the frontend expects `{ data: ... }` envelopes — the API has never actually loaded into the app (it falls back to demo data silently). This change plugs the coordinate gap and fixes the response format mismatch.

## What Changes

- Add `latitude: number | null` and `longitude: number | null` to the frontend `Apartment` interface
- Fix API response format: wrap backend `GET /api/apartments` and `GET /api/apartments/{id}` in `{ data: ... }` envelope to match frontend expectations
- Update `loadApartments()` to correctly parse the envelope response
- Update demo apartment data to include realistic NYC coordinates

## Capabilities

### New Capabilities

- `apartment-coordinates`: Frontend Apartment type includes latitude/longitude fields, populated from backend API response and demo data.

### Modified Capabilities

_(none)_

## Impact

- `frontend/src/types.ts` — Apartment interface
- `frontend/src/data.ts` — demoApartments data
- `frontend/src/api.ts` — fix response envelope parsing
- `backend/internal/app/server.go` — wrap `handleListApartments` and `handleGetApartment` in `{ data: ... }`
- Zero UI changes

**Local dev:** Frontend runs in a separate terminal with `npm run dev` (Vite on `localhost:5173`, proxies `/api` → `localhost:8000`). Backend runs in Docker (`docker compose up -d backend`). Hot reload works without rebuilding containers.
