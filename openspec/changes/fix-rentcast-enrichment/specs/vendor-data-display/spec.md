## ADDED Requirements

### Requirement: Vendor data card in apartment detail

The system SHALL display a vendor enrichment data card whenever `apartment.vendorSuggestion` is non-null. The card SHALL render in the apartment detail view alongside existing SectionCards.

#### Scenario: Vendor card visible when data exists

- **WHEN** viewing an apartment with `vendorSuggestion.rent` > 0
- **THEN** a "Listing Data" card SHALL be visible
- **AND** the card SHALL display the rent estimate, beds, bathrooms, and square footage

#### Scenario: Vendor card hidden when no data

- **WHEN** viewing an apartment with `vendorSuggestion` = null
- **THEN** no vendor data card SHALL be rendered
- **AND** no empty card placeholder SHALL appear

#### Scenario: Vendor card shows partial data gracefully

- **WHEN** `vendorSuggestion` has beds/baths/sqft but `rent` = 0 (rent estimate failed)
- **THEN** "Listing Data" card SHALL still render
- **AND** rent SHALL display as "—" or "N/A"

### Requirement: Rent estimate display with range

When `vendorSuggestion.rent` is non-zero, the system SHALL display the rent value prominently with the low-high range shown as secondary text. The rent SHALL be formatted as USD with appropriate comma separators.

#### Scenario: Rent with range displayed

- **WHEN** `vendorSuggestion.rent` = 3200 with `rentRangeLow` = 3100 and `rentRangeHigh` = 3350
- **THEN** the card SHALL display "$3,200" as the primary rent value
- **AND** the range SHALL display as "$3,100 – $3,350" in secondary text

#### Scenario: Rent without range

- **WHEN** `vendorSuggestion.rent` = 2800 with `rentRangeLow` = 0 and `rentRangeHigh` = 0
- **THEN** the card SHALL display "$2,800" with no range text

### Requirement: Property features display

When `vendorSuggestion.featuresJson` is non-empty, the system SHALL parse the JSON and display key property features as labeled values. At minimum, the following features SHALL be rendered: `floorCount`, `unitCount`, `cooling`/`heating`, `garage`/`garageSpaces`, `pool`, `fireplace`, `viewType`. The `yearBuilt` value SHALL be displayed separately using `VendorResult.yearBuilt`, not from the parsed features JSON.

#### Scenario: Features rendered from JSON

- **WHEN** `featuresJson` contains `{"floorCount": 1, "garage": true, "garageSpaces": 2, "pool": true}` and `VendorResult.yearBuilt` = 1973
- **THEN** the card SHALL display "Year Built: 1973" from the `yearBuilt` field
- **AND** "Floors: 1" from parsed `featuresJson`
- **AND** "Garage: 2 spaces" from parsed `featuresJson`
- **AND** "Pool: Yes" from parsed `featuresJson`

#### Scenario: Empty features handled

- **WHEN** `featuresJson` is empty or null
- **THEN** the features section SHALL NOT render
- **AND** no "Features" label or empty list SHALL appear

#### Scenario: Malformed features JSON handled

- **WHEN** `featuresJson` is non-empty but contains invalid JSON
- **THEN** the features section SHALL NOT render
- **AND** no error SHALL propagate to the card surface or crash the component

### Requirement: Source attribution

The system SHALL display the vendor source name ("RentCast") at the bottom of the card with a "Powered by" label.

#### Scenario: Source attribution displayed

- **WHEN** the vendor data card is rendered
- **THEN** "Powered by RentCast" text SHALL appear at the bottom of the card
- **AND** the text SHALL be rendered in muted/small styling
