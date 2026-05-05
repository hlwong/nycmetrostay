## Context

The board and map currently have separate notions of "current apartments."

- `loadApartments()` can short-circuit to a browser snapshot or local fallback dataset before it ever calls `GET /api/apartments`, so the shell may be operating on demo/cache apartments that do not exist in the backend.
- `useMapData()` separately loads a cached map snapshot and, on failure or empty backend data, replaces it with a hard-coded demo map dataset.
- `MapTab` renders pins, POIs, routes, and territory circles through a custom React portal appended to Leaflet's `overlayPane`, while positions are computed manually with `latLngToContainerPoint(...)`.

In the live repro, those layers diverged: the board shell contained apartments `1` and `2`, the map cache contained `101` through `104`, `POST /api/apartments/refresh` returned `not found` for all four map IDs, and `GET /api/map-data` returned `{ data: [] }`. The backend behavior is valid for an empty DB; the failure is that the frontend-v2 treated unrelated cached/demo geometry as current map state.

Pressure-test note: the current frontend-v2 still behaves like a simple cache-first map shell with `Cache-first` / `Active` labels and separate compare/edit dialogs. It does not yet expose the `Local preview` / `No backend snapshot` source-state lattice, and it does not yet surface shell-scoped reconciliation metadata to users.

## Goals / Non-Goals

**Goals:**
- Keep the map tab, board tab, and shared drawer on the same apartment identity set.
- Make empty backend map data and stale map cache divergence explicit states instead of silently swapping in unrelated demo geometry.
- Turn the map-data read path into a reconcilable frontend-v2/backend contract instead of an implicit "load everything and hope it matches" flow.
- Move map interaction ownership back to Leaflet-managed layers so panning, zooming, and hit-testing follow library lifecycle instead of custom absolute DOM overlays.
- Preserve the existing Leaflet/OSM stack and `map_data` refresh domain while tightening the `GET /api/map-data` read contract.
- Make provider ownership explicit so "map uses Google Maps" cannot be inferred from the presence of a backend `GOOGLE_MAPS_API_KEY`.

**Non-Goals:**
- No Google Maps migration.
- No new backend tables or columns.
- No new scoring, refresh-domain, or provider logic beyond honoring the current contracts correctly.
- No redesign of the board shell, drawer schema, or map controls beyond what is needed for stable interaction.

## Decisions

**Decision: The App shell apartment list is the canonical identity set**
- The map must not render or refresh apartments that are absent from the current shell apartment array.
- Cached map data is valid only if its apartment IDs are a subset of the current shell apartment IDs.
- Persisted map snapshots should record the shell apartment IDs they were derived from so validation is structural rather than inferred from the payload alone.
- Alternatives considered:
  - Trust the map cache independently of the shell: rejected because it breaks drawer opens and refresh calls.
  - Trust backend `GET /api/map-data` as the sole source: rejected because the board can intentionally operate in cache/demo mode.

**Decision: Use a three-state map policy instead of one generic fallback**
- When the shell is running from cached/demo apartments, the map may render a local preview from those same shell apartments if they have coordinates.
- When the shell is API-backed and `GET /api/map-data` returns an empty list, the frontend-v2 should show an explicit `No backend snapshot` state rather than any synthetic fallback geometry.
- When cached map IDs diverge from shell apartment IDs, the map cache is invalid and must be dropped before render.
- Alternatives considered:
  - Keep the current hard-coded map demo set: rejected because it creates foreign IDs and fake geometry.
  - Disable the map whenever backend map data is empty: rejected because local-only shell sessions can still have valid coordinates worth previewing.
  - Always derive fallback from the shell regardless of source mode: rejected because it hides the distinction between `Local preview` and `No backend snapshot`.

**Decision: Replace the custom overlay portal with Leaflet-owned layers**
- Apartment pins should use Leaflet markers or `divIcon` markers.
- Routes should use Leaflet polylines.
- Territory rings should use Leaflet circles.
- POIs should use Leaflet circle markers or markers, with popup behavior attached to those layers.
- This keeps geometry, pane transforms, and pointer handling inside the map library rather than mixing container-coordinate math with absolute DOM layout.
- The frontend-v2 map renderer does not load or depend on the Google Maps JavaScript SDK.
- Alternatives considered:
  - Patch the custom overlay with more resync hooks: rejected because the architecture is already fighting Leaflet's transform lifecycle.
  - Move to Google Maps immediately: rejected for this change because the data-contract bug exists independently of the map vendor.

**Decision: Map refresh remains `map_data`, but only when the shell can address backend rows**
- The map refresh button should issue `map_data` refreshes for the shell's current apartment IDs, never for stale cached IDs.
- Any refresh action launched from map-origin UI, including the shared drawer when opened from the map tab, should use `map_data` only and must not inherit the board's broader refresh-domain selection.
- In local-only shell mode, refresh should be disabled or explained as unavailable because those apartments are not guaranteed to exist in the backend.
- Batch refresh responses with `not found` items should invalidate the divergent map cache and surface an explicit error/banner state.
- After refresh, the map should reload through the same shell-scoped map-data request and require every requested ID to resolve into either returned map data or an explicit missing-ID report.
- Alternatives considered:
  - Preserve partial stale cache while showing the error: rejected because it leaves broken drawer targets interactive.
  - Fall back to hard-coded map demo data after refresh failure: rejected because it hides the contract break.

**Decision: Map-data reads become shell-scoped and reconciled**
- The map client should call `GET /api/map-data` with the current shell apartment IDs, rather than consuming a global list of backend apartments.
- The response envelope should include:
  - `data`: the map DTO rows for requested apartments that exist in the backend
  - `requestedApartmentIds`: the exact shell IDs the frontend-v2 asked for
  - `missingApartmentIds`: requested IDs with no backend row or no current map snapshot
- The frontend-v2 should treat any returned apartment ID outside `requestedApartmentIds` as a contract failure, invalidate the map cache, and surface an explicit error state.
- `GET /api/map-data` returning an empty `data` list remains valid only when reconciliation metadata shows the frontend-v2 asked for zero renderable backend rows or every requested row is reported missing.
- Alternatives considered:
  - Keep the current unscoped `GET /api/map-data` and filter it client-side: rejected because it still allows foreign apartments to cross the API boundary and only detects drift after the fact.
  - Make the backend synthesize map rows from frontend-v2 fallback apartments: rejected because the backend does not know about browser-local fallback state.
  - Introduce a new dedicated map query endpoint: rejected because the existing route can absorb the scoped-query behavior without adding another surface area.

**Decision: Provider boundaries are explicit and asymmetric**
- Frontend-v2 rendering boundary:
  - Leaflet + OpenStreetMap tiles own map rendering, pan/zoom behavior, marker placement, and popup lifecycle.
  - No frontend-v2 Google Maps SDK, script tag, or map widget should be introduced as part of this change.
- Backend enrichment boundary:
  - `geocode` uses Geoapify when configured and falls back to Nominatim.
  - `map_data` and `commute` currently depend on Google Directions for transit commute duration and persisted route polyline generation.
  - Walking-route ranking for candidate POIs/subway stops uses OpenRouteService when configured and falls back to OSRM.
- This asymmetry is intentional, but it must be stated directly so provider keys are not mistaken for frontend-v2 rendering dependencies.
- Alternatives considered:
  - Describe the app simply as "using Google Maps": rejected because it conflates backend routing enrichment with frontend-v2 map rendering.
  - Hide provider details entirely: rejected because operational guardrails and API-limit concerns depend on knowing which refresh domains incur which external calls.

**Decision: Frontend-v2 API adapters validate map payloads at runtime**
- `frontend-v2/src/api.ts` and the map-data cache layer should decode the map-data envelope explicitly instead of trusting `response.json()` shape assertions.
- Validation should check envelope structure, apartment IDs, and nested POI ownership (`poiPoint.apartmentId`) before the UI treats the payload as renderable.
- Contract validation failures should surface as explicit error states, not as demo fallback.
- Alternatives considered:
  - Rely on duplicated TypeScript interfaces alone: rejected because compile-time types do not protect runtime JSON.
  - Accept partially malformed payloads and render what survives: rejected because silent partial acceptance hides contract drift.

## UX guardrails

The frontend-v2 should use plain-language states for normal users and reserve implementation detail for error/debug paths.

## Delivery phase
This change owns the map-contract phase of the rollout. It should land after the browse/detail slide-over direction is stable, and before compare/POI polish expands the workspace further.

Preferred user-facing terms:
- `Active`
- `Filtered view`
- `Local preview`
- `No backend snapshot`
- `Showing previous radius`

These labels describe map source state only. They should not be used to imply that apartment selection, compare membership, edit mode, or location completeness have changed.

Avoid surfacing these directly unless a failure state requires it:
- cache identity sets
- reconciliation metadata
- requested / missing apartment IDs
- shell/map contract language

## Risks / Trade-offs

- [Risk] Leaflet-owned markers may require restyling to match the current card-like pin appearance. → Mitigation: use `divIcon` for custom visuals, but keep placement and hit-testing owned by Leaflet.
- [Risk] Shell-derived fallback can still show stale local coordinates when the app is offline. → Mitigation: label the source state clearly and keep refresh errors explicit.
- [Risk] Cache invalidation may make the map appear emptier than before in mismatch cases. → Mitigation: prefer an honest empty/disconnected state over rendering foreign apartments that break interactions.
- [Risk] Pin-to-drawer and POI-to-drawer flows now depend on shell identity filtering before render. → Mitigation: cover divergent-ID scenarios in integration tests instead of only the aligned happy path.
- [Risk] Tightening the `GET /api/map-data` envelope can break existing callers or tests that assume `{ data: [...] }` only. → Mitigation: update frontend-v2 adapters and backend tests in the same change, and keep the route path stable.
- [Risk] The presence of `GOOGLE_MAPS_API_KEY` can be misread as a frontend-v2 map dependency and reintroduce architectural confusion. → Mitigation: document provider ownership in the change and keep provider usage tied to refresh domains, not renderer choice.

## Migration Plan

1. Update the backend `GET /api/map-data` route, models, and store helpers so map reads can be scoped to shell apartment IDs and report reconciliation metadata.
2. Update the frontend-v2 map data hook, API adapter, and cache rules so the current shell apartment set is part of map snapshot validation and runtime decoding.
3. Convert `MapTab` rendering from custom absolute overlay elements to Leaflet-managed layers.
4. Add regression tests for divergent IDs, scoped map-data responses, empty backend map data, and drawer opens from map interactions.
5. Verify in local dev with `cd frontend-v2 && npm run dev`; rebuild the backend only if backend handlers or tests are touched.
6. Rollback is low-risk: revert the frontend-v2 map contract change, backend envelope change, and renderer swap together if regressions appear.

## Open Questions

- None at the design level. This change should implement the three-state policy directly and validate final source-state copy during UI verification.
