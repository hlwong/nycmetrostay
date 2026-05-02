## ADDED Requirements

### Requirement: Drawer state lifted to App level

The drawer open/close state SHALL be managed at the App level and passed to both Board and future MapTab components.

#### Scenario: Drawer available to Board
- **WHEN** the Board component needs to open the apartment drawer
- **THEN** it calls the `openDrawer` prop passed from App

#### Scenario: Drawer available to MapTab (future)
- **WHEN** the MapTab component needs to open the apartment drawer
- **THEN** it calls the same `openDrawer` prop passed from App

#### Scenario: Drawer overlays any active tab
- **WHEN** the drawer is open and user switches tabs
- **THEN** the drawer remains visible (renders outside tab content at App level)

### Requirement: Leaflet dependencies installed and styled

The project SHALL include Leaflet and its dependencies with proper CSS imports and container styles.

#### Scenario: Leaflet package available
- **WHEN** a component imports from `leaflet`
- **THEN** the import resolves without error

#### Scenario: Leaflet CSS loaded
- **WHEN** the app loads in the browser
- **THEN** Leaflet CSS is applied (map tiles render correctly, no missing style errors)

#### Scenario: Map container has proper styles
- **WHEN** a Leaflet map is rendered in a container
- **THEN** the container has explicit height and z-index to prevent marker rendering issues

### Requirement: Tab navigation between Board and Map

The App header SHALL include tab navigation toggling between Board (existing) and Map (placeholder).

#### Scenario: Board tab is default
- **WHEN** the app loads
- **THEN** the Board view is active and visible

#### Scenario: Map tab shows placeholder
- **WHEN** user clicks the Map tab
- **THEN** a placeholder or empty map container is shown (MapTab component added in Change C)

#### Scenario: Tab state persists on drawer open
- **WHEN** user opens the drawer from either tab
- **THEN** the active tab remains selected when drawer closes

### Requirement: Tile cache stores map tiles in IndexedDB

Map tiles SHALL be cached in IndexedDB using `idb-keyval` to persist tiles across sessions.
This requirement is owned by map-foundation; the interactive map view consumes the cached tile layer and only verifies the behavior in integration tests.

#### Scenario: Tiles cached on load
- **WHEN** the map loads tiles from OSM
- **THEN** each tile is stored in IndexedDB keyed by its full tile URL

#### Scenario: Cached tiles used on reload
- **WHEN** the map requests a tile already in IndexedDB
- **THEN** it loads from cache instead of making a network request

#### Scenario: Cache capped at 5000 tiles
- **WHEN** the cache exceeds 5000 tiles
- **THEN** the least recently used tiles are evicted to make room
