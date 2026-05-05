## Why

The current map tab can drift away from the board's canonical apartment state. In the live repro, the board loaded a fallback snapshot with apartment IDs `1` and `2`, while the map tab reused cached/demo geometry for IDs `101` through `104`, causing drawer opens to fail, refresh calls to hit nonexistent backend rows, and POIs/routes to appear detached from the current workbench.

Scope note: keep the user-facing map vocabulary intent-based and lightweight. Terms like `Active`, `Filtered view`, `Local preview`, and `No backend snapshot` are fine for the UI, but cache identity, reconciliation, and shell/map plumbing should stay internal unless needed to explain an error or stale state.

This change is the map-contract phase of the rollout: land it after the browse/detail slide-over direction is stable, and before compare/POI polish expands further.

## What Changes

- Treat the App shell apartment list as the canonical identity set for board, map, and drawer interactions.
- Invalidate or ignore cached map snapshots that contain apartment IDs not present in the current shell state.
- Strengthen the `GET /api/map-data` contract so the map requests the current shell apartment IDs explicitly and the backend reports any missing IDs instead of returning an unscoped global map snapshot.
- Replace the custom absolute-positioned map overlay with Leaflet-owned markers, circles, polylines, and popups so drag/zoom lifecycle stays with the map library.
- Introduce an explicit three-state map policy: a shell-derived local preview when the shell is local-only, an explicit empty backend-map state when the shell is API-backed but `GET /api/map-data` is empty, and immediate invalidation when cached map IDs diverge from the shell.
- Surface explicit empty-map and backend-mismatch states instead of silently replacing them with unrelated demo geometry.
- Clarify the provider boundary explicitly: the frontend-v2 map surface remains Leaflet/OSM, while any Google Maps API key is backend-only and currently limited to commute Directions calls rather than frontend-v2 map rendering.
- Add regression coverage for stale map cache divergence, shell-scoped `GET /api/map-data` responses, reconciliation failures, and map-to-drawer interaction paths.
- Keep provider and state terminology hidden from end users unless it is required to explain an error, stale preview, or missing snapshot.

**Non-goals:**
- No Google Maps migration in this change.
- No new provider integrations or scoring behavior changes.
- No backend schema expansion for map storage.
- No new backend tables or background jobs.
- No map-based search, clustering, or new map UI concepts beyond stabilizing the current tab.

## Capabilities

### New Capabilities
- `map-shell-contract`: keeps the map surface aligned with the current shell apartment set and requires library-owned spatial layers for stable interaction behavior.

### Modified Capabilities
- None.

## Impact

- `frontend-v2/src/hooks/useMapData.ts` and `frontend-v2/src/map/map-data-cache.ts` — cache validity, fallback policy, and empty-state handling.
- `frontend-v2/src/api.ts` and `frontend-v2/src/hooks/useApartments.ts` — refresh behavior and shell/map identity alignment.
- `backend/internal/app/server.go`, `backend/internal/data/store.go`, and `backend/internal/models/models.go` — shell-scoped map-data request parsing and reconciliation metadata in the response envelope.
- `frontend-v2/src/components/MapTab.tsx` and `frontend-v2/src/index.css` — replace the custom overlay portal with Leaflet-owned layers and interaction states.
- `frontend-v2/src/App.tsx` and drawer integration tests — preserve shared drawer behavior from the map tab.
- `frontend-v2/src/App.map.integration.test.tsx`, `frontend-v2/src/components/MapTab.test.tsx`, `frontend-v2/src/api.test.ts`, and backend server tests — add coverage for divergent cache IDs, scoped map-data responses, empty backend map data, and live interaction expectations.

**Local dev:** Frontend-v2 work should use `cd frontend-v2 && npm run dev` on `http://localhost:5173`. Backend work should use `docker compose up -d backend` on `http://localhost:8000`; the existing `GET /api/map-data` route stays in place but gains scoped-query and reconciliation behavior that backend tests should cover explicitly.
