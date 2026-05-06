## 1. Backend: Rename SQL Table

*Most Go model, handler, and route renames are already complete. Only the SQLite table name remains.*

- [x] 1.1 Rename SQL table `preferences` → `scoring` in `internal/data/store.go`
  - `create table if not exists preferences` → `create table if not exists scoring`
  - `select count(*) from preferences` → `select count(*) from scoring`
  - `insert into preferences` → `insert into scoring`
  - `from preferences where id = 1` → `from scoring where id = 1`
- [x] 1.2 Run `go build ./...` — zero errors
- [x] 1.3 Run `go test ./...` — all tests pass

## 2. Frontend: Update Spec

*TypeScript types and client functions are already renamed. Only the spec needs updating.*

- [x] 2.1 Update `openspec/specs/frontend-api-layer/spec.md`: replace all `preferences`-prefixed function names and `/api/preferences` endpoint paths with `scoring`-prefixed equivalents
  - `loadFallbackPreferences` → `loadFallbackScoring` (or remove since `scoring-config-panel` supersedes it)
  - `persistFallbackPreferences` → `persistFallbackScoring`
  - `loadPreferences` → `loadScoring`
  - `savePreferences` → `saveScoring`
  - `defaultPreferences` → `defaultScoring`
  - `/api/preferences` → `/api/scoring`
- [x] 2.2 Run `tsc --noEmit` — zero errors

## 3. Verification

- [x] 3.1 Run `go build ./...` — zero errors
- [x] 3.2 Run `go vet ./...` — zero warnings
- [x] 3.3 Run `go test ./...` — all tests pass
- [x] 3.4 Run `gofmt -l` — zero unformatted files
- [x] 3.5 Run `tsc --noEmit` in frontend-v2 — zero errors
- [x] 3.6 Run `biome check --write` in frontend-v2 — zero lint warnings (pre-existing shadcn errors, not from this change)
- [x] 3.7 Run `openspec validate --all` — all items pass
