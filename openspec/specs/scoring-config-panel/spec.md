# scoring-config-panel Specification

## Purpose
TBD - created by archiving change wire-backend-to-frontend. Update Purpose after archive.
## Requirements
### Requirement: Scoring config panel loads current config on mount
The scoring config panel SHALL call `loadScoring()` on mount and display the returned `Scoring` object's values in editable form fields.

#### Scenario: Panel shows loaded config
- **WHEN** the scoring config panel mounts
- **THEN** `GET /api/scoring` is called
- **THEN** form fields display the returned values (budget range, bedrooms, bathrooms, square footage, importance toggles, POI radius, commute destination/time)

#### Scenario: Panel shows default config when API fails
- **WHEN** `GET /api/scoring` fails
- **THEN** form fields display `getDefaultScoring()` values
- **THEN** the panel indicates config is local-only (not synced)

### Requirement: Scoring config panel saves on change
The scoring config panel SHALL call `saveScoring()` whenever any form field changes, using debounced (300ms) updates.

#### Scenario: Field change triggers save
- **WHEN** a user changes the budget minimum from 2500 to 3000
- **THEN** after a 300ms debounce, `PUT /api/scoring` is called with the updated config
- **THEN** success is indicated by a muted checkmark or no indicator (silent success)

#### Scenario: Save failure shows warning
- **WHEN** `PUT /api/scoring` fails
- **THEN** the panel shows a transient warning "Could not sync scoring config"
- **THEN** the local form value is preserved

### Requirement: Scoring config panel displays all Scoring fields
The scoring config panel SHALL provide form controls for every field in the `Scoring` type:
- `budgetMin`, `budgetMax` (number inputs)
- `squareFeetMin`, `squareFeetIdeal` (number inputs)
- `bedroomsMin`, `bedroomsMax` (number inputs)
- `bathroomsMin`, `bathroomsMax` (number inputs)
- `elevatorImportance`, `laundryImportance`, `doormanImportance`, `liveInSuperImportance`, `dishwasherImportance` (select dropdowns with `must_have`/`nice_to_have`/`dont_care`)
- `laundryInUnitPreferred` (checkbox)
- `poiRadiusMiles` (number input)
- `commuteDestination` (text input with place autocomplete)
- `commuteArriveByHour`, `commuteArriveByMinute` (number inputs, 24h)

#### Scenario: All fields are editable
- **WHEN** a user opens the scoring config panel
- **THEN** every Scoring field is displayed as an editable form control
- **THEN** changing any field triggers a debounced save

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

