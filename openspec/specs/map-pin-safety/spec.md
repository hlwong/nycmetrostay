# map-pin-safety Specification

## Purpose

Filter out apartments with invalid or missing coordinates before rendering map pin markers, preventing NaN CSS computations that crash the render tree. Coordinate filtering applies only to map pins — all apartments remain visible in the DataTable.

## Requirements

### Requirement: Map pins are never rendered for apartments with invalid coordinates

The system SHALL filter out apartments lacking valid `latitude` and `longitude` values before rendering map pin markers. Apartments with `null`, `undefined`, `0`, or non-numeric coordinate values must be excluded from the pin layer to prevent NaN CSS computations that crash the render tree.

#### Scenario: Pin not rendered for apartment with undefined coordinates
- **WHEN** a new apartment is added via AddApartmentSheet and has no latitude/longitude set
- **THEN** no map pin marker appears for that apartment in MapViewport

#### Scenario: Pin not rendered for apartment with zero coordinates
- **WHEN** an apartment record has `latitude = 0` or `longitude = 0`
- **THEN** no map pin marker appears for that apartment

#### Scenario: Pin renders only for apartments with valid numeric coordinates
- **WHEN** an apartment has a finite, non-zero latitude and longitude (e.g., from mock data or API geocoding)
- **THEN** a map pin marker is placed at those coordinates without CSS errors

### Requirement: Apartment table row remains visible regardless of coordinate validity

The system SHALL display all apartments in the DataTable regardless of whether they have geographic coordinates. Coordinate filtering applies only to map pins, not to the tabular listing or compare functionality.

#### Scenario: New apartment appears in table after save
- **WHEN** a user clicks "Add apartment", enters an address, and saves
- **THEN** the new apartment row appears in the ApartmentDataTable with its entered values

#### Scenario: Compare checkboxes work for apartments without coordinates
- **WHEN** a user clicks compare checkboxes on any table rows (including newly added ones)
- **THEN** those apartments are included in the comparison set and the count badge updates correctly
