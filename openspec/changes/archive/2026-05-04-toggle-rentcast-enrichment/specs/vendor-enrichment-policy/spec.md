## ADDED Requirements

### Requirement: Vendor enrichment is optional and explicitly gated
The system SHALL treat vendor enrichment as an optional capability controlled by policy rather than as a baseline refresh behavior.

#### Scenario: Backend policy disables live vendor enrichment
- **WHEN** vendor enrichment is disabled by backend configuration
- **THEN** requests that would otherwise fetch live vendor data SHALL not call RentCast
- **AND THEN** the system SHALL surface vendor enrichment as unavailable rather than silently attempting it

#### Scenario: Cached vendor payload remains usable when policy is disabled
- **WHEN** an apartment already has persisted vendor payload data and vendor enrichment is later disabled
- **THEN** the UI SHALL still display that cached advisory vendor data
- **AND THEN** the user MAY still apply that advisory data without triggering a new vendor fetch

### Requirement: Vendor enrichment is never part of implicit map or default refresh flows
The system SHALL isolate vendor enrichment from default refresh behavior and from all map-origin refresh paths.

#### Scenario: Empty-domain refresh does not imply vendor enrichment
- **WHEN** a refresh request omits explicit domains
- **THEN** the system SHALL not include `vendor` in the implied refresh-domain set

#### Scenario: Map-origin refresh excludes vendor enrichment
- **WHEN** the user refreshes from any map-origin UI including the map tab or map-opened drawer
- **THEN** the request SHALL not include the `vendor` domain
- **AND THEN** no RentCast call SHALL be triggered by that flow

### Requirement: Listing URL provenance remains distinct from vendor enrichment
The system SHALL preserve deterministic source inference from listing URLs without treating that behavior as a live vendor-enrichment substitute.

#### Scenario: Recognized listing URL still sets source identity without RentCast
- **WHEN** a user saves an apartment with a recognized provider URL while vendor enrichment is disabled
- **THEN** the system SHALL still infer and persist `sourceName` and `sourceListingId`
- **AND THEN** the system SHALL not interpret that inference as a live vendor fetch
