# store-persistence Specification

## Purpose

Store.Open creates tables and seeds default preferences

## Requirements

### Requirement: Store.Open creates tables and seeds default preferences
When `Open` is called with a file path, it SHALL create the parent directory if needed, open a SQLite connection, run migrations, and seed default preferences if the preferences table is empty.

#### Scenario: Open creates both tables
- **WHEN** `Open` is called with a new file path
- **THEN** an `apartments` table and a `preferences` table exist in the database

#### Scenario: Open seeds default preferences
- **WHEN** `Open` is called and the preferences table has no row with `id=1`
- **THEN** a default preferences row is inserted with `id=1` and all default values

#### Scenario: Open skips seeding when preferences exist
- **WHEN** `Open` is called and the preferences table already has a row with `id=1`
- **THEN** the existing preferences row is preserved

## Requirements

### Requirement: Preferences round-trip persistence
The system SHALL correctly store and retrieve all 18 preferences fields with exact values preserved.

#### Scenario: Save and retrieve all preferences
- **WHEN** `SavePreferences` is called with a Preferences struct
- **THEN** `GetPreferences` returns a Preferences struct with all 18 fields matching the saved values

#### Scenario: LaundryInUnitPreferred round-trips as boolean
- **WHEN** `SavePreferences` is called with `LaundryInUnitPreferred=true`
- **THEN** `GetPreferences` returns `LaundryInUnitPreferred=true`
- **WHEN** `SavePreferences` is called with `LaundryInUnitPreferred=false`
- **THEN** `GetPreferences` returns `LaundryInUnitPreferred=false`

#### Scenario: Upsert modifies existing preferences
- **WHEN** `SavePreferences` is called twice with different values
- **THEN** the second `GetPreferences` call returns the updated values

## Requirements

### Requirement: Apartment CRUD round-trip
The system SHALL correctly create, read, update, and list apartments with all fields preserved.

#### Scenario: CreateApartment returns correct ID
- **WHEN** `CreateApartment` is called with a new apartment
- **THEN** the returned ID is positive and matches the apartment's `ID` field after `GetApartment`

#### Scenario: CreateApartment with full data round-trips
- **WHEN** `CreateApartment` is called with all fields populated
- **THEN** `GetApartment` returns an apartment with all fields matching the original

#### Scenario: SaveApartment updates only specified fields
- **WHEN** an apartment is created, then modified via `SaveApartment`
- **THEN** `GetApartment` returns the updated fields while unchanged fields remain as originally set

#### Scenario: ListApartments returns all apartments
- **WHEN** multiple apartments are created via `CreateApartment`
- **THEN** `ListApartments` returns all created apartments

#### Scenario: ListApartments returns apartments in descending ID order
- **WHEN** 3 or more apartments are created sequentially
- **THEN** `ListApartments` returns them ordered by `id DESC`

## Requirements

### Requirement: Apartment field defaults
When creating an apartment with empty or zero-value fields, the system SHALL apply sensible defaults.

#### Scenario: Empty WorkflowStatus defaults to "new"
- **WHEN** `CreateApartment` is called with an empty `WorkflowStatus`
- **THEN** `GetApartment` returns `WorkflowStatus="new"`

#### Scenario: Empty feature fields default to "unknown"
- **WHEN** `CreateApartment` is called with empty `Elevator`, `Laundry`, `Doorman`, `LiveInSuper`, `Dishwasher`
- **THEN** `GetApartment` returns these fields as `"unknown"`

## Requirements

### Requirement: JSON field round-trip (tags and payloads)
The system SHALL correctly marshal and unmarshal JSON fields including arrays and nested objects.

#### Scenario: PositiveTags and WarningTags round-trip as arrays
- **WHEN** `CreateApartment` is called with `PositiveTags=["rooftop","new"]` and `WarningTags=["noise"]`
- **THEN** `GetApartment` returns matching tag arrays

#### Scenario: Empty tag arrays round-trip as empty arrays (not nil)
- **WHEN** `CreateApartment` is called with empty tag slices
- **THEN** `GetApartment` returns empty arrays `[]` (not `nil`)

#### Scenario: VendorPayloadJSON round-trips to VendorSuggestion
- **WHEN** `CreateApartment` is called with a valid `VendorPayloadJSON` string
- **THEN** `GetApartment` returns a populated `VendorSuggestion` struct

#### Scenario: Empty VendorPayloadJSON leaves VendorSuggestion nil
- **WHEN** `CreateApartment` is called with an empty `VendorPayloadJSON` string
- **THEN** `GetApartment` returns `VendorSuggestion=nil`

## Requirements

### Requirement: Null timestamp round-trip
The system SHALL correctly store and retrieve nullable timestamps, distinguishing between set and unset values.

#### Scenario: Set timestamps round-trip correctly
- **WHEN** `CreateApartment` is called with `GeocodedAt` and `CommuteRefreshedAt` set to specific times
- **THEN** `GetApartment` returns those timestamps with matching values

#### Scenario: Nil timestamps remain nil
- **WHEN** `CreateApartment` is called with `VendorRefreshedAt=nil`
- **THEN** `GetApartment` returns `VendorRefreshedAt=nil`

#### Scenario: Timestamps are stored in RFC3339 format
- **WHEN** a timestamp is saved and retrieved
- **THEN** the stored string in the database is in RFC3339 format

## Requirements

### Requirement: scanApartment edge cases
The `scanApartment` function SHALL correctly handle edge cases in JSON unmarshaling, null time parsing, and score reconstruction.

#### Scenario: All ratings zero but review_adjustment non-zero → ReviewAdjustment is nil
- **WHEN** `scanApartment` processes a row where all rating columns are 0 but `review_adjustment` has a non-zero value
- **THEN** `ReviewAdjustment` is `nil` (not `*int(0)`)

#### Scenario: Non-zero rating with review_adjustment=0 → ReviewAdjustment is *int(0)
- **WHEN** `scanApartment` processes a row where at least one rating is non-zero and `review_adjustment` is 0
- **THEN** `ReviewAdjustment` is `*int(0)`

#### Scenario: Empty JSON for vendor payload leaves VendorSuggestion nil
- **WHEN** `scanApartment` processes a row with empty-string `VendorPayloadJSON`
- **THEN** `VendorSuggestion` is `nil`

## Requirements

### Requirement: ParseID converts string to integer ID
The `ParseID` function SHALL parse a string representation of an integer ID.

#### Scenario: Valid numeric string parses correctly
- **WHEN** `ParseID("42")` is called
- **THEN** it returns `(42, nil)`

#### Scenario: Non-numeric string returns error
- **WHEN** `ParseID("abc")` is called
- **THEN** it returns `(0, error)`

#### Scenario: Empty string returns error
- **WHEN** `ParseID("")` is called
- **THEN** it returns `(0, error)`
