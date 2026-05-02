## ADDED Requirements

### Requirement: Map tab is accessible via tab navigation

The system SHALL provide a "Map" tab alongside the existing "Board" tab in the app header.

#### Scenario: Map tab visible in header
- **WHEN** the user views the app
- **THEN** a tab bar shows "Board" (default active) and "Map" options

#### Scenario: Switching to Map tab renders the map
- **WHEN** the user clicks the "Map" tab
- **THEN** the map view replaces the comparison board and a Leaflet map is initialized

### Requirement: Apartment pins are rendered on the map

The system SHALL display a pin marker for each apartment that has valid coordinates (latitude and longitude non-zero).

#### Scenario: Apartments with coordinates are pinned
- **WHEN** the map loads with apartments that have latitude/longitude
- **THEN** a pin marker is placed at each apartment's coordinate

#### Scenario: Apartments without coordinates are excluded
- **WHEN** an apartment has latitude=0 or longitude=0
- **THEN** no pin is rendered for it and a count is displayed ("X apartments not shown — no coordinates")

### Requirement: Pin borders reflect data freshness

The system SHALL color the pin border based on the age of the apartment's oldest data point.

#### Scenario: Fresh data shows green border
- **WHEN** all data for an apartment is less than 1 week old
- **THEN** the pin border is green

#### Scenario: Waning data shows yellow border
- **WHEN** the oldest data point is between 1 and 3 weeks old
- **THEN** the pin border is yellow

#### Scenario: Stale data shows red border
- **WHEN** the oldest data point is older than 3 weeks
- **THEN** the pin border is red

### Requirement: Pin click opens the existing apartment drawer

The system SHALL open the existing apartment detail drawer when a pin is clicked.

#### Scenario: Drawer opens on pin click
- **WHEN** the user clicks an apartment pin
- **THEN** the apartment drawer slides in with the full comparison data for that apartment

#### Scenario: Drawer is accessible from both Board and Map
- **WHEN** the user opens the drawer from either the Board tab or the Map tab
- **THEN** the same drawer component renders with the same apartment data (drawer state is owned by App, not by either tab)

### Requirement: Commute routes render based on detail mode

The system SHALL display commute routes differently based on the selected detail level.

#### Scenario: Territory mode shows radius circles
- **WHEN** detail mode is "Territory"
- **THEN** commute is shown as a circular radius around each apartment, sized proportionally to commute time

#### Scenario: Neighborhood mode shows dashed polylines
- **WHEN** detail mode is "Neighborhood" and cached route polyline exists
- **THEN** the route is drawn as a dashed line from the apartment to the commute destination

#### Scenario: Street mode shows solid polylines
- **WHEN** detail mode is "Street" and cached route polyline exists
- **THEN** the route is drawn as a solid line with the commute time label

#### Scenario: No route data shows circle fallback (if commute exists)
- **WHEN** detail mode is Neighborhood or Street but no route polyline is cached and commuteMinutes > 0
- **THEN** a radius circle is shown as fallback (same as Territory mode)

#### Scenario: No commute data shows no circle
- **WHEN** detail mode is Neighborhood or Street and commuteMinutes is 0
- **THEN** no circle or route is rendered for that apartment (pin only, gray freshness border)

### Requirement: POI layers are toggleable per category

The system SHALL provide toggle controls for at least 8 POI categories, allowing the user to show or hide each independently.

#### Scenario: POI toggles available
- **WHEN** the user views the map controls
- **THEN** checkboxes for Grocery, Pharmacy, Coffee, Restaurant, Gym, Park, Bar, and Subway are visible

#### Scenario: Toggling a layer shows/hides POI dots
- **WHEN** the user unchecks "Grocery"
- **THEN** grocery POI dots are removed from the map

#### Scenario: Default layers are on by default
- **WHEN** the map loads
- **THEN** Grocery, Pharmacy, Restaurant, Coffee, and Subway layers are checked; Gym, Park, and Bar are unchecked

### Requirement: Detail control has three explicit modes

The system SHALL provide a three-option control for [Territory] [Neighborhood] [Street] that the user selects explicitly.

#### Scenario: Mode selector visible
- **WHEN** the user views the map controls
- **THEN** a three-option toggle is visible with Territory selected by default

#### Scenario: Mode change updates map rendering
- **WHEN** the user switches from Territory to Neighborhood
- **THEN** the map updates to show dashed route polylines and individual POI dots

### Requirement: Map tiles are cached lazily in IndexedDB

The system SHALL cache map tiles in IndexedDB as the user zooms and pans, without bulk downloading on first load.

#### Scenario: Tiles cached on view
- **WHEN** the user pans or zooms the map
- **THEN** loaded tiles are stored in IndexedDB for subsequent visits

#### Scenario: Cached tiles used on reload
- **WHEN** the user revisits the map tab after a previous session
- **THEN** previously viewed tiles load from IndexedDB without network requests

### Requirement: Map auto-fits to show all apartment pins on load

The system SHALL set the map bounds to include all apartment pins when the map tab is first opened.

#### Scenario: Map fits all pins
- **WHEN** the map tab is opened
- **THEN** the map view is centered and zoomed to show all apartment pins within the viewport

### Requirement: Map data is loaded from browser IndexedDB before the backend

The system SHALL use the cached current map snapshot from browser IndexedDB when present and SHALL only fetch `GET /api/map-data` when the cache is empty or the user explicitly requests a refresh.

#### Scenario: Cached map data used on tab open
- **WHEN** the user opens the Map tab and cached map data exists
- **THEN** the cached data is used to render pins, POIs, and routes
- **AND THEN** no network request is made on tab open

#### Scenario: Cache miss bootstraps from backend
- **WHEN** the user opens the Map tab and no cached map data exists
- **THEN** a request is made to `GET /api/map-data`
- **AND THEN** the response is persisted to browser IndexedDB
- **AND THEN** the response is used to render pins, POIs, and routes

#### Scenario: Explicit refresh replaces cache
- **WHEN** the user clicks the map refresh button
- **THEN** the app fetches fresh map data from `GET /api/map-data`
- **AND THEN** the cached browser IndexedDB value is replaced with the fresh response

#### Scenario: Demo data used only when no cache and no backend data are available
- **WHEN** there is no cached map data and the backend is unavailable or returns an error
- **THEN** the map falls back to demo apartment coordinates with no POI dots or routes

#### Scenario: Polyline decoded with correct precision
- **WHEN** a cached route polyline is decoded for rendering
- **THEN** the decoder uses the precision level stored by the backend (default 1) to ensure accurate path rendering
