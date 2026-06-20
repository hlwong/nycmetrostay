## 1. Create useApartmentStore hook

- [ ] 1.1 Create `frontend-v2/src/hooks/useApartmentStore.ts` with signature `useApartmentStore(faro?: FaroInstance)` returning `{ apartments, status, error, saveApartment, refresh, clearError }` (flat return — no nested `actions` object)
- [ ] 1.2 Extract `apartments` state, `status` (idle/loading/loaded), `error` state, and `loadApartments()` effect from `useWorkspaceFilters.ts`
- [ ] 1.3 Extract `saveApartment` action with optimistic update, API call via `saveApartmentWithResult`, snapshot rollback, and background geo-poll via `pollForCompletion`
- [ ] 1.4 Extract `refresh` action (reloads apartments from API)
- [ ] 1.5 Extract `clearError` action
- [ ] 1.6 Keep Faro telemetry pushes for fallback loads and save failures inside `useApartmentStore`

## 2. Shrink useWorkspaceFilters

- [ ] 2.1 Change `useWorkspaceFilters` signature to accept `apartments: Apartment[]` as first parameter (remove `allApartments?` and `faro?` params)
- [ ] 2.2 Remove `apartments` useState — use the prop directly
- [ ] 2.3 Remove `status`, `error`, `clearError` — these move to useApartmentStore
- [ ] 2.4 Remove `saveApartment` action — moves to useApartmentStore
- [ ] 2.5 Remove `refresh` action — moves to useApartmentStore
- [ ] 2.6 Remove `loadApartments` effect — moves to useApartmentStore
- [ ] 2.7 Remove background polling logic (`pollForGeoData`, `pollForCompletion` import)
- [ ] 2.8 Remove `FaroInstance` import — no longer needed
- [ ] 2.9 Keep `saveFilters` (localStorage persistence), all filter state, and all derived computations
- [ ] 2.10 Update return type: remove `apartments`, `status`, `error` from top level; keep `{ state, derived, actions }`
- [ ] 2.11 Remove dead `openAddApartment`/`openEditApartment` stubs (no-op callbacks never called from hook consumers)
- [ ] 2.12 Remove the `filteredApartments` status guard (`status === "idle" || status === "loading"`) since the hook no longer owns status. Filtering an empty `apartments` array naturally produces `[]`

## 3. Update App.tsx wiring

- [ ] 3.1 Import `useApartmentStore` and invoke it: `const aptStore = useApartmentStore(faro)`
- [ ] 3.2 Pass apartments to workspace: `const workspace = useWorkspaceFilters(aptStore.apartments)`
- [ ] 3.3 Rename `workspace.apartments` → `aptStore.apartments`
- [ ] 3.4 Rename `workspace.status` → `aptStore.status`
- [ ] 3.5 Rename `workspace.error` → `aptStore.error`
- [ ] 3.6 Rename `workspace.actions.saveApartment(...)` → `aptStore.saveApartment(...)`
- [ ] 3.7 Rename `workspace.actions.refresh()` → `aptStore.refresh()`
- [ ] 3.8 Rename `workspace.actions.clearError()` → `aptStore.clearError()`
- [ ] 3.9 Update `AddApartmentSheet` `onRefreshComplete` prop to call `aptStore.refresh`

## 4. Tests

- [ ] 4.1 Split `useWorkspaceFilters.hook.test.ts`: move CRUD tests (save, load, telemetry, polling) to new `useApartmentStore.test.ts`
- [ ] 4.2 Keep pure filter function tests in `useWorkspaceFilters.test.ts` (unchanged)
- [ ] 4.3 Adapt remaining hook tests to new `useWorkspaceFilters(apartments)` signature (no faro, no second arg)
- [ ] 4.4 Run `npx vitest run` — all tests pass

## 5. Verification

- [ ] 5.1 `npx tsc --noEmit` — no type errors
- [ ] 5.2 `npm run build` — clean compilation
- [ ] 5.3 Smoke test: create apartment, apply filters, change sort — all work as before
