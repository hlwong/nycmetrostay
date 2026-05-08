## Why

Two MapViewport issues: the Recenter button uses `variant="outline"` which renders transparent in dark theme (unreadable), and the POI Legend is conditionally hidden when no apartment is selected or zoomed out — user wants it always visible.

## What Changes

- Recenter button: `variant="outline"` → `variant="secondary"` for solid dark background
- POI Legend: remove `showLegend` state, `shouldShowLegend` computation, and fade-out `useEffect` timer — render unconditionally

## Capabilities

### Modified Capabilities

- `interactive-map-view`: Recenter button uses filled variant for dark theme contrast. POI Legend renders unconditionally.

## Impact

- **Frontend file**: `MapViewport.tsx` only
- **Removes**: `showLegend` state, `shouldShowLegend` logic, fade-out timer
