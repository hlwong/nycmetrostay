## ADDED Requirements

### Requirement: Main content SHALL use vertical resizable split

The application main content area SHALL replace the current horizontal DataTable|MapViewport split with a vertical `ResizablePanelGroup` (`orientation="vertical"`). The MapViewport panel SHALL render above the DataTable panel. Users SHALL be able to drag the resize handle between panels to adjust relative heights.

#### Scenario: MapViewport renders above DataTable in vertical stack
- **WHEN** the application loads with apartments visible
- **THEN** the MapViewport panel is rendered above the DataTable panel
- **THEN** a horizontal resize handle separates the two panels
- **THEN** both panels are visible simultaneously (no tab switching required)

#### Scenario: Default split ratio is 60/40 map/table
- **WHEN** the application loads with default layout state
- **THEN** the MapViewport panel occupies approximately 60% of the available vertical space
- **THEN** the DataTable panel occupies approximately 40% of the available vertical space

#### Scenario: Drag resize handle adjusts panel heights
- **WHEN** a user drags the resize handle between MapViewport and DataTable panels
- **THEN** the panel heights adjust in real-time following the cursor
- **THEN** the resize handle remains draggable within min/max bounds

### Requirement: Vertical split SHALL enforce min/max panel size constraints

The vertical ResizablePanelGroup SHALL enforce minimum and maximum size constraints to prevent panels from collapsing to zero or consuming the entire viewport. The MapViewport panel SHALL have a minimum of 30% and maximum of 75% of available vertical space.

#### Scenario: MapViewport panel cannot collapse below 30%
- **WHEN** a user drags the handle to shrink the MapViewport panel
- **THEN** the panel stops shrinking at 30% of available vertical space
- **THEN** the DataTable panel is visible with at least 25% of vertical space

#### Scenario: MapViewport panel cannot exceed 75%
- **WHEN** a user drags the handle to expand the MapViewport panel
- **THEN** the panel stops expanding at 75% of available vertical space
- **THEN** the DataTable panel remains visible with at least 25% of vertical space

### Requirement: DataTable collapse behavior SHALL persist in vertical layout

The existing `tableDockOpen` collapse/expand toggle SHALL continue to function. When collapsed, the DataTable panel SHALL show the `SummaryBar` component instead of the full data table, and the MapViewport panel SHALL expand to fill the vacated space.

#### Scenario: Collapse table expands map
- **WHEN** a user clicks the "Collapse" button in the DataTable header
- **THEN** the DataTable content area is replaced by the SummaryBar
- **THEN** the MapViewport panel expands to fill the remaining vertical space
- **THEN** the resize handle remains visible

#### Scenario: Expand table restores split view
- **WHEN** a user clicks "Expand table" in the SummaryBar state
- **THEN** the full DataTable renders in the bottom panel
- **THEN** the vertical split returns to the previously-set ratio
