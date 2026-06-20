# Implementation Guide: server-orchestrator-split

**Goal**: Extract refresh lifecycle logic from `server.go` into `RefreshOrchestrator` in a new `orchestrator.go` file. `Server` composes the orchestrator; handlers delegate refresh calls to it.

---

## STEP 1: Create `orchestrator.go`

**File**: NEW — `backend/internal/app/orchestrator.go`

### Step 1a: Create the file with these contents

```go
package app

import (
 "context"
 "fmt"
 "time"

 "nycmetrostay/backend/internal/data"
 "nycmetrostay/backend/internal/integrations"
 "nycmetrostay/backend/internal/models"
 "nycmetrostay/backend/internal/scoring"
)

// RefreshOrchestrator manages apartment refresh lifecycle: background refresh,
// recomputation, invalidation, and status management.
type RefreshOrchestrator struct {
 store   *data.Store
 clients *integrations.Clients
}

// NewRefreshOrchestrator creates an orchestrator wired to the given store and clients.
func NewRefreshOrchestrator(store *data.Store, clients *integrations.Clients) *RefreshOrchestrator {
 return &RefreshOrchestrator{store: store, clients: clients}
}
```

### Step 1b: Move `refreshInBackground` from server.go → orchestrator.go

Copy the entire function from `server.go` (lines 382-475) into `orchestrator.go`.

**Change the receiver** from `(s *Server)` to `(o *RefreshOrchestrator)`.

**Replace all occurrences** of `s.store` with `o.store`, and `s.clients` with `o.clients`.

**Rename** the method to `RefreshInBackground` (exported, capital R).

The final signature: `func (o *RefreshOrchestrator) RefreshInBackground(apartmentID int64, domains []models.RefreshDomain)`

### Step 1c: Move `setRefreshFailed` from server.go → orchestrator.go

Copy from `server.go` (lines 479-489).

Change receiver: `(s *Server)` → `(o *RefreshOrchestrator)`.
Replace `s.store` → `o.store`.
Keep unexported: `func (o *RefreshOrchestrator) setRefreshFailed(apartmentID int64)`

### Step 1d: Move `recomputeAll` from server.go → orchestrator.go

Copy from `server.go` (lines 592-604).

Change receiver: `(s *Server)` → `(o *RefreshOrchestrator)`.
Replace `s.store` → `o.store`.
Export it: `func (o *RefreshOrchestrator) RecomputeAll(ctx context.Context, previousPrefs, prefs models.Scoring) error`

### Step 1e: Move `invalidateAddressDerivedData` and `invalidateForPreferenceChanges` from server.go → orchestrator.go

Copy `invalidateAddressDerivedData` (lines 608-629) and `invalidateForPreferenceChanges` (lines 631-646).

These are PACKAGE-LEVEL functions (no receiver). No changes needed — just copy them as-is.

### Step 1f: Handle `refreshApartment` (lines 576-589)

This function has ZERO callers (confirmed by grep). **Delete it** — do NOT move it to `orchestrator.go`.

### Step 1g: Handle `writeJSONLog` and `logEvent`

These are package-level in `server.go` (lines 789-810 and 900-910). The orchestrator needs them for logging. Since both files are in the same package (`app`), `orchestrator.go` can call them directly without importing. **Do NOT move them** — leave them in `server.go`.

**Verify**: `go build ./backend/internal/app` compiles. If it fails with "undefined", check that all renamed identifiers match.

---

## STEP 2: Wire orchestrator into `Server`

**File**: `backend/internal/app/server.go`

### Step 2a: Add field to `Server` struct (around line 22-27)

Find:

```go
type Server struct {
 config  Config
 store   *data.Store
 clients *integrations.Clients
 http    *http.Server
}
```

Add one line after `clients`:

```go
 orchestrator *RefreshOrchestrator
```

### Step 2b: Construct orchestrator in `NewServer` (around line 37-45)

Find these lines:

```go
 srv := &Server{
  config: cfg,
  store:  store,
  clients: integrations.NewClientsWithVendorPolicy(
   nil,
   cfg.GoogleMapsAPIKey,
```

Change to:

```go
 srv := &Server{
  config:  cfg,
  store:   store,
  clients: integrations.NewClientsWithVendorPolicy(
   nil,
   cfg.GoogleMapsAPIKey,
```

Then add AFTER the `clients` initialization block (after the closing `),`):

```go
 srv.orchestrator = NewRefreshOrchestrator(store, srv.clients)
```

**Verify**: `go build ./backend/internal/app` compiles.

---

## STEP 3: Update handler delegation in `server.go`

### Step 3a: `handleCreateApartment` (line 262)

Find:

```go
 s.refreshInBackground(id, []models.RefreshDomain{
```

Replace with:

```go
 s.orchestrator.RefreshInBackground(id, []models.RefreshDomain{
```

### Step 3b: `handleUpdateApartment` (line 334)

Find:

```go
 s.refreshInBackground(apartment.ID, []models.RefreshDomain{
```

Replace with:

```go
 s.orchestrator.RefreshInBackground(apartment.ID, []models.RefreshDomain{
```

### Step 3c: `handleRefreshApartment` (line 517)

Find:

```go
 s.refreshInBackground(apartment.ID, req.Domains)
```

Replace with:

```go
 s.orchestrator.RefreshInBackground(apartment.ID, req.Domains)
```

### Step 3d: `handleRefreshBatch` — the goroutine loop (line 572)

Find:

```go
  s.refreshInBackground(id, req.Domains)
```

Replace with:

```go
  s.orchestrator.RefreshInBackground(id, req.Domains)
```

### Step 3e: `handlePutScoring` (line 144)

Find:

```go
 if err := s.recomputeAll(r.Context(), previousPrefs, prefs); err != nil {
```

Replace with:

```go
 if err := s.orchestrator.RecomputeAll(r.Context(), previousPrefs, prefs); err != nil {
```

### Step 3f: `handleUpdateApartment` invalidation (line 317)

Find:

```go
  invalidateAddressDerivedData(apartment)
```

Replace with:

```go
  s.orchestrator.InvalidateAddressDerivedData(apartment)
```

**Export the function**: In `orchestrator.go`, rename `invalidateAddressDerivedData` → `InvalidateAddressDerivedData` (capital I). Also rename `invalidateForPreferenceChanges` → `InvalidateForPreferenceChanges` (capital I), since it's called from `RecomputeAll` which is now exported.

**Verify**: `go build ./backend/internal/app` compiles.

---

## STEP 4: Clean up `server.go`

### Step 4a: Delete moved functions

**Remove** these from `server.go`:

- `func (s *Server) refreshInBackground(...)` — the entire function body (lines 382-475)
- `func (s *Server) setRefreshFailed(...)` (lines 479-489)
- `func (s *Server) refreshApartment(...)` (lines 576-589) — DELETED, not moved
- `func (s *Server) recomputeAll(...)` (lines 592-604)
- `func invalidateAddressDerivedData(...)` (lines 608-629)
- `func invalidateForPreferenceChanges(...)` (lines 631-646)

### Step 4b: Remove unused imports

Check if `time` is still needed in `server.go`:

```bash
grep -n '"time"' backend/internal/app/server.go
```

If `time` is only used in the moved functions (it is — `withLogging` and `logEvent` use it), keep it (they're still in `server.go`).

The `context` import is still needed by handlers.

### Step 4c: Verify `Server` no longer references moved items

```bash
grep -n "refreshInBackground\|recomputeAll\|refreshApartment\|setRefreshFailed\|invalidateAddressDerivedData\|invalidateForPreferenceChanges" backend/internal/app/server.go
```

Should return empty (or only comments).

**Verify**: `go build ./backend/internal/app` compiles with zero errors.

---

## STEP 5: Update `server_test.go`

**File**: `backend/internal/app/server_test.go`

### Step 5a: Update invalidation test references

The tests `TestDisplayRadiusChangeDoesNotChangeLocationFit` and `TestAddressAndCommuteChangesInvalidateTargetedCaches` call package-level invalidation functions directly.

Find these calls:

```go
 invalidateAddressDerivedData(apartment)
```

```go
 invalidateForPreferenceChanges(apartment, ...)
```

They are PACKAGE-LEVEL calls (no receiver). After the refactor, the functions in `orchestrator.go` are also package-level (same package). So they should still compile. But if they were renamed to `InvalidateAddressDerivedData` / `InvalidateForPreferenceChanges` (exported), update the test references too.

If the tests need an orchestrator instance to call invalidation methods (depends on whether you made them methods or kept them package-level), create one:

```go
 o := NewRefreshOrchestrator(store, clients)
 o.InvalidateAddressDerivedData(apartment)
```

### Step 5b: Verify all existing tests pass

```bash
go test ./backend/internal/app/... -count=1
```

---

## STEP 6: Add orchestrator tests (optional but recommended)

**File**: NEW — `backend/internal/app/orchestrator_test.go`

Minimum test:

```go
func TestRecomputeAll(t *testing.T) {
 store, err := data.Open(":memory:")
 if err != nil {
  t.Fatal(err)
 }
 defer store.Close()

 // Insert a test apartment via store...
 o := NewRefreshOrchestrator(store, nil)
 prefs := models.DefaultScoring()
 err = o.RecomputeAll(context.Background(), prefs, prefs)
 // Assert: no error, apartment scores recomputed
}
```

**Verify**: `go test ./backend/internal/app/... -run TestRecomputeAll` passes.

---

## STEP 7: Final verification

```bash
go build ./...
go vet ./...
go test ./...
```

All must pass.
