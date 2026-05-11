# transit-poi-fetching Specification

## Purpose

Fetch transit stations and stops from Overpass during POI display refresh and classify them as distinct transit sub-types for the existing Transit map layer.

## ADDED Requirements

### Requirement: Overpass query includes transit nodes

The POI display Overpass query SHALL include `railway=station`, `public_transport=stop_position`, and `highway=bus_stop` nodes within the radius. Transit nodes SHALL be fetched in the same query as shop/amenity/tourism/leisure/sport/aeroway nodes (no separate API call).

#### Scenario: Subway station fetched via Overpass

- **WHEN** a POI display refresh runs within 1 mile of an apartment near Grand Central
- **THEN** the Overpass query includes `node(around:…)[railway=station]`
- **AND** Grand Central Terminal appears in the results with tags `railway=station`, `station=subway`

#### Scenario: Bus stop fetched via Overpass

- **WHEN** a POI display refresh runs within 1 mile of an apartment
- **THEN** the Overpass query includes `node(around:…)[highway=bus_stop]`
- **AND** nearby bus stops appear in the results

#### Scenario: Transit nodes do not increase API call count

- **WHEN** a POI display refresh runs
- **THEN** the Overpass API is called exactly once per refresh cycle
- **AND** transit nodes are included in the same response as other POI nodes

### Requirement: Transit POIs classified into sub-types

The backend SHALL classify transit POIs into distinct types: `subway` for subway stations, `train` for other rail stations, and `bus` for bus stops. All transit sub-types SHALL route to the frontend's Transit category layer.

#### Scenario: Subway station classified as subway

- **WHEN** an Overpass node has `railway=station` and `station=subway` tags
- **THEN** `classifyPOI()` returns `"subway"`
- **AND** the frontend renders it in the Transit layer with `#3b82f6` (blue)

#### Scenario: Train station classified as train

- **WHEN** an Overpass node has `railway=station` but no `station=subway` tag (e.g., commuter rail like LIRR)
- **THEN** `classifyPOI()` returns `"train"`
- **AND** the frontend renders it in the Transit layer with `#3b82f6` (blue)

#### Scenario: Bus stop classified as bus

- **WHEN** an Overpass node has `highway=bus_stop` or `public_transport=stop_position` tags
- **THEN** `classifyPOI()` returns `"bus"`
- **AND** the frontend renders it in the Transit layer with `#3b82f6` (blue)

### Requirement: Transit POIs appear in map-data API response

The backend SHALL include transit-classified POI points in the `poiPoints` array of the `/api/map-data` response, alongside other POI categories.

#### Scenario: Transit POI in map-data response

- **WHEN** `/api/map-data` is called for an apartment near transit stations
- **THEN** the `poiPoints` array includes entries with `type: "subway"`, `type: "train"`, or `type: "bus"`
- **AND** each entry has `name`, `latitude`, `longitude`, `distanceM`, and `osmID` fields populated

### Requirement: Transit POIs exempt from Place ID resolution

Transit POIs SHALL NOT be sent to the Google Find Place API for Place ID resolution. The Place ID resolution guard SHALL skip POIs with `type` in `["subway", "train", "bus"]`.

#### Scenario: Subway station skips Place ID resolution

- **WHEN** a POI is classified as `type: "subway"`
- **THEN** no Find Place API call is made for this POI
- **AND** the POI's Google Maps URL falls back to OSM element or coordinates
