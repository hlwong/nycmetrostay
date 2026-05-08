# resizable-panel-responsive Specification

## Purpose
UX audit improvement: Make the ResizablePanelGroup adapt responsively — stacking panels without handles below 768px, with a collapsible map toggle on narrow layouts and split ratio preservation.

## Requirements

### Requirement: ResizablePanelGroup SHALL stack vertically without handles below md container width

The ResizablePanelGroup containing MapViewport and DataTable SHALL render as a vertical stack (plain flex column) when the container width is below 768px (Tailwind md breakpoint). Resize handles SHALL only render at and above the md breakpoint.

#### Scenario: Desktop container uses resizable panels

- **WHEN** the panel container width is at least 768px (md breakpoint)
- **THEN** the layout SHALL use ResizablePanelGroup with vertical orientation
- **AND** the ResizableHandle SHALL render between map and table panels
- **AND** the default split SHALL be 60% map / 40% table

#### Scenario: Narrow container stacks without handles

- **WHEN** the panel container width is below 768px
- **THEN** the layout SHALL render MapViewport and DataTable as stacked elements in a flex column
- **AND** no ResizableHandle SHALL be visible
- **AND** each panel SHALL take natural height (content-driven)

### Requirement: Map SHALL be collapsible on narrow layouts

When the layout is stacked (container below 768px), the map SHALL render with a toggle button that expands or collapses the map panel. By default, the map SHALL start collapsed on narrow layouts, showing the DataTable as the primary visible surface.

#### Scenario: Map starts collapsed on narrow screens

- **WHEN** the container width is below 768px
- **THEN** the map SHALL be collapsed by default
- **AND** the DataTable SHALL fill the available vertical space
- **AND** a "Show Map" toggle button SHALL be visible

#### Scenario: Map toggles open on narrow screens

- **WHEN** user clicks "Show Map" on a narrow layout
- **THEN** the map SHALL expand into view above the DataTable
- **AND** the toggle button SHALL change to "Hide Map"
- **AND** the DataTable SHALL shrink to accommodate the map

### Requirement: Resizable split ratios SHALL be preserved when switching between responsive modes

When the container width transitions from below 768px to above 768px (or vice versa), the ResizablePanelGroup SHALL restore its last-known split ratios rather than resetting to defaults.

#### Scenario: Split ratio is remembered

- **WHEN** user resizes the map/table split to 50/50 on desktop
- **AND** the container narrows below 768px (stacked layout)
- **AND** the container widens back above 768px
- **THEN** the panels SHALL restore to approximately 50/50 split
