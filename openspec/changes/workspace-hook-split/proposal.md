## Why

`useWorkspaceFilters` is a 500-line God hook managing apartment CRUD, filter state, localStorage persistence, background polling, optimistic updates, and telemetry. The deletion test: remove this hook and both CRUD and filtering vanish together — but these are separate concerns. A filter change shouldn't need to know about optimistic rollback, and an apartment save shouldn't need to know about bedroom filter state.

Splitting into `useApartmentStore` (CRUD + lifecycle) and `useWorkspaceFilters` (filter state + derived computations) gives each module a smaller interface and independent testability.

## What Changes

- Extract `useApartmentStore(faro)` from `useWorkspaceFilters` → new `hooks/useApartmentStore.ts` (~200 lines extracted from ~600-line hook)
- `useWorkspaceFilters` accepts `apartments: Apartment[]` instead of internally managing them
    - Manages: filter state, localStorage persistence, derived computations (filtering, sorting, median rent)
- `App.tsx` composes both hooks: `const aptStore = useApartmentStore(faro); const workspace = useWorkspaceFilters(aptStore.apartments)`
- Remove apartment CRUD state, API loading, polling, and optimistic update logic from `useWorkspaceFilters.ts`

## Capabilities

### New Capabilities

- `apartment-store-hook`: CRUD lifecycle for apartments — loading, saving with optimistic rollback, background refresh polling, error management

### Modified Capabilities

None — no spec-level requirement changes. Filtering, scoring, and apartment CRUD behavior are identical. Only the hook boundary moves.

## Impact

- **hooks/useApartmentStore.ts**: new file (~200 lines extracted from useWorkspaceFilters)
- **hooks/useWorkspaceFilters.ts**: shrink from ~600 to ~350 lines (remove CRUD, keep filters)
- **hooks/useWorkspaceFilters.hook.test.ts**: split CRUD tests to `useApartmentStore.test.ts`, keep filter-only tests
- **App.tsx**: ~30 line changes (dual hook invocation + reference renames)
- No API change, no behavior change
