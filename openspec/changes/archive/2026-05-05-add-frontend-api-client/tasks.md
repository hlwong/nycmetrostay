## 1. Type definitions module

- [x] **T1.1** Create `src/types/backend.ts` mirroring Go models: Apartment, Preferences, MapDataResponse, RefreshRequest, ReviewUpdateRequest, and supporting types (FeatureValue, LaundryValue, WorkflowStatus)
- [x] **T1.2** Update `src/types/index.ts` to export backend types alongside existing filter types; keep simplified mock type as alias for backward compatibility during migration

## 2. API client module

- [x] **T2.1** Create `src/api/client.ts` with base fetch helper: unwraps `{ "data": ... }` envelope, classifies errors by HTTP status, supports AbortController signal
- [x] **T2.2** Add endpoint functions: `fetchApartments()`, `getApartment(id)`, `saveApartment(apt, isNew?)`, `updateApartment(id, req)`, `refreshApartment(id, domains)`, `refreshBatch(ids, domains)`
- [x] **T2.3** Add map/preferences endpoints: `fetchMapData()`, `loadPreferences()`, `savePreferences(prefs)`, `sendTelemetry(event)`

## 3. Hook evolution — loading states + async data source

- [x] **T3.1** Evolve `useWorkspaceFilters` hook signature to accept an optional `allApartments?: Apartment[]` parameter (undefined means "fetch from API"); add `{ status: "idle" | "loading" | "loaded"; error?: string }` return property
- [x] **T3.2** Add internal fetch effect in hook that calls `loadApartments()` when invoked without pre-loaded data; set loading state during fetch, handle error → toast + demo fallback
- [x] **T3.3** Update `filteredApartments` and `visibleApartments` computations to return empty arrays when status is "idle" or "loading" (prevents rendering stale/undefined data)

## 4. Mutation extraction from App.tsx into hook actions

- [x] **T4.1** Move `handleSaveApartment` logic from App.tsx into `useWorkspaceFilters.actions.saveApartment()` — calls API client, handles success/error/rollback
- [x] **T4.2** Move apartment CRUD state (`apartments`, `setApartments`) from App.tsx useState into hook's internal state; expose via returned object
- [x] **T4.3** Wire `handleSavePreferences` in App.tsx to call new `actions.saveFilters()` which POSTs to `/api/preferences` (remove localStorage persistence)

## 5. App.tsx data source replacement

- [x] **T5.1** Remove mock data import from App.tsx; replace with direct hook invocation: `const workspace = useWorkspaceFilters()` (no pre-loaded argument — hook fetches itself)
- [x] **T5.2** Add loading state UI to SectionCards: show skeleton cards or "Loading..." when `workspace.status === "idle" || workspace.status === "loading"`
- [x] **T5.3** Wire error display in App.tsx: if `workspace.error` is set, render a dismissable banner above the main content area

## 6. QA verification — Chrome DevTools MCP tasks

- [x] **T6.1** Verify API fetch → data renders in DataTable when backend is running
- [x] **T6.2** Verify fallback to demo mode when backend is offline (stop Docker, reload page)
- [x] **T6.3** Verify save apartment mutation succeeds and updates list after POST/PATCH
- [x] **T6.4** Verify save apartment rollback on API error (mutation fails → state unchanged)
