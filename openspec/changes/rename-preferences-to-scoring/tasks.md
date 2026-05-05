## 1. Backend: Rename Go Model and Handlers

- [ ] 1.1 Rename `Preferences` struct → `Scoring` in `internal/models/models.go`
- [ ] 1.2 Rename `DefaultPreferences()` → `DefaultScoring()` in `internal/models/models.go`
- [ ] 1.3 Rename `handleGetPreferences` → `handleGetScoring`, `handlePutPreferences` → `handlePutScoring` in `internal/app/server.go`
- [ ] 1.4 Update route registrations: `/api/preferences` → `/api/scoring` in `internal/app/server.go`
- [ ] 1.5 Update all references in `internal/data/store.go` and `internal/data/store_test.go`
- [ ] 1.6 Update all references in `internal/scoring/scoring.go` and `internal/scoring/scoring_test.go`
- [ ] 1.7 Update all references in `internal/integrations/providers.go` and `internal/integrations/providers_test.go`
- [ ] 1.8 Update `internal/app/server_test.go`

## 2. Frontend: Rename TypeScript Types and Client Functions

- [ ] 2.1 Rename `interface Preferences` → `interface Scoring` in `src/types/backend.ts`
- [ ] 2.2 Rename `loadPreferences` → `loadScoring`, `savePreferences` → `saveScoring` in `src/api/client.ts`
- [ ] 2.3 Rename `loadPreferencesWithFallback` → `loadScoringWithFallback` in `src/api/client.ts`
- [ ] 2.4 Rename `getDefaultPreferences` → `getDefaultScoring` in `src/api/client.ts`
- [ ] 2.5 Update endpoint paths from `/api/preferences` to `/api/scoring` in `src/api/client.ts`
- [ ] 2.6 Update internal helper types (`APIEnvelope<Preferences>` → `APIEnvelope<Scoring>`)
- [ ] 2.7 Update return type fields (`preferences` → `scoring` in composite function return objects)

## 3. Spec Update

- [ ] 3.1 Update `frontend-api-layer` spec delta (already created in specs/frontend-api-layer/spec.md)

## 4. Verification

- [ ] 4.1 Run `go build ./...` — zero errors
- [ ] 4.2 Run `go vet ./...` — zero warnings
- [ ] 4.3 Run `go test ./...` — all tests pass
- [ ] 4.4 Run `gofmt -l` — zero unformatted files
- [ ] 4.5 Run `tsc --noEmit` in frontend-v2 — zero errors
- [ ] 4.6 Run `biome check --write` in frontend-v2 — zero lint warnings
- [ ] 4.7 Run `openspec validate --all` — all items pass
