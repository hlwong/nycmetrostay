# data-table-action-bar Delta Spec

## MODIFIED Requirements

### Requirement: DataTable toolbar SHALL include a Compare button

The DataTable inline toolbar SHALL include a Compare button positioned in the right action group (alongside Add and Edit). The Compare button SHALL call the `onCompare` callback to open the comparison sheet. The button SHALL be disabled when fewer than 2 apartments are selected for comparison.

#### Scenario: Compare button is visible and enabled with 2+ selections

- **WHEN** 2 or more apartments are selected for comparison
- **THEN** a Compare button SHALL appear in the toolbar right action group
- **AND** the button SHALL be enabled and clickable

#### Scenario: Compare button is disabled with fewer than 2 selections

- **WHEN** fewer than 2 apartments are selected for comparison
- **THEN** the Compare button SHALL be visible but disabled

### Requirement: Selected apartment address SHALL NOT appear in toolbar badges

The DataTable toolbar badge area SHALL display only workspace aggregate metrics: listing count, median rent, and best score. The selected apartment address SHALL NOT appear as a toolbar badge — address information is already displayed in the map popup.

#### Scenario: Toolbar badges show only aggregate metrics

- **WHEN** an apartment is selected
- **THEN** the toolbar badge area SHALL display listing count, median rent, and best score
- **AND** the selected apartment address SHALL NOT appear in the toolbar

### Requirement: Actions column SHALL be hidden from column visibility dropdown

The Columns dropdown SHALL NOT include an "Actions" checkbox. The per-row refresh button column SHALL always be visible and SHALL NOT be toggleable via the column visibility dropdown.

#### Scenario: Columns dropdown excludes Actions

- **WHEN** the Columns dropdown is opened
- **THEN** no "Actions" checkbox SHALL appear in the dropdown
- **AND** all other columns (Compare, Address, Status, Rent, Beds, Baths, Sqft, Transit, Score) SHALL appear as toggleable
