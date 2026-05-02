# route-based-location-scoring Specification

## Purpose
TBD - created by archiving change fix-backend-spec-gaps. Update Purpose after archive.

## Requirements
### Requirement: Park SHALL be classified as a context-only POI category

The system SHALL classify OpenStreetMap features tagged with `leisure="park"` as the "park" POI category, and SHALL NOT include parks in `Location Fit` scoring.

#### Scenario: Parks are included in POI display context

- **WHEN** the system queries nearby POIs and encounters `leisure="park"`
  features
- **THEN** they are counted under the "park" category in the display
  result

### Requirement: Batch refresh SHALL default empty domains to ALL domains

The batch refresh endpoint SHALL treat an empty `domains` array the same as a single-apartment refresh by defaulting to all domains (vendor, geocode, commute, subway, POI).

#### Scenario: Empty domains array triggers full refresh

- **WHEN** a user sends a batch refresh request with `"domains": []`
- **THEN** all refresh domains are processed for each apartment

### Requirement: Batch refresh error messages SHALL identify failed domains

The per-item error message SHALL identify which domains failed when a batch refresh encounters external lookup failures for some domains but succeeds for others, rather than using a generic "some external lookups failed" message.

#### Scenario: Partial failure lists specific domains

- **WHEN** a batch refresh succeeds for commute and subway but fails for
  POI
- **THEN** the error message for that item mentions "poi" as a failed
  domain

#### Scenario: Full failure lists all domains

- **WHEN** a batch refresh fails for all domains on an apartment
- **THEN** the error message lists all failed domains

### Requirement: Score-driving nearest-item walking signals SHALL use route-based results
The system SHALL use route-based walking results for the score-driving nearest-item signals used by `Location Fit`.

The initial route-based nearest-item signals SHALL include:
- nearest subway access
- nearest grocery access
- nearest pharmacy access

#### Scenario: Nearest subway score uses route-based walking result
- **WHEN** the system computes nearest subway access for scoring
- **THEN** it uses a route-based walking result rather than a straight-line approximation

### Requirement: The system SHALL use candidate filtering before route-based nearest-item selection
The system SHALL fetch nearby candidates cheaply, rank them by simple proximity, and route only a limited candidate set before selecting the best routed result for score-driving nearest-item signals.

#### Scenario: Best routed grocery result comes from a limited candidate set
- **WHEN** the system computes nearest grocery access for scoring
- **THEN** it evaluates a limited nearby candidate set
- **THEN** it chooses the best routed result from that set as the scoring input

### Requirement: Essentials redundancy SHALL remain stable without requiring route-based counting for every POI
The system SHALL keep the essentials redundancy bonus based on a fixed scoring window and SHALL NOT require route-based counting for every grocery or pharmacy candidate.

#### Scenario: Redundancy remains fixed while nearest-item times become route-based
- **WHEN** the system computes `Daily Essentials`
- **THEN** nearest grocery and pharmacy inputs use route-based results
- **THEN** the redundancy bonus continues to use a fixed scoring window independent of full route-based counting

### Requirement: Legacy shared payload fallback for score-driving route inputs SHALL be transitional
The system SHALL treat legacy shared POI/subway payload fallback as migration behavior only.

When dedicated score-driving payloads exist for an apartment, score-driving route inputs SHALL be derived from those dedicated payloads and SHALL NOT read legacy shared payload fields for those inputs.

#### Scenario: Dedicated payloads suppress legacy fallback for scoring
- **WHEN** an apartment has dedicated subway or POI scoring payloads
- **THEN** route-based score-driving input derivation ignores legacy shared payload fields

