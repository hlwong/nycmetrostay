## Context

`useWorkspaceFilters` currently does five unrelated things:

1. **CRUD state** — `apartments` array, API loading via `loadApartments()`, fallback logic
2. **Mutation** — `saveApartment` with optimistic update, snapshot rollback, background geo-poll
3. **Filter state** — `searchQuery`, `bedrooms`, `priceRange`, `sort`, `selectedAmenities`, etc.
4. **Persistence** — `localStorage` save/restore of filter state
5. **Derived** — `filteredApartments`, `visibleApartments` (sorted), `medianRent`, `priceRangeBounds`

The hook returns a 4-field object (`{ apartments, status, error, state, derived, actions }`) where callers must understand all of them. Filter actions and CRUD actions sit in the same `actions` namespace. This makes the hook shallow — the interface is nearly as complex as the implementation.

## Goals / Non-Goals

**Goals:**

- Split into `useApartmentStore(faro)` and `useWorkspaceFilters(apartments)`
- Each hook has ~3 return fields instead of ~6
- `useApartmentStore` testable independently (mock `loadApartments`, verify optimistic rollback)
- `useWorkspaceFilters` testable independently (pass apartment array, verify filtering/sorting)
- `App.tsx` wiring changes are localized to hook invocation and reference renames

**Non-Goals:**

- No change to `saveApartment` semantics (optimistic update, rollback, geo-poll remain identical)
- No change to filter state semantics (localStorage keys unchanged)
- No API change
- No extraction of `loadApartments`/`saveApartment` API functions — they stay in `api/client.ts`

## Decisions

### 1. `useApartmentStore` keeps Faro dependency

**Decision**: `useApartmentStore(faro: FaroInstance | undefined)` accepts Faro directly. The hook pushes telemetry events for fallback loads (demo data) and save failures.

**Rationale**: The current hook already receives `faro` as a parameter. Moving it to the apartment store preserves existing telemetry without adding a context dependency. `useWorkspaceFilters` does not need Faro — it only maintains filter state.

### 2. `useWorkspaceFilters` accepts `apartments: Apartment[]` as input

**Decision**: The hook no longer owns the apartments array. It receives apartments from the caller and computes derived state reactively via `useMemo`.

**Rationale**: Makes the hook a pure filter engine. The caller (`App.tsx`) orchestrates which apartments to filter. In tests, any apartment array can be passed without mocking API calls.

### 3. `saveApartment` stays in `useApartmentStore`

**Decision**: The `saveApartment` action (optimistic update + API call + rollback + geo-poll) remains in `useApartmentStore`. It returns `{ success: boolean; error?: string }`.

**Rationale**: saveApartment modifies `apartments` state — it belongs with the state owner. The filters hook doesn't need to know about mutations.

### 4. `refresh` action lives in `useApartmentStore`

**Decision**: `refresh()` reloads apartments from API and updates state. It's a CRUD lifecycle action, not a filter action.

**Rationale**: `App.tsx` calls `onApplyScoring={() => workspace.actions.refresh()}` — after split, this becomes `onApplyScoring={() => aptStore.refresh()}`. The `AddApartmentSheet` `onRefreshComplete` prop also maps to `aptStore.refresh`.

### 5. localStorage filter persistence stays in `useWorkspaceFilters`

**Decision**: `saveWorkspaceFilters` / `readSavedWorkspaceFilters` remain in `useWorkspaceFilters`. The `saveFilters()` action stays as `workspace.actions.saveFilters()`.

**Rationale**: Filter persistence is a filter concern. The apartment store doesn't need to know about filter keys or localStorage.

## Risks / Trade-offs

- **App.tsx gets two hook invocations instead of one** → 1 extra line. Negligible
- **`useWorkspaceFilters` now depends on its caller for apartments** → This is the desired dependency direction. The hook is a pure computation; the caller provides data
- **`AddApartmentSheet` `onRefreshComplete` callback changes** → Previously called `workspace.actions.refresh()`. After split, App.tsx passes `onRefreshComplete={() => aptStore.refresh()}`. One prop wiring change

## Migration Plan

1. Create `hooks/useApartmentStore.ts` by extracting CRUD logic from `useWorkspaceFilters.ts`
2. Remove CRUD logic from `useWorkspaceFilters.ts`, change its signature to accept `apartments: Apartment[]`
3. Update `App.tsx` to invoke both hooks and rewire references
4. Update `AddApartmentSheet` `onRefreshComplete` if needed
5. `npx tsc --noEmit` — verify types
6. `npm run build` — verify compilation
7. No rollback needed — zero behavior change

## Open Questions

None.
