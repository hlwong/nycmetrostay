## Why

The `/api/preferences` endpoint and its associated types (`Preferences`, `loadPreferences`, `savePreferences`) use a name that conflates scoring-engine configuration with UI preferences. During exploration of `wire-preferences-sync`, we discovered this caused the workspace filter hook to be incorrectly scoped for integration. Renaming to `/api/scoring` clarifies that this endpoint configures the `scoring.Apply()` engine — it stores the user's apartment search criteria (budget, bedrooms, importance weights, commute destination), not transient UI state.

## What Changes

- **Backend**: Rename endpoint `GET/PUT /api/preferences` → `GET/PUT /api/scoring`
- **Backend**: Rename Go model `Preferences` → `Scoring`, function `DefaultPreferences()` → `DefaultScoring()`, handlers `handleGetPreferences`/`handlePutPreferences` → `handleGetScoring`/`handlePutScoring`
- **Frontend**: Rename TypeScript type `interface Preferences` → `interface Scoring` in `src/types/backend.ts`
- **Frontend**: Rename client functions `loadPreferences` → `loadScoring`, `savePreferences` → `saveScoring`, `loadPreferencesWithFallback` → `loadScoringWithFallback`, `getDefaultPreferences` → `getDefaultScoring` in `src/api/client.ts`
- **Frontend**: Update all internal references to the renamed symbols

## Capabilities

### New Capabilities
<!-- None — pure rename, zero behavioral changes -->

### Modified Capabilities
- `frontend-api-layer`: Endpoint paths and function names in requirements updated from `preferences`-prefixed to `scoring`-prefixed

## Impact

- **Backend files**: `internal/models/models.go`, `internal/app/server.go`, `internal/app/server_test.go`, `internal/data/store.go`, `internal/data/store_test.go`, `internal/scoring/scoring.go`, `internal/scoring/scoring_test.go`, `internal/integrations/providers.go`
- **Frontend files**: `src/types/backend.ts`, `src/api/client.ts`
- **Spec files**: `openspec/specs/frontend-api-layer/spec.md` (endpoint paths and function names)
- **Dependencies**: None
- **Breaking**: Not flagged as breaking — the old endpoint is not consumed in production
