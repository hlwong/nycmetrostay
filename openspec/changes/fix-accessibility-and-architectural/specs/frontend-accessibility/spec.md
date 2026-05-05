# frontend-accessibility Specification

## Purpose
Define WCAG 1.3.1 accessibility requirements for the apartment comparison workbench, ensuring screen reader compatibility and keyboard navigation support across sortable columns, form controls, and pagination state management.

## ADDED Requirements

### Requirement: Sortable datatable column headers SHALL include aria-sort attributes

Sortable column headers in the apartment datatable SHALL include an `aria-sort` attribute that reflects the current sort direction. This enables screen readers to communicate the sort state to keyboard users.

#### Scenario: Unsorted column header has aria-sort="none"

- **WHEN** the datatable is displayed with default (no active) sorting
- **THEN** every sortable column header (`Rent`, `Beds`, `Baths`, `Sqft`, `Score`) has `aria-sort="none"`

#### Scenario: Ascending sort sets aria-sort="ascending"

- **WHEN** a user clicks the "Rent" column header to sort ascending
- **THEN** the Rent column header has `aria-sort="ascending"`
- **THEN** the upward arrow indicator (↑) is visible

#### Scenario: Descending sort sets aria-sort="descending"

- **WHEN** a user clicks "Rent" again to sort descending
- **THEN** the Rent column header has `aria-sort="descending"`
- **THEN** the downward arrow indicator (↓) is visible

#### Scenario: Resetting sort restores aria-sort="none"

- **WHEN** a user clicks a sorted column for a third time to reset sort
- **THEN** the column header returns to `aria-sort="none"`
- **THEN** the bidirectional arrow (↕) indicator reappears on hover

### Requirement: Sidebar form controls SHALL have accessible labels

All interactive form controls in the workspace sidebar SHALL have associated labels, either via explicit `<label>` elements with matching `htmlFor`/`id`, or via `aria-label` attributes. This prevents "No label associated with a form field" console errors.

#### Scenario: Sort dropdown has an aria-label

- **WHEN** the sort dropdown is rendered
- **THEN** its trigger element has an `aria-label="Sort results"` attribute

### Requirement: Pagination state SHALL survive data changes without vanishing controls

When filter criteria change and reduce the visible listing count, pagination controls SHALL remain accessible rather than disappearing due to React-table internal state reset. The parent component SHALL manage pagination state externally.

#### Scenario: Pagination persists when filtered count drops below page size

- **WHEN** a user is viewing page 2 of a multi-page datatable
- **THEN** applying filters that reduce results to fit on one page
- **THEN** the table resets to page 1 (clamped) rather than hiding pagination controls entirely
- **THEN** "Next" button becomes disabled while "Previous" remains available

#### Scenario: Pagination clamps page index correctly

- **WHEN** a user is on page 3 and results shrink so only 1 page exists
- **THEN** the table shows page 1 (not an out-of-bounds page)
- **THEN** pagination indicator reflects "1/1" after data settles

