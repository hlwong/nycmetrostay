## Context

The shared apartment drawer is already lifted to `App` so either the Board or Map tab can open it. The map work introduced cache-first map loading and explicit refresh behavior, but the drawer itself still does not surface where the current data came from.

The existing frontend-v2 already has a lightweight `DataSource` concept (`api` vs `demo`) for the overall apartment dataset. That is not enough on its own to explain map-originated drawer state, because the drawer also needs to know whether it was opened from the map and whether the current data is being shown from a cached browser snapshot or from a fresh backend response.

This change stays in the frontend-v2 shell and drawer layer. It should not touch backend storage, map rendering, or the map tile cache.

## Goals / Non-Goals

**Goals:**
- Make the shared apartment drawer show explicit source/provenance state.
- Add map-specific freshness and refresh chrome when the drawer is opened from the Map tab.
- Reuse existing frontend-v2 data-source signals instead of introducing a backend contract.
- Keep the Board and Map using one drawer component.

**Non-Goals:**
- No changes to map markers, routes, POIs, or tile caching.
- No changes to backend schemas or API payloads.
- No changes to apartment scoring or refresh invalidation rules.
- No second drawer implementation for Map.

## Decisions

### 1. Keep provenance state in the frontend-v2 shell
The drawer should receive a small provenance descriptor from `App` rather than asking the backend to label itself.

Rationale:
- The provenance question is UI-facing and depends on where the drawer was opened from.
- The browser already knows whether the current data came from the API, cached snapshot, or demo fallback.
- This avoids a backend API change for a presentation concern.

Alternatives considered:
- **Backend-provided provenance metadata**: rejected because it would expand the API solely for UI chrome.
- **Infer everything in the drawer**: rejected because the drawer would then need to know too much about loading state and open origin.

### 2. Separate drawer origin from data source
Use one signal for the drawer open origin (`board` vs `map`) and one signal for the data source state (`live backend`, `cached snapshot`, `demo fallback`).

Rationale:
- A drawer can be opened from the map while still showing demo fallback data.
- The UX needs different chrome for map-originated drawers, but the source label itself should stay explicit and stable.

Alternatives considered:
- **Single enum that combines origin and source**: rejected because it would be harder to reuse and reason about.

### 3. Reuse the existing map refresh path
The refresh button shown in the map-originated drawer should call the same refresh callback used by the Map tab.

Rationale:
- Refresh semantics need to stay consistent across the shell.
- Avoids duplicating cache replacement logic in the drawer.
- Keeps the drawer informational while the map layer owns data reloading.

Alternatives considered:
- **Drawer-specific refresh implementation**: rejected because it would split the cache contract.
- **No refresh button in the drawer**: rejected because the design intent is to expose freshness and refresh affordances when the drawer is opened from the map.

### 4. Keep the drawer chrome conditional on map origin
The freshness strip and refresh controls should render only when the drawer was opened from the map.

Rationale:
- The Board path does not need duplicate map-specific controls.
- This keeps the shared drawer from accreting unrelated map UI.

Alternatives considered:
- **Always show the same chrome**: rejected because it would blur the distinction between board and map interactions.

## Risks / Trade-offs

- [Risk] The provenance label could drift from the actual data-loading path if the shell and map hook do not share the same source descriptor. → Mitigation: derive both the drawer label and map chrome from one shared provenance state object in `App`.
- [Risk] Adding a second layer of drawer context could complicate existing drawer props. → Mitigation: keep the descriptor minimal and map-only fields optional.
- [Risk] Users may confuse cached snapshot data for live backend data if labels are too subtle. → Mitigation: use explicit wording in the drawer header and avoid icon-only labeling.
- [Risk] Refreshing from the drawer may feel redundant if the map tab already exposes refresh. → Mitigation: keep the button visually secondary and only show it for map-originated drawer sessions.

## Migration Plan

1. Add a frontend-v2-only provenance descriptor to the shell state.
2. Thread drawer origin and data-source state into `ApartmentDrawer`.
3. Render the source/provenance strip and map-specific refresh controls.
4. Reuse the existing map refresh callback from the drawer.
5. Verify Board and Map both open the same drawer data without changing scoring or map rendering.

## Open Questions

- Should the source/provenance strip appear for Board-opened drawers as a label only, or only when opened from the Map tab?
- Should the refresh control stay visible after a successful map refresh, or collapse once the drawer has been refreshed?
