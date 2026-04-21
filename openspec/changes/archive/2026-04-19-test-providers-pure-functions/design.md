## Context

`backend/internal/integrations/providers.go` (645 lines) is the external integration layer. It's 50% HTTP-dependent functions (geocoding, commute, Overpass, routing) and 50% pure functions (distance calculation, POI classification, candidate routing, line parsing). Only 1 test exists (`TestRouteTopCandidatesWithSelectsBestRoutedCandidate`) covering a small subset of the routing logic.

The pure functions contain the scoring domain logic — they determine what categories POIs fall into, how far away they are, and which subway lines are nearby. A bug here silently corrupts every apartment's score.

This is a personal-use application. The testing strategy should prioritize high-signal, low-maintenance tests.

## Goals / Non-Goals

**Goals:**
- Test all pure functions with ~30 unit tests
- Zero mocks, zero httptest servers, zero external dependencies
- Tests that catch bugs affecting scoring correctness
- Tests that won't need maintenance when external API response formats change

**Non-Goals:**
- HTTP-dependent function tests (fetchRentCast, geocode, commute, overpass, routeWalkingMinutes)
- Integration tests against real external APIs
- Mock server setup for testing response parsing

## Decisions

### Decision 1: Pure unit tests only, no httptest
All tests are function calls with assertions. No `httptest.NewServer`, no fake responses.

**Rationale:** For a personal app, mock maintenance is the enemy. Every time an external API changes its response format, a mock test breaks. Pure function tests never break from external changes. The HTTP functions are mostly transport + parsing — if they break, you'll notice because the app breaks.

### Decision 2: haversineMinutes tested with known reference distances
Test against known NYC landmarks (Central Park to Statue of Liberty, etc.) rather than exact expected values.

**Rationale:** The function uses `math.Round` on `(km / 4.8) * 60`. Small floating-point variations across Go versions or platforms could make exact assertions brittle. Range assertions (95-105 minutes) are robust.

### Decision 3: classifyPOI tested with exhaustive tag combinations
Every branch in the `classifyPOI` switch statement gets at least one test case.

**Rationale:** This is a classification function with 10+ categories. Missing a case means a POI silently disappears from scoring. Exhaustive coverage is justified.

### Decision 4: routeTopCandidatesWith tested with a mock route function
The existing test already uses an inline route function. Extend this pattern for additional cases.

**Rationale:** The function signature `routeTopCandidatesWith(candidates, limit, route func) (...)` was designed for testability. The inline route function is the idiomatic Go approach — no httptest needed.

### Decision 5: nextWeekdayArrival tested by controlling time
Since `nextWeekdayArrival` calls `time.Now()`, tests need a way to control the current time.

**Rationale:** This is the one function that depends on `time.Now()`. Options:
- **Inject a time function** — changes production code (not desired)
- **Use a fixed test date** — not possible since `time.Now()` is internal
- **Skip exact time assertions** — test the logic by checking the weekday, not the exact date

Decision: The function always adds 24 hours first, then skips weekends. We can test the weekday logic by noting that `time.Now().Add(24h)` will land on some weekday, and the function will return that weekday at the specified hour. Exact date assertions are fragile. Instead, we test that the returned time is on a weekday with the correct hour/minute.

Actually — re-reading the code, `nextWeekdayArrival` is only used for commute calculation. The exact date doesn't matter for scoring correctness, only the weekday and hour. Tests can verify the hour/minute and that the weekday is Mon-Fri.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| `nextWeekdayArrival` depends on `time.Now()` — tests are non-deterministic | Test the weekday/hour/minute properties, not exact dates. The function always produces a weekday at the requested time. |
| haversineMinutes floating-point precision varies across platforms | Use range assertions (e.g., 18-22 min) instead of exact values |
| classifyPOI has many branches — easy to miss a test case | Enumerate every case in the spec; each maps to one test |
| Existing test in providers_test.go uses `candidate` type — should be shared | The `candidate` type is unexported but testable within the same package. Tests live in the same file/package |
