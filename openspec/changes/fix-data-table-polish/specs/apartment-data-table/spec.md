## MODIFIED Requirements

### Requirement: Column headers SHALL sort rows on click

The apartment datatable SHALL support sorting by clicking column headers. Clicking a column header SHALL sort rows ascending, clicking the same header again SHALL sort descending, and a third click SHALL reset to default sort. Default sort SHALL be `finalDecisionScore` descending, falling back to `searchFitScore` descending. Columns SHALL use backend `Apartment` field names: `addressInput` (with borough subtitle from `addressNormalized`), `rent`, `bedrooms`, `bathrooms`, `squareFeet`, `searchFitScore`, `workflowStatus`, transit (formatted from `computed.nearestSubwayMinutes` and `computed.commuteMinutes`). The Transit column SHALL display the full formatted string (e.g., "4m subway / 15m commute") without truncation. The reviewer column SHALL be removed.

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

#### Scenario: Transit column shows full transit description

- **WHEN** an apartment has both subway and commute times
- **THEN** the Transit column displays "Xm subway / Ym commute"
- **WHEN** an apartment has only subway time
- **THEN** the Transit column displays "Xm subway"
- **WHEN** an apartment has only commute time
- **THEN** the Transit column displays "Ym commute"
- **WHEN** an apartment has neither subway nor commute times
- **THEN** the Transit column displays "—"

## ADDED Requirements

### Requirement: Comparison count labels SHALL be consistent

The apartment datatable SHALL use consistent terminology for comparison count labels across all UI states. Both the collapsed header badge and the expanded footer badge SHALL display "N/3 compared" (not "N/3 checked").

#### Scenario: Collapsed header shows comparison count

- **WHEN** the datatable is collapsed and 2 apartments are selected for comparison
- **THEN** the collapsed header badge displays "2/3 compared"

#### Scenario: Expanded footer shows comparison count

- **WHEN** the datatable is expanded and 2 apartments are selected for comparison
- **THEN** the footer badge displays "2/3 compared"

### Requirement: Data table rows SHALL be keyboard-accessible

The apartment datatable SHALL support keyboard navigation for row selection. When a table row is focused, pressing Enter or Space SHALL select that apartment.

#### Scenario: Enter key selects apartment row

- **WHEN** a user tabs to a table row and presses Enter
- **THEN** the apartment corresponding to that row is selected

#### Scenario: All rows show pointer cursor

- **WHEN** any table row is rendered
- **THEN** the row displays `cursor: pointer` to indicate clickability
