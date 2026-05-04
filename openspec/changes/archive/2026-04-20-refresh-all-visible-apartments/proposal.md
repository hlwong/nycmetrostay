## Why

Users currently must manually select all visible apartments before clicking "Refresh selected" to refresh them in bulk. This is cumbersome when users want to re-enrich an entire board (e.g., after changing preferences or when initial enrichment failed). The spec says "refreshes the external data for only that selected set of apartments," but doesn't explicitly require manual selection — it could be interpreted as supporting a "select all visible" shortcut.

## What Changes

- Add a "Refresh all visible" button in the controls panel alongside existing refresh controls
- This button triggers batch refresh on `sortedAndFilteredApartments` (the currently filtered/sorted list) without requiring explicit checkbox selection
- Keep existing "Refresh selected ({count})" behavior unchanged — it still works on explicitly selected IDs

## Capabilities

### New Capabilities
- `batch-refresh-visible`: Add a new refresh mode that operates on all visible (filtered) apartments rather than requiring manual selection. Each apartment is refreshed with the same domain selections as the user has configured.

## Impact

- `frontend-v2/src/App.tsx`: Add "Refresh all visible" button and handler function
- No backend changes — uses existing `/api/apartments/refresh` batch endpoint (which already handles arbitrary ID lists)
- No API contract changes
- UX improvement only — no behavioral or scoring changes
