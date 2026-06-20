# Implementation Guide: server-orchestrator-split

**Goal**: Extract refresh lifecycle logic from `server.go` into `RefreshOrchestrator` in a new `orchestrator.go` file. `Server` composes the orchestrator; handlers delegate refresh calls to it.

**Key design decision**: All moved functions live in the same `app` package. Package-level functions (`invalidateAddressDerivedData`, `invalidateForPreferenceChanges`) move as-is (no receiver needed — they only modify apartment fields). Methods (`refreshInBackground`, `recomputeAll`, `setRefreshFailed`) become methods on `RefreshOrchestrator` since they need `store`/`clients`. `writeJSONLog`/`logEvent` stay in `server.go` — same-package access works.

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

Copy the entire function from `server.go` (lines 592-604).

Change receiver: `(s *Server)` → `(o *RefreshOrchestrator)`.
Replace `s.store` → `o.store`.
Export it: `func (o *RefreshOrchestrator) RecomputeAll(ctx context.Context, previousPrefs, prefs models.Scoring) error`

**Inside `RecomputeAll`**, update the internal call at line ~599. Find:

```go
 invalidateForPreferenceChanges(&apartment, previousPrefs, prefs)
```

Change to (capital I — matching the exported name in Step 1e):

```go
 InvalidateForPreferenceChanges(&apartment, previousPrefs, prefs)
```

### Step 1e: Move invalidation functions — as PACKAGE-LEVEL, EXPORTED

Copy `invalidateAddressDerivedData` (lines 608-629) and `invalidateForPreferenceChanges` (lines 631-646) from `server.go` into `orchestrator.go`.

**Rename to exported**: `invalidateAddressDerivedData` → `InvalidateAddressDerivedData`, `invalidateForPreferenceChanges` → `InvalidateForPreferenceChanges`.

These stay as PACKAGE-LEVEL functions — no receiver. They only modify `*models.Apartment` fields and don't need `store` or `clients`.

### Step 1f: Handle `refreshApartment` (lines 576-589)

This function has ZERO callers. **Delete it** — do NOT move it to `orchestrator.go`.

### Step 1g: Handle `writeJSONLog` and `logEvent`

These are package-level in `server.go` (lines 789-810 and 900-910). **Do NOT move them** — leave them in `server.go`. `orchestrator.go` can call them directly because both files are in the same `app` package.

**Verify**: `go build ./backend/internal/app` compiles.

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

Add after `clients`:

```go
 orchestrator *RefreshOrchestrator
```

### Step 2b: Construct orchestrator in `NewServer` (around lines 37-48)

Find these lines:

```go
 srv := &Server{
  config: cfg,
  store:  store,
  clients: integrations.NewClientsWithVendorPolicy(
   nil,
   cfg.GoogleMapsAPIKey,
   ...
  ),
 }
```

Change to include `orchestrator`:

```go
 srv := &Server{
  config:  cfg,
  store:   store,
  clients: integrations.NewClientsWithVendorPolicy(
   nil,
   cfg.GoogleMapsAPIKey,
   ...
  ),
 }
 srv.orchestrator = NewRefreshOrchestrator(store, srv.clients)
```

**Note**: Set `orchestrator` after struct literal construction because `srv.clients` must be set first for `NewRefreshOrchestrator(store, srv.clients)`.

### Step 2c: Update `newTestServer` in `server_test.go`

Find the `newTestServer` function. Add `orchestrator` to the `Server` struct literal:

```go
 return &Server{
  config:       Config{FrontendOrigin: "http://localhost:5173"},
  store:        store,
  clients:      integrations.NewClients(nil, "", "", "", baseURLs...),
  orchestrator: NewRefreshOrchestrator(store, clients),  // ADD THIS LINE
 }
```

**Verify**: `go build ./backend/internal/app` compiles.

---

## STEP 3: Update handler delegation in `server.go`

### Step 3a: `handleCreateApartment` (line 262)

Find: `s.refreshInBackground(id, ...` → Replace: `s.orchestrator.RefreshInBackground(id, ...`

### Step 3b: `handleUpdateApartment` (line 334)

Find: `s.refreshInBackground(apartment.ID, ...` → Replace: `s.orchestrator.RefreshInBackground(apartment.ID, ...`

### Step 3c: `handleRefreshApartment` (line 517)

Find: `s.refreshInBackground(apartment.ID, req.Domains)` → Replace: `s.orchestrator.RefreshInBackground(apartment.ID, req.Domains)`

### Step 3d: `handleRefreshBatch` loop (line 572)

Find: `s.refreshInBackground(id, req.Domains)` → Replace: `s.orchestrator.RefreshInBackground(id, req.Domains)`

### Step 3e: `handlePutScoring` (line 144)

Find: `s.recomputeAll(r.Context(), previousPrefs, prefs)` → Replace: `s.orchestrator.RecomputeAll(r.Context(), previousPrefs, prefs)`

### Step 3f: `handleUpdateApartment` invalidation (line 317)

Find: `invalidateAddressDerivedData(apartment)` → Replace: `InvalidateAddressDerivedData(apartment)`

**Note**: `InvalidateAddressDerivedData` is a package-level exported function in `orchestrator.go`. Since both files are in the `app` package, you call it directly by name (no `s.orchestrator.` prefix). Same-package access.

**Verify**: `go build ./backend/internal/app` compiles.

---

## STEP 4: Clean up `server.go`

### Step 4a: Delete moved functions

**Remove** these from `server.go`:

- `func (s *Server) refreshInBackground(...)` — lines 382-475
- `func (s *Server) setRefreshFailed(...)` — lines 479-489
- `func (s *Server) refreshApartment(...)` — lines 576-589 (deleted, not moved)
- `func (s *Server) recomputeAll(...)` — lines 592-604
- `func invalidateAddressDerivedData(...)` — lines 608-629
- `func invalidateForPreferenceChanges(...)` — lines 631-646

### Step 4b: Imports are fine

No imports need removal — `time`, `context`, `fmt` are still used by handlers and middleware in `server.go`.

### Step 4c: Verify no leftover references

```bash
grep -n "refreshInBackground\|recomputeAll\|refreshApartment\|setRefreshFailed\|invalidateAddressDerivedData\|invalidateForPreferenceChanges" backend/internal/app/server.go
```

Should return empty (or only comments).

---

## STEP 5: Update `server_test.go`

**File**: `backend/internal/app/server_test.go`

### Step 5a: Rename invalidation test calls

There are 3 call sites in the tests that reference the old unexported names:

| Line | Old call                                                          | New call                                                          |
| ---- | ----------------------------------------------------------------- | ----------------------------------------------------------------- |
| 265  | `invalidateForPreferenceChanges(apartment, prefs, next)`          | `InvalidateForPreferenceChanges(apartment, prefs, next)`          |
| 309  | `invalidateAddressDerivedData(apartment)`                         | `InvalidateAddressDerivedData(apartment)`                         |
| 327  | `invalidateForPreferenceChanges(apartment, basePrefs, nextPrefs)` | `InvalidateForPreferenceChanges(apartment, basePrefs, nextPrefs)` |

No orchestrator instance needed — these are package-level calls, same package.

### Step 5b: Verify all existing tests pass

```bash
go test ./backend/internal/app/... -count=1
```

---

## STEP 6: Add orchestrator tests (optional)

**File**: NEW — `backend/internal/app/orchestrator_test.go`

```go
func TestRecomputeAll(t *testing.T) {
 store, err := data.Open(":memory:")
 if err != nil {
  t.Fatal(err)
 }
 defer store.Close()

 // Insert test data, create orchestrator, call RecomputeAll
 o := NewRefreshOrchestrator(store, nil)
 prefs := models.DefaultScoring()
 err = o.RecomputeAll(context.Background(), prefs, prefs)
 // Assert no error
}
```

---

## STEP 7: Final verification

```bash
go build ./...
go vet ./...
go test ./...
```

All must pass.
