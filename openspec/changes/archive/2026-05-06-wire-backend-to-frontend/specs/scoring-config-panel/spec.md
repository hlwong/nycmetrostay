# scoring-config-panel Specification

## Purpose

The application SHALL provide a UI panel for viewing and editing scoring configuration, wired to the `GET/PUT /api/scoring` backend endpoints.

## ADDED Requirements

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
The scoring config panel SHALL be accessible via a link or button in the app sidebar, opening as a collapsible section or slide-over sheet.

#### Scenario: Sidebar link opens config panel
- **WHEN** a user clicks "Scoring Config" in the sidebar
- **THEN** the scoring config panel opens (either inline in sidebar or as a slide-over)
- **THEN** the panel shows the current scoring config
