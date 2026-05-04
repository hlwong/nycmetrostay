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

#### Scenario: Coffee and bar categories remain distinct
- **WHEN** Overpass returns cafe and bar features for an apartment
- **THEN** the stored POI point type preserves those as `coffee` and `bar` rather than collapsing them into `restaurant`

### Requirement: Commute route polyline is stored per apartment

The system SHALL store the commute route polyline and metadata when the Directions API returns it.

#### Scenario: Route polyline persisted after commute refresh
- **WHEN** an apartment's commute is refreshed and Google Directions returns a route
- **THEN** the encoded polyline string and route metadata (duration, distance, step count) are stored on the apartment

#### Scenario: Route stored as NULL when unavailable
- **WHEN** commute refresh fails or no route is returned
- **THEN** the route polyline field remains NULL and no stale data is kept

### Requirement: Map data endpoint returns curated DTO

The system SHALL provide a `GET /api/map-data` endpoint returning a lean `MapDataApartment` DTO per apartment — not the full apartment object.

#### Scenario: Map DTO includes only map-relevant fields
- **WHEN** a client calls `GET /api/map-data`
- **THEN** each apartment in the response contains exactly: `id`, `addressInput`, `latitude`, `longitude`, `finalDecisionScore`, `commuteMinutes`, `POIDisplayRefreshedAt`, `CommuteRefreshedAt`, `GeocodedAt`, `poiPoints[]`, `routePolyline`

#### Scenario: Apartments with no map data still appear
- **WHEN** an apartment has no POI points or no route polyline
- **THEN** it appears in the response with empty `poiPoints: []` and `routePolyline: null`

#### Scenario: Map data endpoint uses envelope format
- **WHEN** a client calls `GET /api/map-data`
- **THEN** the response is wrapped in `{ "data": { ...mapData } }` matching the frontend-v2 envelope convention

### Requirement: Backend retains canonical snapshot history

The system SHALL keep apartment snapshots in the backend as the canonical source of truth, with only the current snapshot exposed to the map read path.

#### Scenario: Refresh creates a new current snapshot
- **WHEN** a client refreshes apartment map data successfully
- **THEN** the backend stores a new snapshot for that apartment and updates the current snapshot pointer

#### Scenario: Read path serves current snapshot only
- **WHEN** a client calls `GET /api/map-data`
- **THEN** the response is assembled from the current backend snapshot only

#### Scenario: Hidden history stays backend-only
- **WHEN** older snapshots exist for an apartment
- **THEN** they remain stored in the backend but are not exposed in the map DTO or UI

### Requirement: Staleness uses existing timestamps

The system SHALL reuse existing `POIDisplayRefreshedAt` (for POI) and `CommuteRefreshedAt` (for route) to support frontend-v2 freshness indicators — no new timestamp columns.

#### Scenario: POI freshness maps to existing timestamp
- **WHEN** POI data is fetched via poiDisplay and stored
- **THEN** `POIDisplayRefreshedAt` is already set by the existing refresh handler and is available for freshness computation

#### Scenario: Route freshness maps to existing timestamp
- **WHEN** commute route is fetched and polyline is stored
- **THEN** `CommuteRefreshedAt` is already set by the existing refresh handler and is available for freshness computation

#### Scenario: POI points stored from poiDisplay only, not poiScoring
- **WHEN** both poiScoring and poiDisplay Overpass queries run for an apartment
- **THEN** individual POI points are stored only from the poiDisplay result to avoid duplicates

#### Scenario: Subway stations stored as POI points
- **WHEN** subwayScoring query returns station candidates
- **THEN** each station is stored in `poi_points` with `type="subway"` (cap 20, sorted by distance)

### Requirement: Map data refresh via existing endpoint

The system SHALL support re-fetching POI and route data through the existing `POST /api/apartments/:id/refresh` endpoint using a new `map_data` domain.

#### Scenario: Map data refreshed via domain flag
- **WHEN** a client calls `POST /api/apartments/3/refresh` with `domains: ["map_data"]`
- **THEN** Overpass (poiDisplay) and Directions are called for apartment 3 and POI points + route polyline are stored

#### Scenario: map_data domain does not trigger scoring
- **WHEN** a client refreshes with `domains: ["map_data"]`
- **THEN** only poiDisplay (not poiScoring) is called, avoiding unnecessary scoring computation

#### Scenario: Route polyline stored with encoding precision
- **WHEN** a route polyline is stored from Google Directions
- **THEN** the stored JSON includes the encoded string and precision level (default 1 for 5-digit) for accurate frontend-v2 decoding
