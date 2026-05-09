## Why

`isNarrowLayout` starts as `false`, renders MapViewport in wide layout, then `useEffect` detects narrow width and re-renders with a second MapViewport instance. Leaflet throws "Map container is being reused by another instance" — two instances competing for the same DOM container during the transition.

## What Changes

- Initialize `isNarrowLayout` synchronously via `useState` initializer: `window.innerWidth < 768`

## Capabilities

### Modified Capabilities

- `resizable-panel-responsive`: Layout detection runs synchronously on first render, preventing double MapViewport instantiation.

## Impact

- **Frontend file**: `App.tsx` only
- **Removes**: race condition between initial render and useEffect callback
