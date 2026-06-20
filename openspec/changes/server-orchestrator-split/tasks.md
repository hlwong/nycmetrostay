## 1. Create orchestrator module

- [ ] 1.1 Create `backend/internal/app/orchestrator.go` with `RefreshOrchestrator` struct holding `store *data.Store` and `clients *integrations.Clients`
- [ ] 1.2 Move `refreshInBackground`, `setRefreshFailed`, `recomputeAll` from `server.go` to `orchestrator.go` as methods on `RefreshOrchestrator`. Move `invalidateAddressDerivedData`, `invalidateForPreferenceChanges` as package-level exported functions (no receiver — they only mutate `*models.Apartment`). Delete `refreshApartment` (zero callers, dead code)
- [ ] 1.3 Keep `writeJSONLog`, `logEvent` in `server.go` (same-package access from `orchestrator.go` — no need to move)

## 2. Wire orchestrator into Server

- [ ] 2.1 Add `orchestrator *RefreshOrchestrator` field to `Server` struct
- [ ] 2.2 Construct orchestrator in `NewServer` alongside existing `store` and `clients`
- [ ] 2.3 Keep `s.store` on `Server` for handler methods that access the store directly (e.g., `lookupApartment`, review handler, `GetScoring` calls). The orchestrator holds its own reference for refresh operations. No duplication issue in same-package code
- [ ] 2.4 Update `server_test.go`: add `orchestrator: NewRefreshOrchestrator(store, clients)` to `newTestServer` struct literal. Rename invalidation test calls from `invalidateAddressDerivedData(...)` → `InvalidateAddressDerivedData(...)` and `invalidateForPreferenceChanges(...)` → `InvalidateForPreferenceChanges(...)` (package-level, no orchestrator instance needed)

## 3. Update handler delegation

- [ ] 3.1 `handleCreateApartment`: replace `s.refreshInBackground(id, domains)` with `s.orchestrator.RefreshInBackground(id, domains)`
- [ ] 3.2 `handleUpdateApartment`: replace `s.refreshInBackground(apartment.ID, domains)` with orchestrator call
- [ ] 3.3 `handleRefreshApartment`: replace `s.refreshInBackground(apartment.ID, req.Domains)` with orchestrator call
- [ ] 3.4 `handleRefreshBatch`: replace `s.refreshInBackground(id, req.Domains)` loop with orchestrator calls
- [ ] 3.5 `handlePutScoring`: replace `s.recomputeAll(ctx, previousPrefs, prefs)` with `s.orchestrator.RecomputeAll(ctx, previousPrefs, prefs)`
- [ ] 3.6 `handleUpdateApartment` invalidation: replace `invalidateAddressDerivedData(apartment)` with `InvalidateAddressDerivedData(apartment)` (same-package call, no receiver prefix)
- [ ] 3.7 `handlePutScoring`: ensure it delegates to `s.orchestrator.RecomputeAll(ctx, previousPrefs, prefs)` (this is the only caller of `recomputeAll`). The `RecomputeAll` method internally calls `InvalidateForPreferenceChanges(...)` — verify this call uses the exported name

## 4. Clean up server.go

- [ ] 4.1 Remove moved functions from `server.go`
- [ ] 4.2 Remove unused imports from `server.go` (if any moved with functions)
- [ ] 4.3 Verify `Server` no longer directly references `refreshInBackground`, `recomputeAll`, `refreshApartment`, `setRefreshFailed`, `invalidateAddressDerivedData`, `invalidateForPreferenceChanges`

## 5. Tests

- [ ] 5.1 Add orchestrator unit test in `orchestrator_test.go`: test `RecomputeAll` with in-memory SQLite store
- [ ] 5.2 Delete `refreshApartment` (zero callers) — no test needed
- [ ] 5.3 Verify existing `server_test.go` tests still pass after updating `newTestServer` and renaming invalidation call sites

## 6. Verification

- [ ] 6.1 `go build ./...` — clean compilation
- [ ] 6.2 `go test ./...` — all tests pass
- [ ] 6.3 `go vet ./...` — no warnings
