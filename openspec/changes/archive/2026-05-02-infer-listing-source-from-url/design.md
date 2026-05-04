## Context

The app already stores a raw `listingUrl` plus `sourceName` and `sourceListingId` on each apartment. Today those source fields are usually filled by vendor refresh or manual entry, so a newly added apartment can have a useful external link but still look anonymous in the board and drawer until enrichment runs.

This change sits at the boundary between the apartment save flow and the existing source display UI. The current backend already accepts source metadata in create/update requests, so the main question is where inference should live and how much of the URL should be interpreted.

## Goals / Non-Goals

**Goals:**
- Infer provider identity from recognized listing URLs without requiring a separate enrichment refresh.
- Persist provider identity into the existing `sourceName` and `sourceListingId` fields.
- Preserve the raw `listingUrl` as the user-entered external reference.
- Keep the board and drawer source displays truthful when a recognized provider URL is present.

**Non-Goals:**
- No geocoding changes.
- No map rendering changes.
- No provider scraping or network fetches against listing sites.
- No new database columns or timestamps.
- No changes to confidence scoring rules.

## Decisions

1. **Canonicalize source inference on the save path**
   - The backend should derive source metadata when apartments are created or updated with a recognized `listingUrl`.
   - Rationale: the backend is the single persistence boundary, so source identity stays consistent even if a future client bypasses the React app.
   - Alternative considered: infer only in the frontend-v2. Rejected because it duplicates logic and makes persisted source fields dependent on one UI.

2. **Treat the raw listing URL as authoritative**
   - The system should keep `listingUrl` unchanged and derive `sourceName` / `sourceListingId` as secondary metadata.
   - Rationale: the URL is the user-provided reference back to the external listing and should not be rewritten or normalized away.
   - Alternative considered: store only a canonical provider ID and reconstruct URLs later. Rejected because the app already expects a raw listing link for user review and navigation.

3. **Use deterministic pattern matching, not page scraping**
   - The inference should be based on recognized URL patterns for providers the app already uses, starting with StreetEasy, Zillow, and RentHop.
   - Rationale: pattern matching is fast, offline, and deterministic.
   - Alternative considered: fetch and parse the listing page. Rejected because it adds network fragility, can be rate-limited, and would complicate local development.

4. **Only fill source fields when the URL matches a known provider**
   - If the URL cannot be recognized, the save path should leave provider metadata blank rather than guessing.
   - Rationale: false provider identity is worse than no identity.
   - Alternative considered: infer a generic `External` provider label. Rejected because it hides the fact that the app does not know the source.

5. **Do not introduce new map or refresh behavior**
   - This feature should not auto-geocode, refresh map data, or alter cache policy.
   - Rationale: the map stack already has its own explicit refresh path, and the provider-linking change should not broaden scope.

## Risks / Trade-offs

- [Pattern drift] Listing sites can change URL shapes over time. → Keep the matcher small and well-tested, and allow easy extension when new patterns appear.
- [Partial inference] Some URLs may identify the provider but not a stable per-listing token. → Prefer a best-effort `sourceName` and only set `sourceListingId` when a stable token can be derived.
- [Stale source fields] An edited URL could leave old source metadata behind if it is not recalculated. → Recompute source metadata whenever `listingUrl` changes and clear it when the new URL is unrecognized.
- [Frontend-v2/backend divergence] If inference logic is duplicated in both places, the rules can drift. → Centralize the canonical behavior on the backend and let the frontend-v2 consume the saved response.

## Migration Plan

- No database migration is required because the model already has `listingUrl`, `sourceName`, and `sourceListingId`.
- Existing apartments remain unchanged until they are edited or saved again with a recognizable URL.
- Rollout can be incremental: implement the backend canonicalization first, then update any UI copy/tests that depend on the new source identity appearing immediately.
- Rollback is straightforward: remove the inference step and the app falls back to manual/vendor-populated source metadata without data loss.

## Open Questions

- Should the inferred `sourceListingId` be a provider-specific slug, a normalized URL token, or both?
- Should the UI expose the inferred source identity in the drawer header, the board cell, or both?
- Do we want to backfill existing rows whose URLs are already recognizable, or only infer on future edits?

