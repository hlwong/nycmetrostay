## 1. Test scaffolding

- [x] 1.1 Create `backend/internal/integrations/providers_test.go` with package declaration and imports
- [x] 1.2 Implement `assertInRange(t, name, val, min, max)` helper for range-based assertions
- [x] 1.3 Implement `assertEqual[T comparable](t, name, want, got)` helper

## 2. haversineMinutes tests

- [x] 2.1 Test zero distance (same point) returns 0 minutes
- [x] 2.2 Test ~1 mile distance returns 18-22 minutes (Brooklyn to Manhattan)
- [x] 2.3 Test Central Park to Statue of Liberty returns 95-105 minutes
- [x] 2.4 Test ~10 mile distance returns 180-220 minutes
- [x] 2.5 Test negative coordinates (Southern Hemisphere) returns positive minutes

## 3. classifyPOI tests

- [x] 3.1 Test supermarket → "grocery"
- [x] 3.2 Test grocery → "grocery"
- [x] 3.3 Test convenience → "bodega"
- [x] 3.4 Test pharmacy → "pharmacy"
- [x] 3.5 Test restaurant → "restaurant"
- [x] 3.6 Test cafe → "restaurant"
- [x] 3.7 Test fast_food → "restaurant"
- [x] 3.8 Test bar → "restaurant"
- [x] 3.9 Test fitness_centre → "gym"
- [x] 3.10 Test sports_centre → "gym"
- [x] 3.11 Test gym → "gym"
- [x] 3.12 Test tennis → "tennis"
- [x] 3.13 Test library → "library"
- [x] 3.14 Test aerodrome → "airport"
- [x] 3.15 Test museum → "museum"
- [x] 3.16 Test books → "bookstore"
- [x] 3.17 Test uncategorized shop (clothing) → "shopping"
- [x] 3.18 Test empty tags → ""

## 4. routeTopCandidatesWith tests

- [x] 4.1 Test all candidates route successfully — returns sorted by time
- [x] 4.2 Test some candidates fail routing — skips failed, returns rest
- [x] 4.3 Test all candidates fail routing — returns error
- [x] 4.4 Test fewer candidates than limit — returns all (no panic)

## 5. parseLines tests

- [x] 5.1 Test comma-separated → sorted unique slice
- [x] 5.2 Test semicolon-separated → sorted unique slice
- [x] 5.3 Test mixed delimiters (comma, space, semicolon, slash) → sorted unique slice
- [x] 5.4 Test whitespace-only input → empty slice

## 6. nextWeekdayArrival tests

- [x] 6.1 Test returned time is on a weekday (Mon-Fri)
- [x] 6.2 Test returned time has correct hour and minute
- [x] 6.3 Test Saturday input → returns Monday

## 7. coordinatesChanged tests

- [x] 7.1 Test identical coordinates → false
- [x] 7.2 Test difference exactly at epsilon (0.00001) → false
- [x] 7.3 Test difference above epsilon (0.00002) → true

## 8. Verification

- [x] 8.1 Run `go test ./internal/integrations/ -v` and verify all tests pass
- [x] 8.2 Run `go test ./... -v` to verify no regressions in existing tests
