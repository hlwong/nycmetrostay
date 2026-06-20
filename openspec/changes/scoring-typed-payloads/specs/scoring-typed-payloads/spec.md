## ADDED Requirements

### Requirement: Scoring module reads typed payload fields, not raw JSON

The scoring module SHALL derive all score inputs from typed result fields on the `Apartment` struct rather than parsing JSON payload strings internally.

The data layer SHALL parse stored payload JSON into typed result fields once at DB read time in `scanApartment`. The scoring module SHALL treat the raw JSON payload fields (`VendorPayloadJSON`, `CommutePayloadJSON`, `SubwayScoringPayloadJSON`, `POIScoringPayloadJSON`, `POIDisplayPayloadJSON`) as opaque storage and SHALL NOT access them for scoring computation.

The legacy payload fallback (dedicated scoring payload > legacy shared payload) SHALL be resolved in the data layer during `scanApartment`, not in the scoring module.

#### Scenario: Identical scores after refactor

- **WHEN** an apartment has stored payload JSON and scoring preferences
- **THEN** `scoring.Apply` produces the same `SearchFitScore`, `LocationFit`, `ApartmentSpecFit`, `Confidence`, `MustHaveState`, `ReviewAdjustment`, and all `ComputedBreakdown` fields as before the refactor

#### Scenario: Legacy payload fallback works from data layer

- **WHEN** an apartment has a dedicated `SubwayScoringPayloadJSON` set
- **THEN** `scanApartment` resolves the `SubwayScoringResult` from the dedicated payload
- **AND** the legacy `SubwayPayloadJSON` is ignored for scoring
- **AND** scoring produces the same result as when the fallback was resolved in `scoring.go`

#### Scenario: Missing payloads produce zero-value typed fields

- **WHEN** an apartment has empty or absent payload JSON for a given domain
- **THEN** `scanApartment` sets the corresponding typed result field to its zero value
- **AND** scoring handles the zero-value identically to how it handled a parse-failure before the refactor

### Requirement: Typed fields stay in sync with JSON payloads during mutation

The system SHALL update typed result fields whenever the corresponding JSON payload fields are mutated, ensuring `scoring.Apply` reads fresh data.

#### Scenario: Address change invalidation zeros typed fields

- **WHEN** an apartment's address changes and `invalidateAddressDerivedData` clears payload JSON
- **THEN** the corresponding typed result fields (`CommuteResult`, `SubwayScoringResult`, `POIScoringResult`, `POIDisplayResult`) are also zeroed
- **AND** subsequent scoring produces results consistent with the cleared data

#### Scenario: Preference change invalidation zeros commute typed field

- **WHEN** commute preferences change and `invalidateForPreferenceChanges` clears `CommutePayloadJSON`
- **THEN** `CommuteResult` is also zeroed
- **AND** subsequent scoring uses the zero-value commute until a refresh repopulates it

#### Scenario: Provider refresh sets typed fields alongside JSON writes

- **WHEN** a provider refresh successfully writes new payload JSON
- **THEN** the corresponding typed result field is set to the same value
- **AND** `scoring.Apply` reads the fresh typed field without re-parsing JSON
