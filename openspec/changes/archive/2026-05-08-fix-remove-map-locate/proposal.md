## Why

The MapLocateControl (GPS-based locate button) added in `fix-map-footer-cleanup` is not useful for an apartment search workflow. The user's physical location is irrelevant — the map should center on selected apartments, not the user's GPS position.

## What Changes

- Remove `MapLocateControl` import and component from `MapViewport.tsx`
- Final map control layout: Zoom ± (top-left), Fullscreen (top-right), Recenter (bottom-left)

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `interactive-map-view`: MapLocateControl removed — GPS-based locate is not relevant to apartment search workflow.

## Impact

- **Frontend file**: `MapViewport.tsx` only
- **No API, backend, or database changes**
- **Removes**: `MapLocateControl` import + JSX element
