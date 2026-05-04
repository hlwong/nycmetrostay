## Context

New apartments are created through the shared drawer, but the current save flow stops at persistence. Geocode, POI scoring/display, and map visibility are left to manual refresh, which is easy to miss and leaves a newly added row feeling incomplete.

The backend already has refresh domains for `geocode`, `poi`, and `map_data`, and the apartment model already persists the fields and timestamps needed for those refreshes. The frontend-v2 also already owns the save flow, refresh controls, and the IndexedDB-backed map snapshot cache, so this change can be implemented without introducing a new data model or queue system.

## Goals / Non-Goals

**Goals:**

- Automatically geocode newly created apartments.
- Automatically populate POI scoring/display data for newly created apartments after geocode succeeds.
- Keep the create action responsive and preserve the existing manual refresh controls.
- Ensure the map snapshot does not stay stale in browser cache after create-time enrichment.
- Reuse existing apartment fields and timestamps rather than adding a new persistence layer.

**Non-Goals:**

- Automatic geocode or POI refresh for existing apartment edits.
- Vendor, commute, or subway auto-refresh on create.
- New database columns, tables, or job queues.
- Scoring formula changes.
- Changing the shared drawer provenance or map rendering logic.

## Decisions

### 1. Orchestrate auto-enrichment from the frontend-v2 after a successful create

After the create request returns successfully, the frontend-v2 will immediately request the existing refresh domains for the new apartment.

Why:
- Keeps the create handler simple and avoids coupling persistence to external provider latency.
- Preserves current failure semantics: the apartment can be created even if enrichment is partial.
- Reuses the existing refresh API contract and test coverage surface.

Alternatives considered:
- **Do enrichment inside `POST /api/apartments`**: rejected because it would make create slower and harder to reason about when providers fail.
- **Background job/queue**: rejected because it adds operational complexity the project does not currently need.

### 2. Batch geocode and POI refresh for the new apartment

The frontend-v2 will request `geocode` and `poi` together for the newly created apartment rather than splitting them into multiple user-visible steps.

Why:
- The backend refresh pipeline already resolves geocode before POI work in the same request path.
- One post-create refresh sequence is easier to test and less fragile than staging multiple UI flows.
- POI data depends on coordinates, so a single ordered refresh keeps the dependency explicit.

Alternatives considered:
- **Separate geocode and POI refresh requests**: rejected because it adds extra round trips and more partial-failure states.

### 3. Reuse existing persisted fields and timestamps

No new apartment columns are needed. The change will reuse the current fields that already represent these states:
- `Latitude` / `Longitude`
- `GeocodedAt`
- `POIScoringRefreshedAt`
- `POIDisplayRefreshedAt`
- `POIRefreshedAt`
- stored POI points and any map-related cache already present in the frontend-v2

Why:
- The project already models location freshness through timestamps and existing payload fields.
- Adding new flags for auto-enrichment would duplicate state the system already tracks.

Alternatives considered:
- **Add an `autoEnrichedAt` marker**: rejected because it would be redundant and not directly useful for UI behavior.

### 4. Invalidate the cached map snapshot after create-time enrichment

Because the map view prefers the IndexedDB snapshot first, a newly enriched apartment must not leave a stale cache behind. The frontend-v2 will invalidate or refresh the map snapshot after the auto-enrichment completes so the next map open can load fresh data.

Why:
- Without cache invalidation, the browser can keep showing the previous snapshot even though the backend now has updated coordinates and POI data.
- This keeps the board and map consistent without forcing a live re-render of an already-open map tab.

Alternatives considered:
- **Force the active map tab to live-refresh immediately**: rejected for this change because it crosses the create flow and the map view more tightly than necessary.

### 5. Surface failures as non-blocking create-time enrichment issues

If geocode or POI refresh fails, the apartment should still exist and remain manually refreshable.

Why:
- External provider failures should not block the user from saving the listing.
- The current manual refresh controls already provide a retry path.

Alternatives considered:
- **Fail the create when enrichment fails**: rejected because it makes the add flow brittle and punishes users for provider outages.

## Risks / Trade-offs

- [Risk] Extra latency after create if enrichment is done synchronously in the UI flow → [Mitigation] Run enrichment after the create response succeeds and keep the visible save action responsive.
- [Risk] Partial enrichment may leave an apartment geocoded but missing POI data → [Mitigation] Keep the apartment saved, invalidate the map cache, and leave manual refresh available.
- [Risk] Map cache remains stale if invalidation is missed → [Mitigation] Make cache invalidation part of the post-create enrichment path and cover it in tests.
- [Risk] Automatic refresh could be confused with manual refresh behavior → [Mitigation] Restrict the new automation to newly created apartments only and keep existing refresh controls unchanged.

## Migration Plan

1. Ship the frontend-v2 post-create enrichment flow and the backend refresh sequencing together.
2. Verify that a newly created apartment receives geocode and POI data without user intervention.
3. Verify that the map cache is invalidated or refreshed so the next map open reflects the new apartment.
4. Roll back by removing the post-create enrichment hook if needed; the existing manual refresh controls continue to work.

## Open Questions

- None. This change is intentionally create-only and uses the existing refresh/cache model instead of introducing a new background system.
