# apartment-data-table Specification (Delta)

## MODIFIED Requirements

### Requirement: Column headers SHALL sort rows on click

The apartment datatable SHALL support sorting by clicking column headers. Clicking a column header SHALL sort rows ascending, clicking the same header again SHALL sort descending, and a third click SHALL reset to default sort. Default sort SHALL be `finalDecisionScore` descending, falling back to `searchFitScore` descending. Columns SHALL use backend `Apartment` field names: `addressInput` (with borough subtitle from `addressNormalized`), `rent`, `bedrooms`, `bathrooms`, `squareFeet`, `searchFitScore`, `workflowStatus`, transit (formatted from `computed.nearestSubwayMinutes` and `computed.commuteMinutes`). The reviewer column SHALL be removed.

#### Scenario: Column header toggles sort direction

- **WHEN** a user clicks the "Rent" column header
- **THEN** rows sort by `rent` ascending (lowest first)
- **WHEN** the user clicks "Rent" again
- **THEN** rows sort by `rent` descending (highest first)
- **WHEN** the user clicks "Rent" a third time
- **THEN** rows return to default sort order

#### Scenario: Active sort column shows visual indicator

- **WHEN** any column is actively sorted
- **THEN** the column header displays a sort direction arrow (↑ or ↓)
- **THEN** inactive column headers show a bidirectional arrow (↕) on hover

#### Scenario: Sorting one column clears sort on other columns

- **WHEN** rows are sorted by "Rent" and the user clicks "Score"
- **THEN** rows sort by `searchFitScore` descending
- **THEN** the "Rent" column header shows the inactive/hover state
