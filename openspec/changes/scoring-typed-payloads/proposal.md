## Why

The scoring module (`scoring.Apply`) parses 5 JSON payload strings on every call — `VendorPayloadJSON`, `CommutePayloadJSON`, `SubwayScoringPayloadJSON`, `POIScoringPayloadJSON`, and `POIDisplayPayloadJSON`. Each `Apply` call unmarshals them into typed structs that already exist in `models.go` (`VendorResult`, `CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, `POIDisplayResult`). This is ~70 lines of JSON parsing living inside the scoring module, making it depend on the wire format. The data layer (`scanApartment`) already parses `VendorPayloadJSON` into `VendorSuggestion` — the same pattern should apply to all payloads.

This reduces the scoring module to what it claims to be: a pure scoring engine that reads typed fields and computes scores. The JSON-to-struct hop happens once at DB read time, not on every scoring recompute.

## What Changes

- Add 4 typed result fields to `models.Apartment`: `CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, `POIDisplayResult` (with appropriate JSON tags for wire serialization)
- Move payload parsing from `scoring.go` into `data/store.go`'s `scanApartment`
- `scoring.Apply` reads the typed fields directly instead of parsing JSON strings
- Remove `parseVendor`, `parseCommute`, `parseSubwayScoring`, `parsePOIScoring`, `parsePOIDisplay` from `scoring.go`
- Remove `scoringPayloadOrLegacy` and `firstNonEmptyJSON` helpers — the legacy fallback moves to `scanApartment`
- Update scoring tests to construct typed structs instead of JSON strings
- `ComputedBreakdown` population in `Apply` reads from typed fields (no behavior change)

## Capabilities

### New Capabilities

None — this is a pure internal refactor. No new observable behavior.

### Modified Capabilities

None — no spec-level requirement changes. Scoring behavior, confidence tracking, and legacy payload fallback remain identical. Only the _location_ of JSON parsing moves.

## Impact

- **models/models.go**: add 4 typed result fields to `Apartment` struct
- **data/store.go**: extend `scanApartment` to parse payload JSON into the new typed fields
- **app/server.go**: `invalidateAddressDerivedData` and `invalidateForPreferenceChanges` must zero typed fields alongside JSON payloads when invalidating
- **integrations/providers.go**: `RefreshApartment` must set typed fields when writing fresh payload JSON, and zero typed fields when clearing on coordinate change
- **scoring/scoring.go**: remove JSON parsing helpers, read typed fields from `apartment.*Result` instead
- **scoring/scoring_test.go**: update tests to populate typed fields instead of JSON strings
- No API change, no database migration, no frontend changes
