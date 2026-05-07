## ADDED Requirements

### Requirement: DataTable and map SHALL render side-by-side in a split view

The apartment DataTable and map viewport SHALL render side-by-side in a resizable split view layout. The DataTable SHALL occupy a `ResizablePanel` that does not overlay or block the map. Both surfaces SHALL be simultaneously visible in the default state.

#### Scenario: Default split view shows table and map side-by-side

- **WHEN** the application loads with apartments visible
- **THEN** the DataTable renders in the left panel (default 35% width)
- **THEN** the map renders in the right panel (remaining width)
- **THEN** the DataTable does not overlay the map surface

#### Scenario: User resizes the table panel

- **WHEN** the user drags the resize handle between the table and map panels
- **THEN** the table panel width changes proportionally (25–50% range)
- **THEN** the map panel fills the remaining space

### Requirement: Collapsed state SHALL show compact summary

When the DataTable panel is collapsed, the table SHALL render a narrow summary bar showing the listing count and comparison count, with an expand affordance. The map SHALL fill the available space.

#### Scenario: Collapsed table shows summary

- **WHEN** the user collapses the DataTable panel
- **THEN** a narrow summary bar shows the listing count (e.g., "2 listings")
- **THEN** the summary bar shows the comparison count (e.g., "N/3 compared")
- **THEN** the map expands to fill the vacated space

#### Scenario: Expanding from collapsed restores split view

- **WHEN** the user clicks the expand button in the collapsed summary bar
- **THEN** the split view is restored with the table at its previous width
