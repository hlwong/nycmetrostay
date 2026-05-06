# map-api-wiring Specification

## Purpose

The application SHALL wire the MapViewport component to consume POI point and route polyline data from `GET /api/map-data` instead of static mock data.

## ADDED Requirements

### Requirement: MapViewport fetches map data on mount
The MapViewport component SHALL call `fetchMapData()` on initial mount to retrieve POI points and route polylines for all visible apartments.

#### Scenario: Map data loads on mount
- **WHEN** the MapViewport component mounts
- **THEN** `GET /api/map-data` is called
- **THEN** returned `POIPoint[]` data is rendered as markers on the map
- **THEN** returned `RoutePolyline` data is rendered as polylines on the map

#### Scenario: Map data fetch failure is silent
- **WHEN** `fetchMapData()` fails (network error or API error)
- **THEN** the map renders with OSM tiles but no POI markers or route polylines
- **THEN** no error banner or toast is shown (map degrades gracefully)

### Requirement: Map data refreshes when selected apartment changes
When the selected apartment ID changes, the MapViewport SHALL re-fetch map data if the newly selected apartment's POI data is stale (based on `POIDisplayRefreshedAt`).

#### Scenario: Selecting an apartment with stale POI data triggers refresh
- **WHEN** a user selects an apartment whose `POIDisplayRefreshedAt` is more than 1 hour old or null
- **THEN** `fetchMapData()` is called to get fresh POI data
- **THEN** POI markers and polylines update to reflect the fresh data

#### Scenario: Selecting an apartment with fresh POI data does not re-fetch
- **WHEN** a user selects an apartment whose `POIDisplayRefreshedAt` is less than 1 hour old
- **THEN** no new API call is made
- **THEN** existing POI data is used for rendering

### Requirement: POI markers use backend POIPoint shape
POI markers rendered on the map SHALL use the backend `POIPoint` shape (`latitude`, `longitude`, `name`, `type`, `distanceM`) instead of the legacy `NearbyPOI` shape (`lat`, `lng`, `category`).

#### Scenario: POI markers render from backend data
- **WHEN** map data includes POI points for an apartment
- **THEN** each POI point is rendered as a marker at its `latitude`/`longitude`
- **THEN** marker tooltip shows `name` and `type`
- **THEN** marker color is determined by `type` (e.g., grocery = green, pharmacy = blue)

### Requirement: Route polylines use backend RoutePolyline shape
Route polylines rendered on the map SHALL use the backend `RoutePolyline` shape (`encoded`, `precision`, `duration`, `distance`, `stepsCount`) decoded from the encoded polyline string.

#### Scenario: Route polyline renders from backend data
- **WHEN** map data includes a route polyline for an apartment
- **THEN** the encoded polyline string is decoded to lat/lng coordinates
- **THEN** the decoded coordinates are rendered as a polyline layer on the map
- **THEN** the polyline uses the Leaflet polyline component
