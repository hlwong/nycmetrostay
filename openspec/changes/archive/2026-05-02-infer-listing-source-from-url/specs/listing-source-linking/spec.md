## ADDED Requirements

### Requirement: Recognized listing URLs SHALL infer source metadata on save
When the system creates or updates an apartment with a recognized `listingUrl`, it SHALL derive `sourceName` and `sourceListingId` from that URL and persist the inferred values alongside the raw URL.

#### Scenario: StreetEasy URL populates source metadata
- **WHEN** a user saves an apartment whose `listingUrl` matches a recognized StreetEasy pattern
- **THEN** the system SHALL persist `sourceName` as `StreetEasy`
- **AND THEN** the system SHALL persist a non-empty `sourceListingId`
- **AND THEN** the system SHALL preserve the raw `listingUrl`

#### Scenario: Updating the listing URL recomputes provider identity
- **WHEN** a user updates an apartment so the `listingUrl` changes from one recognized provider pattern to another
- **THEN** the system SHALL recompute `sourceName` and `sourceListingId` from the new URL
- **AND THEN** the system SHALL not retain the previous provider identity when it no longer matches the saved URL

### Requirement: Unrecognized listing URLs SHALL not invent source identity
When the system receives a `listingUrl` it cannot recognize, it SHALL preserve the raw URL and SHALL NOT guess a provider identity.

#### Scenario: Unknown provider leaves source fields blank
- **WHEN** a user saves an apartment with a `listingUrl` that does not match any recognized provider pattern
- **THEN** the system SHALL preserve the raw `listingUrl`
- **AND THEN** the system SHALL leave `sourceName` empty
- **AND THEN** the system SHALL leave `sourceListingId` empty

### Requirement: Source displays SHALL surface inferred provider identity
When an apartment has inferred source metadata, the board and drawer source displays SHALL show that provider identity using the existing source fields.

#### Scenario: Board and drawer show inferred source identity
- **WHEN** an apartment has `sourceName` and `sourceListingId` populated from a recognized `listingUrl`
- **THEN** the board SHALL render the source identity
- **AND THEN** the shared drawer SHALL render the same source identity
- **AND THEN** the UI SHALL still preserve the raw listing link for navigation

