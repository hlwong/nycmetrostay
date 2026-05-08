# interactive-map-view Delta Spec

## MODIFIED Requirements

### Requirement: POI data SHALL be properly unwrapped from API response envelope

The `fetchMapData()` API returns data in the standard `{ data: [...] }` envelope pattern. The frontend SHALL destructure the `data` array from the response before processing, rather than treating the full response object as an array. Both the initial fetch and staleness refresh SHALL correctly unwrap the response.

#### Scenario: POI markers render after initial fetch

- **WHEN** the map loads and `fetchMapData()` returns POI data in the `{ data: [...] }` envelope
- **THEN** POI markers SHALL render on the map for apartments with POI data
- **AND** the POI legend SHALL display category counts

#### Scenario: POI markers render after staleness refresh

- **WHEN** a stale apartment is selected and `fetchMapData()` is called again
- **THEN** POI markers SHALL update with fresh data
- **AND** the response SHALL be correctly unwrapped from the `{ data: [...] }` envelope
