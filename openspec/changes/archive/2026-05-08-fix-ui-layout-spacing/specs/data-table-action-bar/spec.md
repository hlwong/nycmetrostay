# data-table-action-bar Delta Spec

## MODIFIED Requirements

### Requirement: DataTable SHALL render as a flat structure without Card wrapper

The ApartmentDataTable component SHALL render as a flat `<div>` structure without Card, CardHeader, CardContent, or CardFooter wrappers. The component SHALL NOT use Card components for layout — borders and shadows from the Card are redundant with the resizable panel boundary. Actions SHALL be grouped in an inline toolbar with visual hierarchy — primary actions visually distinct from secondary and utility actions.

#### Scenario: DataTable renders as flat div structure

- **WHEN** DataTable is rendered
- **THEN** the component SHALL render a `<div>` container as the outermost element
- **AND** no `<Card>`, `<CardHeader>`, `<CardContent>`, or `<CardFooter>` elements SHALL be present
- **AND** the table SHALL fill available height in its parent panel

#### Scenario: Inline toolbar renders with visual hierarchy

- **WHEN** DataTable is rendered
- **THEN** an inline toolbar SHALL appear at the top of the component with a bottom border separator
- **AND** the toolbar SHALL contain listing count badge (left), Compare state badge (left), column visibility dropdown (right), Add button (right), and Edit button (right)
- **AND** the Add button SHALL use a more prominent variant than other action buttons

#### Scenario: Workspace metrics render as toolbar badges

- **WHEN** workspace has filtered listings and a selected apartment
- **THEN** the toolbar SHALL display badges for listing count, median rent, and best score
- **AND** the selected apartment address SHALL display as a text label in the toolbar

## REMOVED Requirements

### Requirement: DataTable SHALL have a dedicated action bar separate from the card header

**Reason**: CardHeader is removed as part of stripping Card wrappers. The action bar becomes an inline toolbar at the top of the flat div structure, replacing both CardHeader and the old action bar.

**Migration**: The inline toolbar combines the former CardHeader content (title, listing count badge) with the former action bar buttons (Add, Edit, column visibility). No separate CardHeader or action bar divider.

### Requirement: DataTable CardHeader SHALL contain only title and listing count badge

**Reason**: CardHeader is removed entirely. The title "Datatable" is no longer displayed — the table itself provides sufficient context. The listing count badge moves to the inline toolbar.

**Migration**: Listing count badge appears in the inline toolbar. No standalone "Datatable" title.

### Requirement: Action bar adapts when table is collapsed

**Reason**: Collapsible component is removed from DataTable. The table is always visible — users adjust panel size via the resizable handle instead.

**Migration**: No collapse/expand behavior. The `dockOpen` state, `onCollapse` callback, and `SummaryBar` component are removed from DataTable and App.
