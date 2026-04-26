# Route-Based Location Scoring — Delta

## ADDED Requirements

### Requirement: "Park" SHALL be classified as a context-only POI category

The system SHALL classify OpenStreetMap features tagged with
`leisure="park"` as the "park" POI category. Parks are displayed in the
nearby POI context but SHALL NOT influence `Location Fit` scoring.

#### Scenario: Parks are included in POI display context

- **WHEN** the system queries nearby POIs and encounters `leisure="park"`
  features
- **THEN** they are counted under the "park" category in the display
  result

### Requirement: Batch refresh SHALL default empty domains to ALL domains

The batch refresh endpoint SHALL treat an empty `domains` array the same
as a single-apartment refresh: default to refreshing all domains
(vendor, geocode, commute, subway, POI). This ensures consistent
behavior between single and batch operations.

#### Scenario: Empty domains array triggers full refresh

- **WHEN** a user sends a batch refresh request with `"domains": []`
- **THEN** all refresh domains are processed for each apartment

### Requirement: Batch refresh error messages SHALL identify failed domains

When a batch refresh encounters external lookup failures for some
domains but succeeds for others, the per-item error message SHALL list
which domains failed rather than using a generic "some external lookups
failed" message.

#### Scenario: Partial failure lists specific domains

- **WHEN** a batch refresh succeeds for commute and subway but fails for
  POI
- **THEN** the error message for that item mentions "poi" as a failed
  domain

#### Scenario: Full failure lists all domains

- **WHEN** a batch refresh fails for all domains on an apartment
- **THEN** the error message lists all failed domains
