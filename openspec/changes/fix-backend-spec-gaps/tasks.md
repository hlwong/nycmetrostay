# Tasks: Fix Backend Spec Gaps

## 1. Review input validation

- [x] 1.1 Add 1–5 range validation for each rating field in
  `handleReviewApartment` (server.go)
- [x] 1.2 Return 400 Bad Request with field-specific error message when
  validation fails
- [x] 1.3 Add unit test for valid ratings, zero (cleared), out-of-range,
  and negative values

## 2. Recompute scoring on read

- [x] 2.1 Call `scoring.Apply()` in `handleGetApartment` before returning
  the apartment
- [x] 2.2 Call `scoring.Apply()` in `handleListApartments` before
  returning the list
- [x] 2.3 Verify `scoring.Apply()` is idempotent (calling twice produces
  same result)
- [x] 2.4 Add server test confirming scores reflect current preferences
  on read

## 3. POI classification: add "park" category

- [x] 3.1 Add `leisure == "park"` → `"park"` case to `classifyPOI()` in
  providers.go
- [x] 3.2 Replace deprecated `strings.Title()` with manual title casing

## 4. Batch refresh: align empty domains and error messages

- [x] 4.1 Default empty `domains` slice to ALL domains in
  `handleRefreshBatch` (matching single-refresh)
- [x] 4.2 Track per-domain errors during refresh and include failed
  domain names in the error message
- [x] 4.3 Add server test for empty domains default behavior

## 5. WithinTenMinSubway documentation

- [x] 5.1 Add clarifying comment in scoring.go explaining
  `WithinTenMinSubway` is display-only

## 6. Verify and test

- [x] 6.1 Run `go test ./...` — all tests pass
- [x] 6.2 Run `go vet ./...` — no issues
- [x] 6.3 Run `gofmt -d backend/` — no formatting differences
