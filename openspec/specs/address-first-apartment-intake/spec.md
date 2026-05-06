# address-first-apartment-intake Specification

## Purpose

The application SHALL allow apartment intake by address
## Requirements
### Requirement: The application SHALL allow apartment intake by address
The application SHALL allow a user to create an apartment draft from an address without requiring a listing URL, vendor lookup, or scrape.

The application SHALL allow a listing URL to be attached as optional provenance.

#### Scenario: Address-only intake remains valid
- **WHEN** a user enters an address without a listing URL
- **THEN** the application creates an apartment draft that can proceed to enrichment, scoring, and comparison

### Requirement: The application SHALL support optional enrichment of listing facts
The application SHALL support optional enrichment of apartment listing facts from one configured external source.

Imported listing facts SHALL remain editable before save, and user-confirmed values SHALL take precedence over imported values.

The application SHALL refresh vendor enrichment only when the user explicitly requests a refresh.

#### Scenario: Vendor enrichment runs only on explicit request
- **WHEN** a user creates or edits an apartment without requesting vendor refresh
- **THEN** the application reuses the most recent cached enrichment result if one exists
- **THEN** it does not automatically re-query the configured vendor

#### Scenario: Imported listing facts can be reviewed before use
- **WHEN** enrichment returns rent, bed or bath, square footage, or feature facts for an apartment draft
- **THEN** the application presents those facts for review before treating them as working truth

### Requirement: The application SHALL capture core apartment facts when available
The application SHALL support storing these apartment facts when available:
- `rent` (number)
- `squareFeet` (number)
- `bedrooms` (number)
- `bathrooms` (number)
- `elevator` (FeatureValue: `yes` | `no` | `unknown`)
- `laundry` (LaundryValue: `in_unit` | `in_building` | `none` | `unknown`)
- `doorman` (FeatureValue)
- `liveInSuper` (FeatureValue)
- `dishwasher` (FeatureValue)
- `sourceName` and `sourceListingId` (listing source metadata)

#### Scenario: Apartment facts can come from either import or manual entry
- **WHEN** a user saves an apartment after combining imported and manual facts
- **THEN** the application stores the resolved apartment facts in one normalized apartment record using backend field names

### Requirement: The application SHALL store only current resolved values and refresh metadata in v1
The application SHALL persist a normalized apartment record that includes:
- current resolved apartment facts
- source metadata
- one raw vendor payload blob when enrichment exists
- cached external result blobs as needed for scoring and display
- per-domain refresh timestamps
- top-level confidence
- must-have summary state
- hidden backend snapshot history for recovery and provenance

The initial version SHALL NOT require:
- full audit trail
- per-field provenance history

#### Scenario: A saved apartment keeps current truth without historical edit tracking
- **WHEN** a user saves or refreshes an apartment in the initial version
- **THEN** the application updates the current apartment record and refresh metadata while retaining hidden backend snapshots for recovery and provenance

### Requirement: The application SHALL remain usable when enrichment is partial or unavailable
If enrichment returns partial data or no usable data, the application SHALL preserve the apartment draft and any attached provenance such as listing URL.

The application SHALL allow the user to complete or correct listing facts manually.

The application SHALL preserve the latest successful enrichment result until the user explicitly refreshes that apartment.

#### Scenario: Enrichment failure does not block apartment creation
- **WHEN** enrichment returns no useful listing facts for an apartment draft
- **THEN** the apartment remains available for manual completion and later comparison

### Requirement: The application SHALL support explicit single-apartment refresh
The application SHALL allow a user to explicitly refresh one apartment's enrichment and derived external lookup results on demand.

#### Scenario: User refreshes one apartment on demand
- **WHEN** a user requests refresh for a specific apartment
- **THEN** the application re-runs the configured external lookups for that apartment and updates its cached results

