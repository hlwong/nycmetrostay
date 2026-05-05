# Design: Frontend API Client Layer

## Context

The frontend currently uses mock data imported from `src/data/mock-apartments.ts` with localStorage-only filter persistence. The Go backend provides a stable REST API with 12 endpoints covering apartment CRUD, refresh, map data, preferences, and telemetry. The existing OpenSpec spec (`frontend-api-layer/spec.md`) already defines behavioral requirements for API fetch with fallback, save operations, and preference sync.

## Goals / Non-Goals

**Goals:**
- Connect UI to backend API via typed fetch wrappers
- Add loading/error states to `useWorkspaceFilters` hook
- Replace mock data import with async data source at app startup
- Wire preferences from server instead of localStorage-only persistence
- Maintain graceful fallback behavior (demo mode if backend unavailable)

**Non-Goals:**
- Server-side pagination (backend has no pagination endpoints yet) — deferred to separate change
- Real-time updates / WebSocket / polling — not required for current user flow
- TypeScript type generation from Go models — hand-maintained types are sufficient at this scale (~9 apartments mock, likely <200 prod records)
- Caching libraries (RTK Query, TanStack Query) — native fetch + manual caching is adequate

## Decisions

### 1. Native `fetch()` over external library
**Decision:** Use plain `fetch()` wrapped in typed helper functions rather than RTK Query or TanStack Query.
**Rationale:** The API surface is well-defined and stable (12 endpoints, no auth complexity). Adding a query library introduces build complexity (cache invalidation config, middleware setup) for marginal benefit on this dataset size (<200 records typical). A thin `src/api/client.ts` module (~200 lines) provides the same reliability without external dependencies.
**Alternatives considered:** RTK Query (already in ecosystem via Redux elsewhere? No — not used), TanStack Query (popular but adds ~50KB bundle for what this project needs).

### 2. TypeScript types hand-maintained vs auto-generated
**Decision:** Hand-write `src/types/backend.ts` mirroring Go models rather than using swagger/protoc codegen.
**Rationale:** The backend has no OpenAPI spec or protobuf definitions. Generating types from JSON schema would add a build step with minimal ROI for ~15 model fields that change infrequently. Manual sync is feasible and more readable.
**Alternatives considered:** Generate from Go struct tags (requires Go toolchain in frontend build), derive from API response samples (fragile, breaks on API changes).

### 3. Loading state shape: enum with three states
**Decision:** `useWorkspaceFilters` hook returns `{ status: "idle" | "loading" | "loaded" }` plus optional `error: string`.
**Rationale:** Three-state enum covers all necessary UI branches: idle (initial fetch pending), loading (data fetching in progress — show skeletons/spinner), loaded (data available — render table). Error state carries a message for toast display. This matches the existing spec requirement that `loadApartments` returns source `'api'` or `'demo'`.
**Alternatives considered:** Boolean `isLoading` (loses idle vs loaded distinction), four-state with "error" separate (adds complexity — error can be combined as `{ status: "loaded", error?: string }`).

### 4. Mutation extraction into hook actions
**Decision:** Move `handleSaveApartment`, `openAddApartment`, etc. from App.tsx into `useWorkspaceFilters`'s returned `actions` object.
**Rationale:** These functions already depend on the apartment data that lives inside the hook's state. Having them in App.tsx creates a cross-module dependency (App calls setApartments directly while filter logic also touches apartments). Moving mutations into the hook centralizes all data flow: fetch → state update → derived recalculation → persistence.
**Alternatives considered:** Keep mutations in App.tsx (current state — leads to the 7-dependency useMemo explosion and fragile state coupling), create a separate `useApartmentMutations` hook (adds another abstraction layer for what is logically part of workspace management).

### 5. Fallback strategy: cache-first with server sync
**Decision:** On app startup, fetch from API; on failure, load from localStorage fallback; on successful fetch, persist to localStorage as secondary cache. Preferences follow the same pattern via `PUT /api/preferences`.
**Rationale:** This matches the existing spec (`frontend-api-layer/spec.md`) requirements exactly: `loadApartments` returns `{ apartments, source }` where source is `'api'` or `'demo'`, and fallback data persists to localStorage. The dual-write (API → localStorage) ensures the UI remains responsive even when API is slow but available.
**Alternatives considered:** Stale-while-revalidate pattern (adds complexity for single-page SPA with no navigation), API-only (fragile — offline/5xx leaves blank screen).

## Risks / Trade-offs

| Risk | Impact | Mitigation |
|------|--------|------------|
| Go model ↔ TypeScript type drift | Data deserialization errors at runtime | Add manual review checklist during each backend model change; keep types in same repo for easy comparison |
| API returns unexpected field shape | Silent filter mismatches (apartments filtered out incorrectly) | Defensive parsing in `src/api/client.ts` with default values for unknown fields; TypeScript strict mode catches type mismatches at compile time |
| Loading states affect layout shifts | UI jumps when data loads into skeleton placeholders | Use fixed-height skeleton cards matching apartment card dimensions; pagination bar always visible |
| Mutation errors leave stale state | User sees outdated apartment after failed save | Rollback to previous state on error (optimistic update with rollback); toast notifies user of failure |

## Migration Plan

1. **Create `src/api/client.ts`** — all fetch wrappers, response unwrapping, error handling
2. **Create `src/types/backend.ts`** — TypeScript types mirroring Go models
3. **Update `useWorkspaceFilters`** — add loading/error states, accept async data source
4. **Move mutations from App.tsx** into hook's actions object
5. **Replace mock import in App.tsx** with async load call at startup
6. **Wire preferences sync** to server endpoint (remove localStorage filter persistence)
7. **QA validation** — verify loading states, error recovery, fallback behavior

## Open Questions

- Should apartment refresh be triggered automatically on page load or only user-initiated? Current mock data has pre-computed POI/commute data; real backend needs explicit `POST /api/apartments/{id}/refresh` calls.
- What is the expected record count at production launch? If <50 records, client-side pagination still makes sense despite not being implemented in the backend yet.
