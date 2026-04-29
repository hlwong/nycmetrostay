## Context

The backend `Apartment` model already stores `latitude` and `longitude` as `float64`. The API serializes them in JSON. But two problems prevent them reaching the frontend:

1. The frontend `Apartment` interface has no `latitude`/`longitude` fields — they're silently dropped.
2. The backend returns bare arrays `[apt1, apt2]` while the frontend expects `{ data: [apt1, apt2] }`. The mismatch means the API response is never consumed — the app silently falls back to demo data. This has been the case since day one.

## Goals / Non-Goals

**Goals:**
- Frontend `Apartment` type includes `latitude` and `longitude` as nullable numbers
- API response format is fixed so frontend actually consumes backend data
- Demo data includes realistic NYC coordinates

**Non-Goals:**
- No new API endpoints
- No UI rendering of coordinates

## Decisions

**Decision: nullable `number | null`, not `number`**
- Backend uses `0` as sentinel for "not geocoded yet". Frontend treats `0` as `null` for display, so the type allows `null` for clarity.
- Alternatives considered: always `number` (matches backend), `GeoPoint` struct (overkill for two fields).

**Decision: no transformation layer**
- Fields pass through raw from API. No coordinate system conversion, no clustering, no projection. That belongs in the map view (Change C).

## Risks / Trade-offs

- [Risk] Demo data coordinates are approximations, not exact addresses. → Acceptable for visual testing.
- [Risk] Wrapping API responses in `{ data: ... }` affects other callers. → Only the frontend calls these endpoints. The new `GET /api/map-data` (Change B) follows the same envelope pattern.
- [Risk] Other endpoints (`refresh`, `create`, `update`, `review`) may also have format mismatches. → Out of scope for this change. They'll be fixed when their callers break.

## Migration Plan

No migration. Purely additive type fields. Frontend hot reload picks up the change immediately.

## Open Questions

None.
