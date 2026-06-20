## 1. Model changes

- [ ] 1.1 Add `CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, `POIDisplayResult` fields to `models.Apartment` with `json:"-"` tags

## 2. Data layer — parse payloads in scanApartment

- [ ] 2.1 Add JSON unmarshal calls in `scanApartment` for `CommutePayloadJSON` → `apartment.CommuteResult`, `SubwayScoringPayloadJSON` → `apartment.SubwayScoringResult`, `POIScoringPayloadJSON` → `apartment.POIScoringResult`, `POIDisplayPayloadJSON` → `apartment.POIDisplayResult`. Follow existing `VendorSuggestion` pattern: check non-empty, unmarshal, ignore parse errors. Initialize nil maps for `POIScoringResult.NearestMinutes`, `POIDisplayResult.Counts`, `POIDisplayResult.NearestMinutes` to empty maps to match current `parsePOI*` behavior
- [ ] 2.2 Implement legacy payload fallback in `scanApartment`: resolve `SubwayScoringResult` from dedicated `SubwayScoringPayloadJSON` or legacy `SubwayPayloadJSON`; resolve `POIScoringResult` from dedicated `POIScoringPayloadJSON` or legacy `POIPayloadJSON`; resolve `POIDisplayResult` from dedicated `POIDisplayPayloadJSON` or legacy `POIPayloadJSON`. Note: `POIPayloadJSON` serves as fallback for both scoring and display — each resolution must be independent
- [ ] 2.3 Add data-layer test in `store_test.go` verifying `scanApartment` resolves `SubwayScoringResult` and `POIScoringResult` from dedicated payloads before legacy fallback (migrates coverage from the removed `scoring_test.go` legacy-fallback tests)

## 3. Server — zero typed fields alongside JSON invalidation

- [ ] 3.1 In `invalidateAddressDerivedData`: zero all new typed fields (`CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, `POIDisplayResult`) alongside their JSON payload counterparts when address changes
- [ ] 3.2 In `invalidateForPreferenceChanges`: zero `CommuteResult` when `CommutePayloadJSON` is cleared on commute preference change. (POI display context stale marking is unchanged — only `POIPayloadJSON` is cleared here)

## 4. Providers — update typed fields alongside JSON writes

- [ ] 4.1 In `providers.RefreshApartment`: set `apartment.CommuteResult = commute` when commute payload is written successfully
- [ ] 4.2 In `providers.RefreshApartment`: set `apartment.SubwayScoringResult = subway` when subway scoring payload is written successfully
- [ ] 4.3 In `providers.RefreshApartment`: set `apartment.POIScoringResult = scoringPOI` and `apartment.POIDisplayResult = displayPOI` when POI payloads are written successfully
- [ ] 4.4 In `providers.RefreshApartment`: zero typed fields when coordinate change triggers payload clearing (alongside existing JSON clears at lines ~253-263)

## 5. Scoring module — read typed fields

- [ ] 5.1 Update `scoring.Apply` to read `apartment.VendorSuggestion`, `apartment.CommuteResult`, `apartment.SubwayScoringResult`, `apartment.POIScoringResult`, `apartment.POIDisplayResult` directly instead of parsing JSON. Handle nil `VendorSuggestion` by passing a zero-value `VendorResult` to `confidence()`
- [ ] 5.2 Remove `parseVendor`, `parseCommute`, `parseSubwayScoring`, `parsePOIScoring`, `parsePOIDisplay` functions from `scoring.go`
- [ ] 5.3 Remove `scoringPayloadOrLegacy` and `firstNonEmptyJSON` helpers from `scoring.go`
- [ ] 5.4 Remove unused `encoding/json` import from `scoring.go` (verify no other JSON usage remains beyond `SummaryLines` helper — if so, keep import)

## 6. Tests

- [ ] 6.1 Rewrite `scoring_test.go` to populate typed result fields (`apartment.CommuteResult`, etc.) instead of setting JSON payload strings
- [ ] 6.2 Ensure all existing test assertions still pass with identical values (verifies zero behavior change)

## 7. Verification

- [ ] 7.1 `go build ./...` — clean compilation
- [ ] 7.2 `go test ./...` — all tests pass
- [ ] 7.3 `go vet ./...` — no warnings
