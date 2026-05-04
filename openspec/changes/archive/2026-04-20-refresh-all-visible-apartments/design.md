## Context

The comparison workbench has two refresh mechanisms:
1. **"Refresh selected ({count})"** in the header — refreshes explicitly checkbox-selected apartments using configured domains
2. **Individual "Refresh" button** per apartment column — refreshes a single apartment

There is no way to refresh all visible (filtered) apartments in one click. Users must either:
- Manually check each apartment's select box, then use "Refresh selected"
- Click individual Refresh buttons for each apartment

This is cumbersome when users want to re-enrich an entire board after changing preferences or when initial enrichment failed.

## Goals / Non-Goals

**Goals:**
- Add a "Refresh all visible" button that refreshes all apartments in `sortedAndFilteredApartments` using the currently configured domains
- Keep existing "Refresh selected ({count})" and individual "Refresh" buttons unchanged
- No confirmation dialog needed — this is a non-destructive data fetch operation

**Non-Goals:**
- Adding domain-specific visible-only refresh (e.g., "refresh commute for all")
- Background/auto-refresh — spec explicitly says no background auto-refresh required
- Progress tracking or batch size limits — uses existing backend batch endpoint as-is

## Decisions

1. **Button placement: Controls panel, below "Select visible" button**
   - Decision: Add the new button in the controls panel's "Selection" group, directly above "Refresh selected" in the header
   - Rationale: Groups refresh actions together; "Select visible" and "Refresh all visible" are complementary actions
   - Alternative considered: Adding it to the header next to "Refresh selected". Rejected — would duplicate functionality since both buttons would appear in the same area

2. **Uses configured domains (same as existing refresh)**
   - Decision: The new button uses `refreshDomains` state, identical to how "Refresh selected" works
   - Rationale: Consistent UX — users configure which domains to refresh once, and all refresh actions use those settings
   - Alternative considered: Allowing per-button domain selection. Rejected — too complex for marginal benefit

3. **No confirmation dialog**
   - Decision: Click triggers immediate batch refresh without confirmation
   - Rationale: Non-destructive operation (only fetches data, doesn't modify or delete anything); users expect quick action from a prominent button
   - Alternative considered: Showing a spinner/confirmation toast. Rejected — existing "Refresh selected" has no confirmation either

## Risks / Trade-offs

- **[Risk]** Large boards (50+ apartments) could trigger many API requests in rapid succession
  **Mitigation**: Backend `handleRefreshBatch` already handles arbitrary ID lists; each apartment is processed sequentially within the batch. Rate limiting is handled by the backend's existing retry logic and connection pooling. If needed, a future change could add concurrency limits or progress indicators.

- **[Risk]** Users might accidentally trigger "Refresh all visible" when they only wanted to refresh selected apartments
  **Mitigation**: The buttons are visually distinct — "Select visible" is in the controls panel (less prominent), while "Refresh selected ({count})" is in the header with a count badge that makes its scope clear.

- **[Risk]** Filters affect which apartments get refreshed, potentially confusing users who expect "all" to mean all loaded apartments
  **Mitigation**: Button label says "visible" not "all". Users understand this refers to the filtered/sorted view they're currently seeing.

## Migration Plan

1. Add `handleRefreshVisible()` function in App.tsx that calls handleRefresh with sortedAndFilteredApartments IDs
2. Add button in controls panel below "Select visible" button
3. No backend changes required — uses existing batch refresh endpoint
4. Verify frontend-v2 tests still pass after adding new handler/button

## Open Questions

- Should the button be disabled when there are no visible apartments? (Currently it would trigger an empty refresh which is a no-op)
- Should "Refresh all visible" update the flash message differently from "Refresh selected"? Currently both show similar messages.
- Does this change conflict with any spec requirement about "selected set" interpretation? The spec says refreshes "that selected set of apartments" — but "visible" could be considered an implicit selection (all items in the current filtered view are implicitly selected for batch operations).
