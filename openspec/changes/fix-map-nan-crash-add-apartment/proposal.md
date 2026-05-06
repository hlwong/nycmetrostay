## Why

Adding a new apartment via the AddApartmentSheet crashes the entire app with an unhandled ErrorBoundary after save. The root cause is that `ApartmentInput` (used by the sheet's form) lacks `latitude` and `longitude` fields, so optimistic updates create apartments with undefined coordinates. When MapViewport renders pins for these incomplete records, Leaflet computes NaN pixel positions, producing invalid CSS (`calc(NaN% + 0px)`) that crashes the render tree.

## What Changes

- Add a defensive filter in MapViewport to skip rendering map pins for apartments without valid `latitude`/`longitude`.
- Ensure the optimistic update path assigns safe default values (or at minimum, never renders incomplete data on the map).
- Update interaction tests (`App.test.tsx`) to be resilient against transient crashes and validate stable outcomes.

## Capabilities

### New Capabilities
- `map-pin-safety`: Prevents map pin rendering for apartments missing geographic coordinates, avoiding NaN CSS crashes.

### Modified Capabilities
_(none)_

## Impact

- `frontend-v2/src/components/map/MapViewport.tsx` — add coordinate validation filter before pin rendering
- `frontend-v2/src/types/index.ts` — consider adding optional lat/long to ApartmentInput (low priority)
- `frontend-v2/src/App.test.tsx` — ensure interaction tests survive and verify expected outcomes
