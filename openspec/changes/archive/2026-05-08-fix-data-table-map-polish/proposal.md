## Why

Post-polish QA found 5 issues in the DataTable toolbar and MapViewport: the Compare button is missing (can add apartments to comparison but can't view the comparison), the score badge overlaps zoom controls at top-left, the map doesn't auto-zoom to POI-visible levels on apartment select, the selected address appears redundantly in both the map popup and toolbar, and the "Actions" column appears in the Columns dropdown confusing users.

## What Changes

- Restore Compare button in DataTable toolbar (next to compare badge)
- Move score badge from `top-3 left-3` to `top-3 right-3` (zoom controls are at top-left)
- Auto-zoom map to at least zoom level 13 when selecting an apartment (triggers POI legend)
- Remove duplicate `selectedAddress` text from toolbar badges
- Hide "Actions" (refresh) column from Columns visibility dropdown

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `interactive-map-view`: Score badge repositioned to avoid zoom control overlap. Map auto-zooms to ≥13 on apartment selection for POI visibility.
- `data-table-action-bar`: Compare button restored in toolbar. "Actions" column hidden from Columns dropdown. Duplicate selected address text removed from toolbar badges.

## Impact

- **Frontend files**: `apartment-data-table.tsx`, `MapViewport.tsx`
- **No API, backend, or database changes**
