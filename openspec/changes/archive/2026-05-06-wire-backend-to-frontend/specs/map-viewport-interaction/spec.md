# map-viewport-interaction Specification (Delta)

## MODIFIED Requirements

### Requirement: Map tiles SHALL use Leaflet-owned OSM rendering
The map viewport SHALL render OpenStreetMap tiles via shadcn-map (Leaflet + React Leaflet). Apartment pins SHALL be anchored to real `latitude`/`longitude` coordinates using `<MapMarker position={[lat, lng]}>`. POI markers and route polylines SHALL come from `GET /api/map-data` response data.

#### Scenario: Map renders OSM tiles with coordinate-anchored pins
- **WHEN** the map tab is displayed
- **THEN** OpenStreetMap tile layers are rendered via Leaflet
- **THEN** each apartment pin is positioned at its real `latitude`/`longitude` coordinates
- **THEN** POI markers come from `fetchMapData()` response
- **THEN** route polylines come from `fetchMapData()` response

### Requirement: Score dials SHALL use temperature color scale
Each apartment pin SHALL display a `PinScoreDial` component showing its `searchFitScore` as a colored `Badge`. Colors use 4-stop HSL interpolation (red → orange → yellow → green based on score). Zoom-dependent rendering: score-only at zoom ≤ 14, score + truncated `addressInput` at zoom > 14.

#### Scenario: All pins show correct individual scores
- **WHEN** a user views the map with multiple apartments rendered as pins
- **THEN** each pin's PinScoreDial displays that apartment's own `searchFitScore` (e.g., 94, 86, 89, 92, 90)
- **THEN** NO pin shows an empty/zero gauge except when the underlying score is actually zero
- **THEN** score dials use interpolated temperature color scale producing distinct colors per score value
