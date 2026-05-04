## Context

The frontend-v2 drawer has three modes: `'add'`, `'edit'`, and `'review'`. All three share the same `ApartmentDrawer` component. The "Save changes" button calls `onSave(draft, isNew)`, which triggers `handleSaveApartment()` — a PATCH to `/api/apartments/{id}`.

The backend's `handleUpdateApartment()` handler reads from `ApartmentUpdateRequest`, which only includes pointer-typed fields (`*float64`, `*FeatureValue`, etc.). Rating fields (`layoutSpaceRating`, etc.) and workflow status are NOT part of this struct, so they are silently ignored by the update handler.

The backend has a separate endpoint: `PATCH /api/apartments/{id}/review` → `handleReviewApartment()`. This handler reads from `ReviewUpdateRequest` which includes ratings, workflow status, tags, and notes. However, it does NOT call `scoring.Apply()` after updating — so review adjustments are never computed server-side.

Currently the frontend-v2 computes `reviewAdjustment` and `finalDecisionScore` locally in `workbench.ts`. This works for display but means scores diverge from what's stored in the database. On reload, the backend returns stale/zero values.

## Goals / Non-Goals

**Goals:**
- Persist review ratings, workflow status, tags, and notes to the backend database via the existing `PATCH /api/apartments/{id}/review` endpoint.
- Trigger server-side re-scoring after review updates so `reviewAdjustment` and `finalDecisionScore` are consistent between backend and frontend-v2.
- Add api/demo fallback pattern for review saves (consistent with apartment save patterns).

**Non-Goals:**
- Change the backend database schema (rating columns already exist).
- Refactor the drawer component or split it into separate components.
- Add new review categories beyond the existing four.
- Handle basic info changes through the review endpoint (those stay on PATCH `/api/apartments/{id}`).

## Decisions

### Decision 1: Use the existing review endpoint, do not create a new one
The backend already has `PATCH /api/apartments/{id}/review` with `ReviewUpdateRequest`. No need to design a new API contract. The frontend-v2 just needs to call it.

**Rationale:** Minimizes surface area. Avoids duplicating request/response types. The endpoint exists and is tested (implicitly via server tests).

### Decision 2: Split drawer save into two flows
When the user clicks "Save changes" in review/ edit mode, determine which fields changed:
- If ratings/workflow/tags/notes changed → call `PATCH /api/apartments/{id}/review`
- If basic info (rent, bedrooms, bathrooms, sqft, features) or address changed → call `PATCH /api/apartments/{id}`

**Rationale:** Keeps the review endpoint focused. Prevents accidentally sending unnecessary fields to one endpoint vs the other. Maintains backward compatibility with existing save flow for edit mode.

### Decision 3: Backend re-scores after review update
Add `scoring.Apply(apartment, prefs)` call at the end of `handleReviewApartment()`, before saving back to the database.

**Rationale:** Ensures server-side scores match frontend-v2 display. Without this, `reviewAdjustment` and `finalDecisionScore` are only computed client-side and diverge from DB state on reload. The scoring algorithm already reads ratings from the apartment struct — no changes needed there.

### Decision 4: Keep frontend-v2 local preview as-is
The drawer's live preview (`computeReviewAdjustment`, `computeFinalDecisionScore`) stays for instant feedback before save. After a successful API response, replace local values with backend-returned values.

**Rationale:** Better UX — immediate visual feedback. Backend values take precedence after save (source of truth).

## Risks / Trade-offs

[Risk] The review endpoint currently has no explicit tests verifying re-scoring behavior.
→ [Mitigation] Add a server test confirming that `handleReviewApartment` produces non-zero `reviewAdjustment` when ratings are set.

[Risk] Splitting the save flow could create confusion about which fields go where if both sets change simultaneously.
→ [Mitigation]: If both review and basic info changed, call BOTH endpoints sequentially (review first, then update). Or accept that they stay separate — users typically edit one or the other, not both at once.

[Risk] Removing the duplicate `/refresh-batch` route could break something if external consumers rely on it.
→ [Mitigation]: This is an internal-only API. No external consumers documented. Safe to remove.
