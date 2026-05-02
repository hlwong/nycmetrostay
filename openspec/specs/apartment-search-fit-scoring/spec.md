# apartment-search-fit-scoring Specification

## Purpose
TBD - created by archiving change fix-backend-spec-gaps. Update Purpose after archive.
## Requirements
### Requirement: Recompute derived scores on read to prevent stale data

The system SHALL recompute `Search Fit Score`, `Location Fit`,
`Apartment Spec Fit`, `Review Adjustment`, `Final Decision Score`,
`Must Have State`, and `Confidence` from the stored payloads and current
preferences each time an apartment is read from the database.

Stored score columns SHALL be treated as a cache that is regenerated on
read rather than as the source of truth. This prevents divergence if the
database is modified outside the normal API path or if preferences
change between writes.

#### Scenario: Recomputed scores match current preferences

- **WHEN** a user updates preferences and then lists apartments
- **THEN** each apartment's scores reflect the new preferences even
  without an explicit refresh

#### Scenario: Recomputed scores are consistent with stored payloads

- **WHEN** an apartment has stored scoring payloads and current ratings
- **THEN** the returned scores match what `scoring.Apply()` would
  produce from those inputs

### Requirement: WithinTenMinSubway is display-only, not scoring

The system SHALL compute `WithinTenMinSubway` as a boolean indicating
whether the nearest subway walk is 10 minutes or less. This flag SHALL
be available for display purposes but SHALL NOT independently modify any
score calculation beyond what the subway time band already captures.

The subway time band scoring inherently rewards proximity (<= 4 minutes
receives maximum subway time points), so the 10-minute flag serves as a
display aid rather than an additional scoring modifier.

#### Scenario: WithinTenMinSubway is correctly computed for display

- **WHEN** an apartment has nearest subway time of 8 minutes
- **THEN** `WithinTenMinSubway` is `true`

#### Scenario: WithinTenMinSubway is false for distant subway

- **WHEN** an apartment has nearest subway time of 14 minutes
- **THEN** `WithinTenMinSubway` is `false`

