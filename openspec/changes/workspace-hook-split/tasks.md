## 1. Create useApartmentStore hook

- [ ] 1.1 Create `frontend-v2/src/hooks/useApartmentStore.ts` with signature `useApartmentStore(faro?: FaroInstance)` returning `{ apartments, status, error, actions: { saveApartment, refresh, clearError } }`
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

## 3. Update App.tsx wiring

- [ ] 3.1 Import `useApartmentStore` and invoke it: `const aptStore = useApartmentStore(faro)`
- [ ] 3.2 Pass apartments to workspace: `const workspace = useWorkspaceFilters(aptStore.apartments)`
- [ ] 3.3 Rename `workspace.apartments` → `aptStore.apartments` (line ~88)
- [ ] 3.4 Rename `workspace.status` → `aptStore.status` (line ~333)
- [ ] 3.5 Rename `workspace.error` → `aptStore.error` (line ~335)
- [ ] 3.6 Rename `workspace.actions.saveApartment(...)` → `aptStore.actions.saveApartment(...)` (line ~276)
- [ ] 3.7 Rename `workspace.actions.refresh()` → `aptStore.actions.refresh()` (lines ~349, ~536)
- [ ] 3.8 Rename `workspace.actions.clearError()` → `aptStore.actions.clearError()` (line ~358)
- [ ] 3.9 Update `AddApartmentSheet` `onRefreshComplete` prop if it references `workspace.actions.refresh`

## 4. Verification

- [ ] 4.1 `npx tsc --noEmit` — no type errors
- [ ] 4.2 `npm run build` — clean compilation
- [ ] 4.3 Smoke test: create apartment, apply filters, change sort — all work as before
