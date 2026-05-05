## Why

The map now opens the shared apartment drawer, but the drawer still does not explicitly explain where its data came from or whether it is showing live backend data, cached browser data, or demo fallback. That makes it harder to trust the drawer state when the map is using cached snapshots and explicit refresh behavior.

## What Changes

- Add explicit source/provenance state to the shared apartment drawer.
- Show whether the drawer content came from live backend data, cached browser snapshot data, or demo fallback.
- Add map-triggered freshness and refresh chrome at the top of the drawer when the drawer is opened from the map.
- Keep the drawer component shared between Board and Map instead of introducing a second drawer.
- Keep the source/provenance display informational only; it does not change apartment data, scoring, or map rendering.

## Non-goals

- No changes to map rendering, pins, routes, POIs, or tile caching.
- No backend schema or API changes.
- No new persistence or cache policy.
- No scoring changes.

## Capabilities

### New Capabilities
- `map-drawer-source-state`: Shared apartment drawer exposes explicit source/provenance state and map-triggered freshness/refresh chrome.

### Modified Capabilities
_(none)_

## Impact

- `frontend-v2/src/components/ApartmentDrawer.tsx` — render source/provenance chrome in the shared drawer
- `frontend-v2/src/App.tsx` — pass drawer context/source state from the shell
- `frontend-v2/src/hooks/useDrawer.ts` — carry map-triggered drawer provenance context if needed
- `frontend-v2/src/api.ts` and `frontend-v2/src/hooks/*` — reuse the existing data-source signals for display state
- `openspec/changes/map-drawer-source-state/*` — add proposal, design, spec, and task artifacts for the new capability
