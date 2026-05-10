# google-geocoding Specification

## Purpose

Replace Geoapify with Google Geocoding API as the primary geocoding provider. Retain Nominatim as free fallback. Store Place IDs on apartments for deep-linked Google Maps URLs.

## ADDED Requirements

### Requirement: Google Geocoding is the primary geocoding provider

The backend SHALL use Google Geocoding API as the primary provider for address-to-coordinate resolution. Geoapify SHALL be removed. Nominatim SHALL be retained as a free fallback when Google is unreachable.

#### Scenario: Address geocoded via Google API

- **WHEN** an apartment is created with address "92 E 7th St"
- **THEN** the backend calls `https://maps.googleapis.com/maps/api/geocode/json?address=92+E+7th+St&key=KEY`
- **AND** extracts `lat`, `lng`, `formatted_address`, and `place_id` from the response
- **AND** stores all four values in the apartment record

#### Scenario: Geocoding failure returns error

- **WHEN** Google Geocoding API returns an error status
- **THEN** the geocoding domain is marked as failed
- **AND** the apartment retains any previously geocoded coordinates

#### Scenario: Nominatim fallback when Google fails

- **WHEN** Google Geocoding API returns an error or is unreachable
- **THEN** the backend retries with Nominatim
- **AND** stores coordinates and formatted address from Nominatim
- **AND** marks the apartment as having no Place ID (not available from Nominatim)

### Requirement: Apartment stores Google Place ID

The apartment model SHALL include a `googlePlaceID` field populated from the geocoding response.

#### Scenario: Place ID stored on geocode

- **WHEN** Google Geocoding returns `place_id: "ChIJ..."` for a successful geocode
- **THEN** the apartment model stores the Place ID
- **AND** the Place ID is surfaced in the API response as `googlePlaceId`

### Requirement: Raw geocoding payload is not stored

The system SHALL NOT persist the raw JSON response from Google Geocoding API. The `GeocodePayloadJSON` column SHALL be retained in the schema but SHALL always be set to the empty string. Structured fields (lat, lng, formatted_address, place_id) SHALL be stored instead.

#### Scenario: GeocodePayloadJSON always empty

- **WHEN** a geocode refresh completes successfully via any provider (Google or Nominatim)
- **THEN** the `GeocodePayloadJSON` field is set to the empty string `""`
- **AND** no raw API response data is persisted
- **AND** the column is retained in the apartment schema (not dropped)
