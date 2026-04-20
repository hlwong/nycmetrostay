## 1. Verify no consumers of /refresh-batch

- [ ] 1.1 Confirm frontend/api.ts does not call `/api/apartments/refresh-batch`
- [ ] 1.2 Search repo for any references to `refresh-batch` in tests, scripts, or docs

## 2. Remove duplicate route

- [ ] 2.1 Delete line 39 from `backend/internal/app/server.go`: `mux.HandleFunc("POST /api/apartments/refresh-batch", srv.handleRefreshBatch)`
- [ ] 2.2 Verify remaining route registrations are sequential and no gaps remain

## 3. Verify build and tests pass

- [ ] 3.1 Run `go build ./...` in backend directory
- [ ] 3.2 Run `go test ./...` in backend directory
- [ ] 3.3 Confirm frontend tests still pass (`npm test -- --run` in frontend/)
