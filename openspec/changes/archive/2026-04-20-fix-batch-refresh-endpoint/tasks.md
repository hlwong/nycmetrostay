## 1. Verify no consumers of /refresh-batch

- [x] 1.1 Confirm frontend-v2/api.ts does not call `/api/apartments/refresh-batch`
- [x] 1.2 Search repo for any references to `refresh-batch` in tests, scripts, or docs

## 2. Remove duplicate route

- [x] 2.1 Delete line 39 from `backend/internal/app/server.go`: `mux.HandleFunc("POST /api/apartments/refresh-batch", srv.handleRefreshBatch)`
- [x] 2.2 Verify remaining route registrations are sequential and no gaps remain

## 3. Verify build and tests pass

- [x] 3.1 Run `go build ./...` in backend directory
- [x] 3.2 Run `go test ./...` in backend directory
- [x] 3.3 Confirm frontend-v2 tests still pass (`npm test -- --run` in frontend-v2/)
