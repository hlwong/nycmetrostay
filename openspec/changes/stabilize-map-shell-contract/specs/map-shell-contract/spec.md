## ADDED Requirements

### Requirement: Map tab uses the shell apartment set as its canonical identity source
The system SHALL treat the App shell apartment array as the canonical identity set for map rendering, refresh requests, and drawer interactions.

#### Scenario: Divergent cached map IDs are ignored
- **WHEN** the cached map snapshot contains apartment IDs that are not present in the current shell apartment set
- **THEN** those map entries are ignored or invalidated before pins, POIs, routes, or refresh actions are rendered

#### Scenario: Drawer opens only for current shell apartments
- **WHEN** the user clicks a map pin or a POI action
- **THEN** the shared drawer opens the apartment record from the current shell apartment set
- **AND THEN** no interactive map element is rendered for an apartment that the shell cannot resolve

### Requirement: Map-data reads are reconciled against the shell apartment set
The system SHALL scope map-data API reads to the current shell apartment IDs and SHALL reconcile the response before rendering or caching it.

#### Scenario: Map-data request is scoped to the current shell IDs
- **WHEN** the map loads backend data for shell apartments `1` and `2`
- **THEN** the request to `GET /api/map-data` includes those shell apartment IDs explicitly
- **AND THEN** the backend response identifies the requested IDs alongside the returned map rows

#### Scenario: Backend reports missing apartments explicitly
- **WHEN** the map requests backend map data for shell apartments and some of those apartments do not exist in the backend or do not have a current map snapshot
- **THEN** the backend response includes those IDs in `missingApartmentIds`
- **AND THEN** the frontend-v2 surfaces that mismatch explicitly instead of inventing replacement geometry

#### Scenario: Unexpected map rows are rejected
- **WHEN** the backend response contains a map apartment ID that was not requested by the shell
- **THEN** the frontend-v2 treats the response as a contract failure
- **AND THEN** the frontend-v2 invalidates the map cache and does not render the unexpected apartment

### Requirement: Map viewport labels reflect filter/sort state consistently
The system SHALL display an explicit label on the map viewport that tells the user the current state of the results filter. The label SHALL use these values:

- **"Active"** — no filters or search applied, all shell apartments visible
- **"Filtered view"** — one or more filters active (bedrooms, cost range, amenities, transit, exclusions, or search text)
- **"Local preview"** — map is rendering from local shell data without backend sync (defined in the three-state policy)
- **"No backend snapshot"** — backend returned empty map data for the current apartment set (defined in the three-state policy)

The label SHALL update whenever any filter, search, or sort state changes.

#### Scenario: Applying a filter updates the viewport label
- **WHEN** a user applies any filter (bedrooms, cost, amenities, transit, exclusions, or search text)
- **THEN** the map viewport label changes from "Active" to "Filtered view"

#### Scenario: Clearing all filters restores the Active label
- **WHEN** a user clears all active filters and search text
- **THEN** the map viewport label returns to "Active"

#### Scenario: Sorting does not change the filter label
- **WHEN** a user changes sort order (featured, price, score) without applying filters
- **THEN** the map viewport label remains "Active" (sorting is not filtering)

### Requirement: Map source state follows a three-state policy
The system SHALL distinguish between local shell preview, empty backend map state, and invalid divergent cache state.

#### Scenario: Local-only shell apartments appear as a preview map
- **WHEN** the board is running from cached or demo shell apartments and some of those apartments have coordinates
- **THEN** the map renders only those current shell apartments as a local preview
- **AND THEN** the UI labels the map as `Local preview`
- **AND THEN** backend map refresh actions are disabled or explained as unavailable for that state

#### Scenario: Empty backend map response stays explicit for API-backed shell state
- **WHEN** the shell apartment set is API-backed and `GET /api/map-data` returns an empty list for the current session
- **THEN** the UI shows an explicit `No backend snapshot` state
- **AND THEN** the UI does not replace that state with shell-derived preview geometry or unrelated hard-coded apartment geometry

#### Scenario: Divergent cached map state is invalidated
- **WHEN** the cached map snapshot contains apartment IDs outside the current shell apartment set
- **THEN** that cached map state is invalidated before render
- **AND THEN** the UI falls through to either local preview or explicit empty backend-map handling based on the current shell source mode

#### Scenario: Cached map snapshot records its shell identity set
- **WHEN** the frontend-v2 persists a map snapshot for later reuse
- **THEN** it stores the shell apartment IDs that produced that snapshot
- **AND THEN** future loads validate that metadata before trusting the cached rows

### Requirement: Spatial geometry and hit-testing are owned by Leaflet layers
The system SHALL render apartment pins, POIs, routes, and territory shapes through Leaflet-managed layers instead of a custom absolute-positioned DOM overlay.

#### Scenario: Pin placement follows map pan and zoom
- **WHEN** the user pans or zooms the map
- **THEN** apartment pins, POIs, routes, and territory shapes remain anchored to their geographic coordinates through Leaflet layer updates

#### Scenario: Overlay interaction does not block normal map drag behavior
- **WHEN** the user drags or zooms around non-interactive map space
- **THEN** the map responds through normal Leaflet interaction handling
- **AND THEN** only the rendered marker or popup targets capture pointer events

### Requirement: Provider boundaries for map rendering and map enrichment are explicit
The system SHALL distinguish frontend-v2 map rendering providers from backend enrichment providers so API keys and external dependencies are attributable to the correct layer.

#### Scenario: Frontend-v2 map rendering does not depend on Google Maps
- **WHEN** the user opens the map tab
- **THEN** the frontend-v2 renders the map with Leaflet-managed layers and OpenStreetMap tiles
- **AND THEN** no frontend-v2 Google Maps SDK or Google map widget is required for that render path

#### Scenario: Google Maps key is backend-only for commute enrichment
- **WHEN** a backend refresh requests `commute` or `map_data`
- **THEN** any configured `GOOGLE_MAPS_API_KEY` is used only by backend commute-routing logic
- **AND THEN** the resulting commute duration and route polyline are exposed to the frontend-v2 only through persisted API DTOs

### Requirement: Map refresh surfaces backend mismatch instead of silently masking it
The system SHALL surface backend map-data mismatch and refresh failures explicitly.

#### Scenario: Map-origin drawer refresh uses map_data only
- **WHEN** the shared apartment drawer is opened from the map tab and the user clicks `Refresh map data`
- **THEN** the frontend-v2 requests only the `map_data` refresh domain for that apartment
- **AND THEN** the action does not inherit broader board refresh domains such as `vendor`, `geocode`, `subway`, or `poi`

#### Scenario: Refresh reports missing backend apartments
- **WHEN** a map refresh request returns one or more `not found` results for the requested apartment IDs
- **THEN** the UI shows an explicit failure or partial-failure state
- **AND THEN** stale map cache entries for those missing apartments are invalidated

#### Scenario: Empty backend map data after refresh does not promote unrelated demo geometry
- **WHEN** a successful refresh is followed by `GET /api/map-data` returning an empty list
- **THEN** the UI reports that `No backend snapshot` exists for the current apartment set
- **AND THEN** the map does not silently swap to unrelated demo apartments

#### Scenario: Runtime payload validation rejects malformed map data
- **WHEN** the frontend-v2 receives a map-data payload with missing envelope fields, malformed nested objects, or POI rows whose `apartmentId` does not match the parent apartment
- **THEN** the frontend-v2 treats the payload as a contract failure
- **AND THEN** the UI shows an explicit error state instead of rendering partial or fallback geometry
