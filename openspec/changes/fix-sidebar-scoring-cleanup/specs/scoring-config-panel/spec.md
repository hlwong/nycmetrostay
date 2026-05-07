## MODIFIED Requirements

### Requirement: Scoring config panel loads current config on mount
The scoring config panel SHALL call `loadScoring()` on mount and display the returned `Scoring` object's values in editable form fields. Sections within the panel SHALL be collapsed by default so that all sections are reachable without scrolling.

#### Scenario: Panel shows loaded config
- **WHEN** the scoring config panel mounts
- **THEN** `GET /api/scoring` is called
- **THEN** form fields display the returned values (budget range, bedrooms, bathrooms, square footage, importance toggles, POI radius, commute destination/time)
- **THEN** section groups are collapsed by default

#### Scenario: Panel shows default config when API fails
- **WHEN** `GET /api/scoring` fails
- **THEN** form fields display `getDefaultScoring()` values
- **THEN** the panel indicates config is local-only (not synced)

### Requirement: Scoring config panel displays all Scoring fields
The scoring config panel SHALL provide form controls for every field in the `Scoring` type:
- `budgetMin`, `budgetMax` (number inputs)
- `squareFeetMin`, `squareFeetIdeal` (number inputs)
- `bedroomsMin`, `bedroomsMax` (number inputs)
- `bathroomsMin`, `bathroomsMax` (number inputs)
- `elevatorImportance`, `laundryImportance`, `doormanImportance`, `liveInSuperImportance`, `dishwasherImportance` (select dropdowns with `must_have` displayed as "Required", `nice_to_have` displayed as "Preferred", `dont_care` displayed as "Don't Care")
- `laundryInUnitPreferred` (checkbox)
- `poiRadiusMiles` (number input)
- `commuteDestination` (text input with place autocomplete)
- `commuteArriveByHour`, `commuteArriveByMinute` (number inputs, 24h)

All number inputs SHALL have programmatically associated labels via `htmlFor` or `aria-labelledby`.

#### Scenario: All fields are editable
- **WHEN** a user opens the scoring config panel
- **THEN** every Scoring field is displayed as an editable form control
- **THEN** changing any field triggers a debounced save

#### Scenario: Feature importance labels are non-misleading
- **WHEN** a user views feature importance dropdowns
- **THEN** the option for `must_have` is displayed as "Required"
- **THEN** the option for `nice_to_have` is displayed as "Preferred"
- **THEN** the option for `dont_care` is displayed as "Don't Care"

#### Scenario: Number inputs have accessible labels
- **WHEN** a screen reader encounters a budget/bedroom/bathroom/sqft spinbutton
- **THEN** the input has a programmatically associated label describing its purpose
