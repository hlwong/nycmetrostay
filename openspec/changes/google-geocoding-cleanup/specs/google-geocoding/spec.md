# google-geocoding Specification (Delta)

## MODIFIED Requirements

### Requirement: Raw geocoding payload is not stored

The system SHALL NOT persist the raw JSON response from Google Geocoding API. The `GeocodePayloadJSON` column SHALL be retained in the schema but SHALL always be set to the empty string. Structured fields (lat, lng, formatted_address, place_id) SHALL be stored instead.

#### Scenario: GeocodePayloadJSON always empty

- **WHEN** a geocode refresh completes successfully via any provider (Google or Nominatim)
- **THEN** the `GeocodePayloadJSON` field is set to the empty string `""`
- **AND** no raw API response data is persisted
- **AND** the column is retained in the apartment schema (not dropped)
