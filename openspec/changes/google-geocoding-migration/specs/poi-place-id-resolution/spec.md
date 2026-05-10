# poi-place-id-resolution Specification

## Purpose

Resolve Overpass POI names to Google Place IDs via Find Place API during POI refresh. Cache Place IDs permanently in the POI table for building deep-linked Google Maps URLs.

## ADDED Requirements

### Requirement: POI Place IDs resolved during POI refresh

The backend SHALL call Google Find Place API for each POI that has a name tag from Overpass and no cached Place ID. Resolution SHALL be batched during the existing POI display refresh cycle.

#### Scenario: Place ID resolved for named POI

- **WHEN** a POI has a non-empty Overpass `name` tag (e.g., "Twilight Lounge") and coordinates (40.726, -73.985)
- **AND** no Place ID is cached for this POI
- **THEN** the backend calls Find Place API with `input=Twilight+Lounge&locationbias=circle:500@40.726,-73.985`
- **AND** stores the returned `place_id` in the POI record
- **AND** the Place ID is permanently cached in SQLite

#### Scenario: Generic category names are not resolved

- **WHEN** a POI has no Overpass `name` tag and uses a fallback category name (e.g., "Restaurant", "Pharmacy")
- **THEN** no Find Place API call is made
- **AND** the POI record stores NULL for Place ID

#### Scenario: Place ID not found falls back silently

- **WHEN** Find Place API returns no candidates
- **THEN** the POI record stores NULL for Place ID
- **AND** the frontend falls back to OSM element URL

#### Scenario: Already-resolved POI skips API call

- **WHEN** a POI already has a non-NULL Place ID from a prior refresh
- **THEN** no Find Place API call is made
- **AND** the existing Place ID is reused

### Requirement: POI model stores Google Place ID

The POIPoint model SHALL include a `googlePlaceID` field. The field SHALL be nullable and SHALL NOT be required for API responses.

#### Scenario: Place ID surfaced in API response

- **WHEN** a POI has a stored Place ID
- **THEN** the `/api/map-data` response includes `googlePlaceId` for that POI point

### Requirement: Frontend POI URL uses Place ID with fallback chain

The frontend SHALL build Google Maps URLs for POIs using: Place ID → OSM element ID → coordinates, in that order of preference.

#### Scenario: Place ID URL when available

- **WHEN** a POI has a non-null `googlePlaceId`
- **THEN** the Google Maps button links to `/search/?api=1&query=NAME&query_place_id=PLACE_ID`

#### Scenario: OSM fallback when no Place ID

- **WHEN** a POI has no `googlePlaceId` but has an `osmType` and `osmID`
- **THEN** the OSM button links to `/node/ID` or `/way/ID`

#### Scenario: Coordinate fallback when neither is available

- **WHEN** a POI has neither Place ID nor OSM element type
- **THEN** the OSM button links to `/?mlat=LAT&mlon=LON`
