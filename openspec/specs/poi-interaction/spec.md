# poi-interaction Specification

## Purpose

Replace hover-only tooltips on POI markers with click-toggle popups so users can interact with individual POIs. Each popup includes a "View on Google Maps" handoff action for ratings, reviews, hours, and photos.

## Requirements

### Requirement: POI markers have clickable persistent popups
The frontend SHALL replace hover-only tooltips on POI markers with click-toggle popups so users can interact with individual POIs.

#### Scenario: Single click opens POI popup
- **WHEN** a user clicks on a POI marker on the map
- **THEN** a persistent popup opens showing the POI name, distance, and category type
- **AND THEN** the popup remains visible until the user clicks outside it or closes it explicitly

#### Scenario: Clicking elsewhere closes POI popup
- **WHEN** a POI popup is open and the user clicks on an empty area of the map or another marker
- **THEN** the open popup closes

#### Scenario: Transit POIs get clickable popups
- **WHEN** a subway/transit POI marker is rendered on the map
- **THEN** it is clickable and opens a popup just like other POI categories

### Requirement: POI popup includes a Google Maps handoff action
The frontend SHALL include a "View on Google Maps" action in each POI popup so users can see ratings, reviews, hours, and photos on Google.

#### Scenario: POI popup shows Google Maps link
- **WHEN** a POI popup is open
- **THEN** the popup contains a link or button labeled "View on Google Maps" that opens the POI location in Google Maps using the POI coordinates

#### Scenario: Google Maps link uses POI coordinates
- **WHEN** the user clicks "View on Google Maps" in a POI popup
- **THEN** the browser opens `https://www.google.com/maps?q=<poi.latitude>,<poi.longitude>`

#### Scenario: POI Google Maps link is not available when utility is missing
- **WHEN** the `buildPOIMapsUrl` utility from `google-maps-handoff` is not available or returns an empty string
- **THEN** the popup renders without the Google Maps action

### Requirement: POI popup content is informative but compact
The frontend SHALL display the POI name, distance from the selected apartment, and category type in a compact layout suitable for map overlay.

#### Scenario: POI popup shows distance
- **WHEN** a POI popup is open
- **THEN** the distance is displayed in meters (if <1000m) or kilometers (rounded to 1 decimal)

#### Scenario: POI popup shows category color indicator
- **WHEN** a POI popup is open
- **THEN** a small colored dot matching the POI category color is shown alongside the name

### Requirement: POI interaction change depends on google-maps-handoff URL utility
The POI clickable popup change SHALL be designed after `google-maps-handoff` provides the `buildPOIMapsUrl` function. The dependency is at the code level — the popup imports and uses the shared URL builder.

#### Scenario: POI popup uses shared URL builder
- **WHEN** "View on Google Maps" is rendered
- **THEN** the URL is constructed by calling `buildPOIMapsUrl(poi)` from `@/utils/google-maps-url`
