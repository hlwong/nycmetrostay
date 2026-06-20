## 1. Create orchestrator module

- [ ] 1.1 Create `backend/internal/app/orchestrator.go` with `RefreshOrchestrator` struct holding `store *data.Store`, `clients *integrations.Clients`, `config Config`
- [ ] 1.2 Move `refreshInBackground`, `setRefreshFailed`, `refreshApartment`, `recomputeAll`, `invalidateAddressDerivedData`, `invalidateForPreferenceChanges` from `server.go` to `orchestrator.go` as methods on `RefreshOrchestrator`
- [ ] 1.3 Move `writeJSONLog`, `logEvent` to `orchestrator.go` (or shared `logging.go`) — ensure both `Server` and `Orchestrator` can call the same helper

## 2. Wire orchestrator into Server

- [ ] 2.1 Add `orchestrator *RefreshOrchestrator` field to `Server` struct
- [ ] 2.2 Construct orchestrator in `NewServer` alongside existing `store` and `clients`
- [ ] 2.3 Replace `s.store` with `s.orchestrator.store` in handler methods that access the store (or keep `s.store` and duplicate the reference — pick one pattern)

## 3. Update handler delegation

- [ ] 3.1 `handleCreateApartment`: replace `s.refreshInBackground(id, domains)` with `s.orchestrator.RefreshInBackground(id, domains)`
- [ ] 3.2 `handleUpdateApartment`: replace `s.refreshInBackground(apartment.ID, domains)` with orchestrator call
- [ ] 3.3 `handleRefreshApartment`: replace `s.refreshInBackground(apartment.ID, req.Domains)` with orchestrator call
- [ ] 3.4 `handleRefreshBatch`: replace `s.refreshInBackground(id, req.Domains)` loop with orchestrator calls
- [ ] 3.5 `handlePutScoring`: replace `s.recomputeAll(ctx, previousPrefs, prefs)` with `s.orchestrator.RecomputeAll(ctx, previousPrefs, prefs)`
- [ ] 3.6 `handleUpdateApartment` invalidation: replace direct calls to `invalidateAddressDerivedData` and `applyListingSourceFromURL` — ensure orchestrator handles invalidation
- [ ] 3.7 `refreshApartment` (used in force-refresh path in `handleRefreshApartment`): replace `s.refreshApartment(...)` with orchestrator call

## 4. Clean up server.go

- [ ] 4.1 Remove moved functions from `server.go`
- [ ] 4.2 Remove unused imports from `server.go` (if any moved with functions)
- [ ] 4.3 Verify `Server` no longer directly references `refreshInBackground`, `recomputeAll`, `refreshApartment`, `setRefreshFailed`, `invalidateAddressDerivedData`, `invalidateForPreferenceChanges`

## 5. Tests

- [ ] 5.1 Add orchestrator unit test in `orchestrator_test.go`: test `RecomputeAll` with in-memory SQLite store
- [ ] 5.2 Add test for `refreshApartment` with fake clients (no real API calls)
- [ ] 5.3 Verify existing `server_test.go` tests still pass (HTTP handler tests unchanged)

## 6. Verification

- [ ] 6.1 `go build ./...` — clean compilation
- [ ] 6.2 `go test ./...` — all tests pass
- [ ] 6.3 `go vet ./...` — no warnings
