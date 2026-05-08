## Why

Two bugs prevent POI markers from rendering:

1. `fetchMapData()` returns `{ data: [...], requestedApartmentIds: [], missingApartmentIds: [] }` but the `.then()` handler treats the response as a raw array. `Array.isArray(items)` fails on the object wrapper.
2. `MapLayers` component initializes `activeLayerGroups` state from `defaultLayerGroups` on first render but never syncs it when the prop changes. When the user selects an apartment and `activeLayerGroupNames` recomputes, MapLayers' internal state stays stale.

## What Changes

- Destructure `{ data }` from `fetchMapData()` response in MapViewport.tsx (both call sites)
- Add `useEffect` in `MapLayers` (map.tsx) to sync `activeLayerGroups` with `defaultLayerGroups` prop

## Capabilities

### Modified Capabilities

- `interactive-map-view`: POI markers now render correctly by properly unwrapping the API response envelope.

## Impact

- **Frontend files**: `MapViewport.tsx`, `ui/map.tsx`
- **No API, backend, or database changes**
