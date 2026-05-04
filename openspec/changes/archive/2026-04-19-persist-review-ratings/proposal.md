## Why

Users can rate apartments in the review drawer (Layout/Space, Building/Common Areas, Street/Noise/Feel, Value After Seeing It) and change workflow status, tags, and notes. The preview shows computed scores live. But clicking "Save changes" sends a PATCH to `/api/apartments/{id}` which ignores all rating fields — they are never persisted to the database. The backend already has a dedicated `PATCH /api/apartments/{id}/review` endpoint with the correct request shape, but the frontend-v2 never calls it. Review ratings are effectively ephemeral: lost on every page reload.

## What Changes

- Wire the frontend-v2 drawer's "Save changes" button to call `PATCH /api/apartments/{id}/review` when saving review-related fields (ratings, workflow status, tags, notes).
- Add a `saveReview()` function in the API layer with api/demo fallback behavior consistent with existing patterns.
- Update the backend's review handler to re-apply scoring after review updates (currently it does not — scoring is only applied on apartment create/update and refresh).
- Remove the dead-code route `POST /api/apartments/refresh-batch` (duplicate of line 35's `POST /api/apartments/refresh`).

## Capabilities

### Modified Capabilities
- `apartment-comparison-workbench`: The requirement "The application SHALL support manual apartment review inputs" is currently unmet — ratings are not persisted. This change makes that requirement functional.
- `route-based-location-scoring` (implicit): Removes dead-code route at `/refresh-batch` to clarify the refresh API contract.

## Impact

**Frontend-v2:**
- `api.ts`: Add `saveReview()` function with api/demo fallback pattern.
- `App.tsx`: Update drawer save flow to call review-specific endpoint when ratings/workflow changed; keep existing PATCH for basic info changes.
- `types.ts`: No changes needed (review fields already declared).

**Backend:**
- `server.go`: Add re-scoring step after review update in `handleReviewApartment`. Remove duplicate route at line 39 (`POST /api/apartments/refresh-batch`).
- `scoring.go`: No changes — `Apply()` already reads ratings from the apartment struct.

**Database:**
- No schema changes needed (rating columns already exist).
