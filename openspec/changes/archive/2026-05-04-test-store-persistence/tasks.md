## 1. Test scaffolding and helpers

- [x] 1.1 Create `backend/internal/data/store_test.go` with package declaration and imports
- [x] 1.2 Implement `newTestStore(t)` helper that opens a Store in `t.TempDir()`
- [x] 1.3 Implement `seedFullApartment()` helper returning a fully-populated Apartment
- [x] 1.4 Implement `seedMinimalApartment()` helper returning a bare-bones Apartment
- [x] 1.5 Implement `mustJSON(v)` helper for test payload serialization

## 2. Open and migration tests

- [x] 2.1 Test `Open` creates both `apartments` and `preferences` tables (spec: Store.Open creates tables)
- [x] 2.2 Test `Open` seeds default preferences when table is empty (spec: Store.Open seeds defaults)
- [x] 2.3 Test `Open` skips seeding when preferences already exist (spec: Store.Open preserves existing)

## 3. Preferences CRUD tests

- [x] 3.1 Test `SavePreferences` + `GetPreferences` round-trip all 18 fields (spec: Preferences round-trip)
- [x] 3.2 Test `LaundryInUnitPreferred` boolean round-trips correctly for both true and false (spec: LaundryInUnitPreferred round-trips)
- [x] 3.3 Test preferences upsert — second `SavePreferences` overwrites first (spec: Upsert modifies existing)

## 4. Apartment CRUD tests

- [x] 4.1 Test `CreateApartment` returns a positive ID that matches after `GetApartment` (spec: Create returns correct ID)
- [x] 4.2 Test full apartment round-trip: Create → Get → all fields match (spec: Create with full data)
- [x] 4.3 Test `SaveApartment` updates fields while preserving unchanged fields (spec: Save updates only specified)
- [x] 4.4 Test `ListApartments` returns all created apartments (spec: List returns all)
- [x] 4.5 Test `ListApartments` returns apartments in `id DESC` order (spec: List ordering)

## 5. Apartment defaults tests

- [x] 5.1 Test empty `WorkflowStatus` defaults to `"new"` (spec: Empty WorkflowStatus defaults)
- [x] 5.2 Test empty feature fields (`Elevator`, `Laundry`, `Doorman`, `LiveInSuper`, `Dishwasher`) default to `"unknown"` (spec: Empty features default)

## 6. JSON field round-trip tests

- [x] 6.1 Test `PositiveTags` and `WarningTags` round-trip as matching string arrays (spec: Tags round-trip)
- [x] 6.2 Test empty tag slices round-trip as empty arrays `[]`, not `nil` (spec: Empty tags)
- [x] 6.3 Test `VendorPayloadJSON` with valid JSON round-trips to populated `VendorSuggestion` (spec: Vendor payload round-trip)
- [x] 6.4 Test empty `VendorPayloadJSON` leaves `VendorSuggestion` as `nil` (spec: Empty vendor payload)

## 7. Null timestamp tests

- [x] 7.1 Test set timestamps (`GeocodedAt`, `CommuteRefreshedAt`) round-trip with matching values (spec: Set timestamps)
- [x] 7.2 Test nil timestamps (`VendorRefreshedAt`) remain `nil` after round-trip (spec: Nil timestamps)
- [x] 7.3 Test timestamps are stored in RFC3339 format in the database (spec: RFC3339 format)

## 8. scanApartment edge case tests

- [x] 8.1 Test all ratings=0 with non-zero `review_adjustment` → `ReviewAdjustment` is `nil` (spec: All zero ratings)
- [x] 8.2 Test non-zero rating with `review_adjustment=0` → `ReviewAdjustment` is `*int(0)` (spec: Non-zero rating with zero adjustment)
- [x] 8.3 Test empty-string `VendorPayloadJSON` → `VendorSuggestion` is `nil` (spec: Empty vendor payload scan)

## 9. Pure helper function tests

- [x] 9.1 Test `ParseID("42")` returns `(42, nil)` (spec: Valid numeric string)
- [x] 9.2 Test `ParseID("abc")` returns `(0, error)` (spec: Non-numeric string)
- [x] 9.3 Test `ParseID("")` returns `(0, error)` (spec: Empty string)

## 10. Verification

- [x] 10.1 Run `go test ./internal/data/ -v` and verify all tests pass
- [x] 10.2 Run `go test ./internal/data/ -race` to check for data races
- [x] 10.3 Run `go test ./... -v` to verify no regressions in existing tests
