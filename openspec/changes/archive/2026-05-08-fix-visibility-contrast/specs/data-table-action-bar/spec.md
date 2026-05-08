# data-table-action-bar Delta Spec

## MODIFIED Requirements

### Requirement: Compare indicator badge SHALL have a visible container

The "X/3 compared" badge in the DataTable toolbar SHALL render with a solid or filled background variant so it is visually distinct from surrounding text and buttons. The badge SHALL NOT use a transparent background with an outline-only border — users SHALL be able to identify it as a distinct UI element at a glance.

#### Scenario: Compare badge has filled background

- **WHEN** DataTable renders with the compare badge
- **THEN** the badge SHALL use `variant="secondary"` (filled background) rather than `variant="outline"` (transparent)
- **AND** the badge SHALL have clear visual separation from adjacent toolbar elements

### Requirement: Sort column headers SHALL indicate sortability clearly

Sortable column headers SHALL display a sort direction indicator. When a column is not actively sorted, the indicator SHALL be visible enough for users to identify sortable columns — the unsorted indicator SHALL use at least 60% opacity (not below 40%).

#### Scenario: Unsorted columns show visible sort arrow

- **WHEN** DataTable renders with unsorted sortable columns
- **THEN** each unsorted sortable column header SHALL display a `CaretUpDown` or equivalent icon
- **AND** the icon opacity SHALL be at least `text-muted-foreground/60` (not /40)
- **AND** actively sorted columns SHALL display `ArrowUp` or `ArrowDown` at full opacity

### Requirement: Secondary data labels SHALL be readable at small sizes

Transit information ("Xm subway / Ym commute") and borough sub-labels in table rows SHALL render with sufficient contrast for quick scanning at `text-xs` size. These labels SHALL NOT use full `muted-foreground` opacity which renders too faint at small sizes.

#### Scenario: Transit column text is readable

- **WHEN** DataTable renders with transit data for a row
- **THEN** the transit text ("Xm subway / Ym commute") SHALL use at least `text-muted-foreground/70` opacity
- **AND** the text SHALL remain visually secondary to the apartment address column

#### Scenario: Borough sub-labels are readable

- **WHEN** DataTable renders with a borough detected in the address
- **THEN** the borough text (e.g., "Manhattan") SHALL use at least `text-muted-foreground/70` opacity
- **AND** the borough SHALL appear below the apartment address in `text-xs`
