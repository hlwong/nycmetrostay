## 1. Model changes

- [ ] 1.1 Add `CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, `POIDisplayResult` fields to `models.Apartment` with `json:"-"` tags

## 2. Data layer — parse payloads in scanApartment

- [ ] 2.1 Add JSON unmarshal calls in `scanApartment` for `CommutePayloadJSON` → `apartment.CommuteResult`, `SubwayScoringPayloadJSON` → `apartment.SubwayScoringResult`, `POIScoringPayloadJSON` → `apartment.POIScoringResult`, `POIDisplayPayloadJSON` → `apartment.POIDisplayResult`
- [ ] 2.2 Implement legacy payload fallback in `scanApartment`: resolve `SubwayScoringResult` from dedicated `SubwayScoringPayloadJSON` or legacy `SubwayPayloadJSON`; resolve `POIScoringResult` from dedicated `POIScoringPayloadJSON` or legacy `POIPayloadJSON`; resolve `POIDisplayResult` from dedicated `POIDisplayPayloadJSON` or legacy `POIPayloadJSON`

## 3. Scoring module — read typed fields

- [ ] 3.1 Update `scoring.Apply` to read `apartment.CommuteResult`, `apartment.SubwayScoringResult`, `apartment.POIScoringResult`, `apartment.POIDisplayResult` directly instead of parsing JSON
- [ ] 3.2 Remove `parseVendor`, `parseCommute`, `parseSubwayScoring`, `parsePOIScoring`, `parsePOIDisplay` functions from `scoring.go`
- [ ] 3.3 Remove `scoringPayloadOrLegacy` and `firstNonEmptyJSON` helpers from `scoring.go`
- [ ] 3.4 Remove unused `encoding/json` import from `scoring.go` (verify no other JSON usage remains)

## 4. Tests

- [ ] 4.1 Rewrite `scoring_test.go` to populate typed result fields (`apartment.CommuteResult`, etc.) instead of setting JSON payload strings
- [ ] 4.2 Ensure all existing test assertions still pass with identical values (verifies zero behavior change)

## 5. Verification

- [ ] 5.1 `go build ./...` — clean compilation
- [ ] 5.2 `go test ./...` — all tests pass
- [ ] 5.3 `go vet ./...` — no warnings
