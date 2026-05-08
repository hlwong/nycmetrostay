# data-table-action-bar Specification

## Purpose
UX audit improvement: Restructure the DataTable toolbar into a dedicated action bar with visual hierarchy, Compare-as-badge, column visibility dropdown, and primary Add button.

## Requirements

### Requirement: DataTable SHALL have a dedicated action bar separate from the card header

The ApartmentDataTable component SHALL render a dedicated action bar between the CardHeader and the table content. Actions SHALL be grouped with visual hierarchy — primary actions visually distinct from secondary and utility actions.

#### Scenario: Action bar renders with visual hierarchy

- **WHEN** DataTable is rendered with dockOpen=true
- **THEN** an action bar SHALL appear below the CardHeader with a border separator
- **AND** the action bar SHALL contain Compare state indicator (left), column visibility dropdown (right), Add button (right), Edit button (right), and Collapse button (right)
- **AND** the Add button SHALL use a more prominent variant than other action buttons

#### Scenario: Action bar adapts when table is collapsed

- **WHEN** DataTable is collapsed (dockOpen=false)
- **THEN** the action bar SHALL be hidden
- **AND** the collapsed header SHALL show the summary as currently designed

### Requirement: Compare indicator SHALL render as a state badge, not an action button

The compare selection indicator SHALL render as a `Badge variant="outline"` displaying "X/3 compared" rather than a clickable button labeled "Compare checked".

#### Scenario: Compare badge shows current selection count

- **WHEN** 2 apartments are selected for comparison
- **THEN** the action bar SHALL display a badge reading "2/3 compared"
- **AND** the badge SHALL use `variant="outline"` styling

#### Scenario: Compare badge shows zero state

- **WHEN** no apartments are selected for comparison
- **THEN** the action bar SHALL display a badge reading "0/3 compared"

### Requirement: DataTable SHALL support column visibility toggling

The DataTable action bar SHALL include a column visibility dropdown menu. Each visible column SHALL appear as a `DropdownMenuCheckboxItem`. Toggling a checkbox SHALL show or hide that column in the table.

#### Scenario: Column visibility dropdown opens

- **WHEN** user clicks the "Columns" dropdown trigger button in the action bar
- **THEN** a dropdown menu SHALL appear listing all table columns with checkboxes
- **AND** initially visible columns SHALL have checked checkboxes

#### Scenario: Toggling a column off hides it

- **WHEN** user unchecks a column checkbox in the column visibility dropdown
- **THEN** that column SHALL be hidden from the table
- **AND** the table SHALL re-render without the hidden column

#### Scenario: Toggling a column on shows it

- **WHEN** user checks a previously hidden column checkbox
- **THEN** that column SHALL reappear in the table
- **AND** the column SHALL render at its default position

### Requirement: DataTable CardHeader SHALL contain only title and listing count badge

The CardHeader of the DataTable SHALL only contain the table title ("Datatable") and a listing count badge. All action buttons (Add, Edit, Collapse) and the compare indicator SHALL be in the action bar below.

#### Scenario: DataTable header is clean

- **WHEN** DataTable renders in docked mode
- **THEN** the CardHeader SHALL contain only the title text and listing count badge
- **AND** no action buttons SHALL appear in the CardHeader's CardAction slot
