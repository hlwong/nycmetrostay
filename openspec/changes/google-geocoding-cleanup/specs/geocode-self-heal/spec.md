# geocode-self-heal Specification

## Purpose

Automatically backfill missing Google Place IDs for apartments that were geocoded before the Google Geocoding migration (by Geoapify or Nominatim) without requiring manual user intervention.

## ADDED Requirements

### Requirement: Apartments missing Place IDs self-heal on refresh

The backend SHALL re-geocode any apartment that has non-zero coordinates and an empty `GooglePlaceID` when the geocode refresh domain is invoked. The existing geocode cache (24h TTL) SHALL prevent redundant API calls for apartments that were recently geocoded.

#### Scenario: Pre-migration apartment gets Place ID on refresh

- **WHEN** an apartment has `latitude: 40.726`, `longitude: -73.985`, and `googlePlaceID: ""` (geocoded pre-migration by Geoapify)
- **AND** the geocode refresh domain is invoked for this apartment
- **AND** Google Geocoding API returns `place_id: "ChIJ..."` for the apartment's address
- **THEN** the apartment's `googlePlaceID` is updated to `"ChIJ..."` in the database
- **AND** the `geocodedAt` timestamp is updated

#### Scenario: Already-healed apartment skips re-geocode

- **WHEN** an apartment has a non-empty `googlePlaceID` and coordinates
- **AND** the geocode cache contains a non-expired entry for this address
- **THEN** the cached result is returned without calling Google Geocoding API
- **AND** no duplicate API call is made

#### Scenario: Nominatim-fallback apartment with no Place ID self-heals

- **WHEN** an apartment was geocoded by Nominatim (has coordinates, no Place ID)
- **AND** Google Geocoding API is available
- **AND** the geocode refresh domain is invoked
- **THEN** the apartment is re-geocoded via Google Geocoding API
- **AND** a Place ID is obtained and stored

#### Scenario: Self-heal respects cache TTL

- **WHEN** an apartment was re-geocoded within the last 24 hours
- **AND** the geocode cache still holds a valid entry for this address
- **THEN** no additional Google Geocoding API call is made
- **AND** the cached result (including Place ID) is returned
