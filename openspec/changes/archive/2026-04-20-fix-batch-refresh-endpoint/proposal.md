## Why

The `persist-review-ratings` change marked task 2.1 as complete: "Remove duplicate route `POST /api/apartments/refresh-batch` (line 39 of server.go)". However, the duplicate route at line 39 of `server.go` was never actually removed — both `POST /api/apartments/refresh` and `POST /api/apartments/refresh-batch` still exist. The frontend-v2 (`api.ts`) only calls `/api/apartments/refresh`, so the `/refresh-batch` route is dead code that creates API confusion risk.

## What Changes

- Remove the duplicate route handler registration at line 39 of `backend/internal/app/server.go`: `mux.HandleFunc("POST /api/apartments/refresh-batch", srv.handleRefreshBatch)`
- Keep `POST /api/apartments/refresh` (line 35) as the canonical batch refresh endpoint

## Capabilities

### Modified Capabilities
- No spec-level behavior changes. This is a code cleanup — no requirement deltas needed.

## Impact

- `backend/internal/app/server.go`: Remove one line (duplicate mux registration)
- No frontend-v2 impact — frontend-v2 already uses `/api/apartments/refresh`
- No API contract change — both routes pointed to the same handler, so behavior is identical
