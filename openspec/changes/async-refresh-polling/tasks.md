## 1. Backend Schema & Model

- [ ] 1.1 Add `refresh_status TEXT NOT NULL DEFAULT 'idle'` to apartments table in store.go migration
- [ ] 1.2 Add `RefreshStatus` field to the `Apartment` struct in models/models.go
- [ ] 1.3 Update `InsertApartment` to set default `refresh_status = 'idle'`
- [ ] 1.4 Update `UpdateApartment`, `ListApartments`, `GetApartment` queries to include `refresh_status`
- [ ] 1.5 Add `SetRefreshStatus(id int, status string)` store method for atomic status updates

## 2. Backend Refresh Handler

- [ ] 2.1 Refactor `handleRefreshApartment` to return 202 immediately, spawn goroutine
- [ ] 2.2 Set `refresh_status = 'pending'` before spawning goroutine
- [ ] 2.3 Goroutine calls existing `s.refreshApartment()`, sets `completed` or `failed` on finish
- [ ] 2.4 Add deferred recover in goroutine to catch panics and set `failed`
- [ ] 2.5 Add 409 Conflict when apartment is already `pending`
- [ ] 2.6 Apply same pattern to `handleRefreshBatch`
- [ ] 2.7 Pass context with timeout to goroutine (90s — enough for 47s observed + buffer)

## 3. Frontend Types

- [ ] 3.1 Add `refresh_status?: 'idle' | 'pending' | 'completed' | 'failed'` to `Apartment` type in types/index.ts

## 4. Frontend API Client

- [ ] 4.1 Change `refreshApartment()` to return `{ accepted: boolean; conflict?: boolean }` on 202/409
- [ ] 4.2 Change `refreshBatch()` to return `{ accepted: boolean; conflict?: boolean }` on 202/409
- [ ] 4.3 Add `pollForCompletion(apartmentId: number, timeoutMs?: number)` helper with 2s interval polling
- [ ] 4.4 Add unit tests for `refreshApartment` 202/409 responses
- [ ] 4.5 Add unit tests for `pollForCompletion` success/failure/timeout paths

## 5. Frontend UI Integration

- [ ] 5.1 Update `AddApartmentSheet` handleRefresh to fire-and-forget then poll
- [ ] 5.2 Show "Refreshing…" toast/spinner while polling
- [ ] 5.3 Show success toast on completion, error toast on failure/timeout
- [ ] 5.4 Trigger `workspace.actions.refresh()` on successful completion
- [ ] 5.5 Add loading indicator on apartment card/row when `refresh_status === 'pending'`
- [ ] 5.6 Update `ApartmentDetailsDialog` refresh button to use new flow

## 6. Backend Tests

- [ ] 6.1 Test refresh returns 202 immediately
- [ ] 6.2 Test refresh sets status to pending then completed after goroutine finishes
- [ ] 6.3 Test duplicate refresh returns 409
- [ ] 6.4 Test failed refresh sets status to failed

## 7. Docker Rebuild & Smoke Test

- [ ] 7.1 Rebuild Docker image: `docker compose up --build -d backend`
- [ ] 7.2 Verify existing apartments have `refresh_status: "idle"` after migration
- [ ] 7.3 Smoke test: trigger refresh, verify 202, verify polling completes
