## Why

Two issues: the MapPopup shows a duplicate score badge (already visible on pin dial + table column), and the `z-10` wrapper around MapContainer conflicts with Leaflet's internal tile pane z-indexing, causing tile rendering gaps when POI markers are visible.

## What Changes

- Remove `<Badge variant="secondary">{apartment.searchFitScore}</Badge>` from MapPopup content
- Lower `z-10` to `z-0` on the MapContainer wrapper div (`absolute inset-0 z-10` → `absolute inset-0 z-0`)

## Capabilities

### Modified Capabilities

- `interactive-map-view`: MapPopup no longer shows redundant score badge. Map tile rendering fixed by resolving z-index conflict with Leaflet panes.

## Impact

- **Frontend file**: `MapViewport.tsx` only
- **No API, backend, or database changes**
