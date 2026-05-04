## 1. Backend: Add re-scoring to review handler

- [x] 1.1 Add `scoring.Apply(apartment, prefs)` call in `handleReviewApartment()` after updating ratings and before saving to DB (already present at line 246)
- [x] 1.2 Verify the handler returns updated apartment with computed `reviewAdjustment` and `finalDecisionScore` (handler returns full apartment JSON on success)
- [x] 1.3 Add server test: review update triggers re-scoring and produces non-zero adjustment (2 new tests added, all 5 tests pass)

## 2. Backend: Remove dead-code route

- [x] 2.1 Remove duplicate route `POST /api/apartments/refresh-batch` (line 39 of server.go)
- [x] 2.2 Verify all refresh routes still work after removal (78 tests pass, build succeeds)

## 3. Frontend-v2: Add saveReview API function

- [x] 3.1 Create `saveReview()` function in `api.ts` with api/demo fallback pattern
- [x] 3.2 Function takes apartmentId, ratings, workflowStatus, tags, notes → POST to `/api/apartments/{id}/review`
- [x] 3.3 On API success: return `{ source: 'api' }` and persist review fields to localStorage fallback (updates full apartment in localStorage)
- [x] 3.4 On API failure: return `{ source: 'demo' }` and save review state to localStorage fallback (merges into existing fallback apartment data)

## 4. Frontend-v2: Wire drawer save flow to review endpoint

- [x] 4.1 In `handleSaveApartment()` / drawer `onSave`, detect which fields changed (ratings/workflow vs basic info) via `initialValues` state comparison
- [x] 4.2 If ratings/workflow/tags/notes changed → call new `saveReview()` for the review endpoint
- [x] 4.3 If basic info changed → keep existing PATCH `/api/apartments/{id}` flow (normalizeApartment + saveApartment)
- [x] 4.4 On successful review save: update local state with backend-returned scores (`reviewAdjustment`, `finalDecisionScore`) — normalized apartment from saveReview includes these computed fields

## 5. Frontend-v2: Update types and verify data flow

- [x] 5.1 Verify frontend-v2 `Apartment` type includes all rating fields (already present in types.ts)
- [x] 5.2 Ensure localStorage fallback for review state uses the same keys as apartment persistence (`nycmetrostay.frontend-v2.apartments`)
- [x] 5.3 Verify that after a page reload, saved review ratings are restored from backend or localStorage (API-sourced apartments have persisted fields; localStorage fallback has merged review data)
