# apartment-data-table Specification

## Purpose
TBD - created by archiving change upgrade-datatable-sort-pagination. Update Purpose after archive.
## Requirements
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

### Requirement: Datatable SHALL paginate when row count exceeds page size

The apartment datatable SHALL display pagination controls when the visible row count exceeds the configured page size (default 10). Pagination controls SHALL include Previous/Next buttons and a page indicator.

#### Scenario: Pagination appears when rows exceed page size

- **WHEN** the filtered listing count exceeds 10 rows
- **THEN** pagination controls appear below the table rows
- **THEN** the first page shows rows 1-10
- **THEN** page indicator shows current page (e.g., "Page 1 of 3")

#### Scenario: Pagination is hidden when rows fit on one page

- **WHEN** the filtered listing count is ≤ 10 rows
- **THEN** no pagination controls are displayed
- **THEN** all rows are visible on a single page

#### Scenario: Next/Previous buttons navigate between pages

- **WHEN** a user clicks "Next"
- **THEN** the table shows the next page of rows
- **WHEN** the user clicks "Previous"
- **THEN** the table returns to the previous page
- **WHEN** on the first page
- **THEN** "Previous" is disabled
- **WHEN** on the last page
- **THEN** "Next" is disabled

