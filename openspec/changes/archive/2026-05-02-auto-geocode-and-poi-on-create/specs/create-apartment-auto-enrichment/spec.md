## ADDED Requirements

### Requirement: Newly created apartments SHALL be automatically enriched with geocode and POI data
The system SHALL, after a successful create request for a new apartment, automatically request geocode refresh for that apartment and then automatically request POI refresh once coordinates are available.

#### Scenario: New apartment is created and auto-enrichment starts
- **WHEN** a user creates a new apartment successfully
- **THEN** the system requests geocode refresh for that apartment
- **THEN** after geocode succeeds, the system requests POI refresh for that same apartment

#### Scenario: Existing apartment edits do not trigger create-time auto-enrichment
- **WHEN** a user updates an existing apartment instead of creating a new one
- **THEN** the system does not start the create-time automatic geocode and POI enrichment flow

### Requirement: Automatic enrichment SHALL not block apartment creation
The system SHALL complete apartment creation even if automatic geocode or POI enrichment fails. A failure in the automatic enrichment flow SHALL leave the apartment available for manual refresh.

#### Scenario: Geocode or POI refresh fails after create
- **WHEN** automatic geocode or POI refresh fails after a successful create
- **THEN** the apartment remains saved in the board
- **THEN** the user can still refresh that apartment manually later

#### Scenario: Partial enrichment still leaves a usable apartment record
- **WHEN** geocode succeeds but POI refresh fails
- **THEN** the apartment remains visible with the geocoded coordinates that succeeded
- **THEN** the failed POI enrichment is surfaced as a non-blocking issue

### Requirement: The map snapshot SHALL be invalidated or refreshed after create-time enrichment
The system SHALL ensure the cached map snapshot does not stay stale after a newly created apartment has been auto-enriched, so the next map load can reflect the new coordinates and POI data.

#### Scenario: Newly enriched apartment becomes visible on the next map load
- **WHEN** automatic geocode and POI enrichment completes for a newly created apartment
- **THEN** the cached map snapshot is invalidated or refreshed
- **THEN** the next time the user opens the map, the new apartment can appear without requiring a manual map refresh

#### Scenario: Cached browser snapshot does not hide newly enriched map data forever
- **WHEN** the browser had previously cached map data before the apartment was created
- **THEN** the post-create enrichment flow ensures that cache is no longer treated as authoritative for the next map render
