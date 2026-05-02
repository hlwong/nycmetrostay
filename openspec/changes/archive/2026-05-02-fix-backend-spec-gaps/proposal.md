# Fix Backend Spec Gaps

## Why

An exhaustive spec-vs-implementation comparison uncovered several gaps
where the backend does not fully match the OpenSpec requirements —
ranging from missing input validation to stale data persistence and
incomplete POI classification. These issues don't break the app but
reduce correctness, reliability, and spec compliance.

## What Changes

- **Validate review rating bounds (1–5)** — `handleReviewApartment`
  silently accepts out-of-range integers and maps them to neutral
  (factor 0). Add server-side validation rejecting values outside 1–5.
- **Recompute scoring on read** — Stored `review_adjustment` /
  `final_decision_score` can diverge from actual ratings because
  `scoring.Apply()` is not called on GET. Recompute derived scores when
  reading apartments to prevent stale data.
- **Classify "park" POI category** — `classifyPOI()` doesn't recognize
  `leisure="park"`, so parks are dropped from the display context. Add
  classification.
- **Default empty domains in batch refresh** — Single-refresh defaults
  empty domains to ALL; batch-refresh treats empty as NO domains. Align
  the behavior.
- **More specific batch refresh error messages** — Replace generic
  "partial: some external lookups failed" with per-domain failure
  detail.
- **Replace deprecated `strings.Title()`** — Use `cases.Title` or
  manual title casing.
- **Document `WithinTenMinSubway` as display-only** — The flag is
  stored but doesn't affect scoring. Add a clarifying comment and
  confirm the spec interpretation.

## Capabilities

### New Capabilities

- `review-input-validation`: Server-side validation of review rating
  inputs (1–5 range), with proper error responses for out-of-bounds
  values.

### Modified Capabilities

- `apartment-search-fit-scoring`: Add requirement that derived scores
  are recomputed on read to prevent stale stored values. Add requirement
  that `WithinTenMinSubway` is a display-only flag.
- `route-based-location-scoring`: Add "park" as a recognized context-
  only POI category. Align batch-refresh empty-domain behavior with
  single-refresh.

## Impact

- `backend/internal/app/server.go` — `handleReviewApartment`
  (validation), `handleListApartments` / `handleGetApartment` (recompute),
  `handleRefreshBatch` (domains default, error detail)
- `backend/internal/integrations/providers.go` — `classifyPOI()` (parks),
  `strings.Title()` replacement
- `backend/internal/scoring/scoring.go` — comment clarifying
  `WithinTenMinSubway`
- `openspec/specs/` — delta spec files for scoring and route-based
  location scoring
