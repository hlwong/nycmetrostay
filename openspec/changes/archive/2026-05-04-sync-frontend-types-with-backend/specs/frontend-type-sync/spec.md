## ADDED Requirements

### Requirement: Frontend-v2 Apartment numeric fields SHALL match backend type semantics
The frontend-v2 `Apartment` interface SHALL declare `rent`, `bedrooms`, `bathrooms`, and `squareFeet` as `number` (not `number | null`), matching the backend's float64 columns with default 0.

When the backend returns these fields, a value of `0` SHALL be treated by the frontend-v2 as "unknown / not yet populated" — never as an actual numeric value.

#### Scenario: formatCurrency treats zero rent as unknown
- **WHEN** `formatCurrency(0)` is called (backend returned rent=0)
- **THEN** it returns `"Unknown"` rather than `"$0"`

#### Scenario: formatCount treats zero bedrooms/bathrooms/sqft as unknown
- **WHEN** `formatCount(0, 'bd')` or `formatCount(0, 'sq ft')` is called
- **THEN** it returns `"Unknown"` rather than `"0 bd"` or `"0 sq ft"`

#### Scenario: Vendor suggestion merge applies when local value is zero
- **WHEN** an apartment has `rent = 0` (from backend) and a vendor suggestion with `rent = 3500`
- **THEN** `applyVendorSuggestion()` returns the suggested rent value, not zero

### Requirement: Frontend-v2 ComputedBreakdown SHALL include all scoring detail fields
The frontend-v2 `ComputedBreakdown` interface SHALL declare the following numeric fields returned by the backend's scoring layer:
- `budgetPoints`, `bedroomPoints`, `bathroomPoints`, `squareFootagePoints`: number (float)
- `elevatorPoints`, `laundryPoints`, `dishwasherPoints`, `doormanPoints`, `liveInSuperPoints`: number (float)

These fields SHALL be available on the apartment's computed object after any refresh or score update.

#### Scenario: Scoring detail fields are accessible from frontend-v2 code
- **WHEN** an apartment is loaded via API and scoring has been applied
- **THEN** `apartment.computed.budgetPoints`, `apartment.computed.elevatorPoints`, etc. are available as number values
