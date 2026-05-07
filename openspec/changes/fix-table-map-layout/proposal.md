## Why

The DataTable currently renders as an absolutely-positioned overlay on top of the map viewport, blocking ~40% of the map surface. Users cannot see table data and map pins simultaneously. The "Collapse" button hides the table entirely — trading one visibility problem for another. The apartment comparison workbench is a desktop-first application where side-by-side viewing of data and spatial context is fundamental to the comparison workflow.

## What Changes

- Replace the DataTable overlay with a split view: the table occupies a resizable left panel (default ~35% width), the map occupies the remainder.
- The DataTable expands vertically to fill the panel (no more fixed-height scroll).
- The collapse/expand toggle becomes a panel width toggle: collapsed → table hides to sidebar-width summary; expanded → full-width split.
- Remove the absolutely-positioned overlay CSS from the table container.
- The map auto-resizes to fill available space when the table panel width changes.
- Constrain sidebar container width (currently 1425px — far wider than expected ~280-320px) with `max-w-80` or equivalent CSS constraint.

## Capabilities

### New Capabilities

- `table-map-split-layout`: DataTable and map SHALL render side-by-side in a split view layout. The table SHALL occupy a resizable panel that does not overlay the map. Both surfaces SHALL be simultaneously visible in the default state.

### Modified Capabilities

- `apartment-data-table`: The collapsed/expanded toggle SHALL control panel width rather than overlay visibility. The collapsed state SHALL show a compact summary (compare count, result count) rather than hiding the table entirely.

## Impact

- `frontend-v2/src/App.tsx` — restructure map + table layout from overlay to split view.
- `frontend-v2/src/components/apartment-data-table.tsx` — remove overlay CSS, adapt to panel-container layout, update collapsed state content.
- `frontend-v2/src/components/map/MapViewport.tsx` — remove fixed dimensions, fill available space.
- CSS/layout changes in the workspace container.
