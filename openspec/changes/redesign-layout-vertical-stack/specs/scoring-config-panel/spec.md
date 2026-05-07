## MODIFIED Requirements

### Requirement: Scoring config panel is accessible from sidebar

The scoring config panel SHALL be accessible via a Scoring entry button in the collapsible icon sidebar. Clicking the button SHALL open a Radix UI Popover containing the scoring config form controls. The popover SHALL open to the right of the sidebar, positioned near the Scoring entry. The popover SHALL remain open while the user interacts with the form controls.

#### Scenario: Sidebar Scoring entry opens config popover
- **WHEN** a user clicks the Scoring entry (icon or label) in the sidebar
- **THEN** a Radix Popover opens showing the scoring config form controls
- **THEN** the popover is positioned to the right of the sidebar, aligned to the Scoring entry
- **THEN** all scoring form fields are displayed and editable within the popover

#### Scenario: Popover closes when user clicks outside
- **WHEN** the ScoringPopover is open and a user clicks outside the popover (on the map, table, or other UI)
- **THEN** the popover closes
- **THEN** any unsaved changes remain in the form state (debounced saves still fire)
