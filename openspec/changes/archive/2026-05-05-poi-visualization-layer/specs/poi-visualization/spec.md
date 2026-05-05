# poi-visualization Specification

## ADDED Requirements

### Requirement: POI dots SHALL be category-colored and cluster in dense areas
When a property is selected, nearby POI markers SHALL appear as colored dots on the map. Transit POIs are highest priority with unlimited count within radius tiers; other categories show 2–3 most popular per category. A `react-leaflet-markercluster` group handles clustering for dense NYC transit station density.

#### Scenario: Selected apartment shows transit POI cluster
- **WHEN** an apartment pin is selected on the map
- **THEN** nearby subway/bus stations appear as colored dots (transit color, blue)
- **THEN** these dots are grouped into clusters when zoom level causes proximity overlap
- **THEN** the cluster count reflects the number of transit POIs within that cluster area

#### Scenario: Other category POIs shown with 2–3 limit per category
- **WHEN** an apartment pin is selected and radius tier is active
- **THEN** up to 2–3 most popular dining, shopping, parks, healthcare dots appear (category-colored)
- **THEN** these are also subject to marker clustering when density warrants

### Requirement: Radius tiers SHALL be expandable via plus indicator on pin
POI display uses three radius tiers: default 400m (~5 min walk), expand to 800m, and further expand to 1600m (~20 min). The system SHALL provide a small plus (+) badge overlay at the top-right of the score dial circle when additional POIs are available beyond the current tier. Clicking the plus expands the radius and reveals more POI dots.

#### Scenario: Plus indicator signals expandable POI radius
- **WHEN** zoom level supports showing more POIs beyond 400m default (zoom ≥ 13)
- **THEN** a small (+) badge appears overlaid on top-right of the selected pin's score dial
- **THEN** clicking the (+) expands from 400m to 800m radius

#### Scenario: Multi-tier expansion up to 1600m
- **WHEN** user has expanded from 400m → 800m and more POIs exist within 1600m
- **THEN** clicking again expands to 1600m showing all remaining POIs

### Requirement: POI labels SHALL be transit-only at high zoom
At high zoom levels (≥ 14), only transit category dots SHALL display text labels (station name). Other categories remain unlabeled. A small color legend with category swatches is fixed in the bottom-left corner of the map viewport so users can decode dot colors. At low zoom (< 14), no POI labels are shown regardless of category.

#### Scenario: Transit station names appear at high zoom
- **WHEN** zoom >= 14 and a transit POI dot is visible
- **THEN** its name (e.g., "72 St") appears as a label next to the dot
- **THEN** other category dots remain unlabeled

#### Scenario: Category legend in bottom-left corner
- **WHEN** any POI dots are displayed on the map
- **THEN** a fixed legend panel with color swatches and category names is visible in bottom-left corner
- **THEN** transit = blue, dining = orange, shopping = purple, parks = green, healthcare = red (or similar distinct palette)

### Requirement: Nearby POI data SHALL be present in apartments when selected
The `nearbyPOIs` field on the selected apartment SHALL contain at least nearby transit stations. Other categories may be populated from mock data for local development. The data shape matches the `NearbyPOI` type (category, name, lat, lng, distanceMeters).

#### Scenario: Selected apartment has nearbyPOIs populated
- **WHEN** an apartment pin is selected on the map
- **THEN** the apartment object includes a `nearbyPOIs` array with at least transit stations
- **THEN** distanceMeters values are populated for filtering by radius tier

### Requirement: Verification Gate
All scenarios from every requirement MUST be manually tested in a running frontend-v2 instance using Chrome DevTools MCP before any task is marked complete.

#### Scenario: Build and spec compliance
- **WHEN** the change is ready for archive
- **THEN** `npm run build` passes with zero TypeScript errors
- **THEN** OpenSpec validation passes for all requirements
- **THEN** all QA validation scenarios are executed and pass
