## Why

`backend/internal/integrations/providers.go` (645 lines) has only 1 test. The pure functions — `haversineMinutes`, `classifyPOI`, `routeTopCandidatesWith`, `parseLines`, `nextWeekdayArrival`, `coordinatesChanged` — contain the scoring domain logic that affects every apartment. A bug in distance calculation or POI classification silently corrupts all scores. These are testable without mocks, making them high-signal and low-maintenance.

## What Changes

- Add `backend/internal/integrations/providers_test.go` with ~30 tests for pure functions
- Tests use Go's built-in `testing` package — no mocks, no httptest, no external dependencies
- Tests cover: haversine distance, POI classification, candidate routing, line parsing, weekday calculation, coordinate drift detection
- No changes to production code

## Capabilities

### New Capabilities
- `providers-pure-functions`: Test requirements for distance calculation, POI classification, candidate routing, line parsing, weekday arrival calculation, and coordinate drift detection

### Modified Capabilities

<!-- None — no existing specs to modify -->

## Impact

- New file: `backend/internal/integrations/providers_test.go`
- No changes to production code
- Test runner: `go test ./internal/integrations/`
