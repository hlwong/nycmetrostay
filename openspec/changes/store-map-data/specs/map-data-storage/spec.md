## ADDED Requirements

### Requirement: POI points are stored per apartment

The system SHALL store individual POI locations from Overpass queries in a `poi_points` table, indexed by apartment.

#### Scenario: POI points persisted after refresh
- **WHEN** an apartment's POI data is refreshed via the Overpass handler
- **THEN** individual POI features (name, type, latitude, longitude, distance_m) are inserted into `poi_points` with the apartment's ID

#### Scenario: Old POI points replaced on refresh
- **WHEN** POI data is refreshed for an apartment that already has POI points
- **THEN** previous POI points for that apartment are deleted before new ones are inserted

#### Scenario: POI points capped per category
- **WHEN** Overpass returns more than 20 features for a single category (e.g., 40 restaurants)
- **THEN** only the 20 nearest features are stored

### Requirement: Commute route polyline is stored per apartment

The system SHALL store the commute route polyline and metadata when the Directions API returns it.

#### Scenario: Route polyline persisted after commute refresh
- **WHEN** an apartment's commute is refreshed and Google Directions returns a route
- **THEN** the encoded polyline string and route metadata (duration, distance, step count) are stored on the apartment

#### Scenario: Route stored as NULL when unavailable
- **WHEN** commute refresh fails or no route is returned
- **THEN** the route polyline field remains NULL and no stale data is kept

### Requirement: Map data endpoint returns all spatial data

The system SHALL provide a `GET /api/map-data` endpoint returning apartments with their POI points and route data.

#### Scenario: Map data returned for all apartments
- **WHEN** a client calls `GET /api/map-data`
- **THEN** the response includes each apartment's id, address, latitude, longitude, poi_points array, and route_polyline object

#### Scenario: Apartments with no map data still appear
- **WHEN** an apartment has no POI points or no route polyline
- **THEN** it appears in the response with empty `poi_points: []` and `route_polyline: null`

#### Scenario: Map data endpoint uses envelope format
- **WHEN** a client calls `GET /api/map-data`
- **THEN** the response is wrapped in `{ "data": { ...mapData } }` matching the frontend envelope convention

### Requirement: Staleness uses existing timestamps

The system SHALL reuse existing `POIDisplayRefreshedAt` (for POI) and `CommuteRefreshedAt` (for route) to support frontend freshness indicators — no new timestamp columns.

#### Scenario: POI freshness maps to existing timestamp
- **WHEN** POI data is fetched via poiDisplay and stored
- **THEN** `POIDisplayRefreshedAt` is already set by the existing refresh handler and is available for freshness computation

#### Scenario: Route freshness maps to existing timestamp
- **WHEN** commute route is fetched and polyline is stored
- **THEN** `CommuteRefreshedAt` is already set by the existing refresh handler and is available for freshness computation

#### Scenario: POI points stored from poiDisplay only, not poiScoring
- **WHEN** both poiScoring and poiDisplay Overpass queries run for an apartment
- **THEN** individual POI points are stored only from the poiDisplay result to avoid duplicates

### Requirement: Per-apartment map data refresh endpoint

The system SHALL provide a `POST /api/apartments/:id/refresh-map-data` endpoint to re-fetch POI and route data for a single apartment.

#### Scenario: Single apartment map data refreshed
- **WHEN** a client calls `POST /api/apartments/3/refresh-map-data`
- **THEN** Overpass (poiDisplay) and Directions are called for apartment 3 and POI points + route polyline are stored

#### Scenario: Route polyline stored with encoding precision
- **WHEN** a route polyline is stored from Google Directions
- **THEN** the stored JSON includes the encoded string and precision level (default 1 for 5-digit) for accurate frontend decoding
