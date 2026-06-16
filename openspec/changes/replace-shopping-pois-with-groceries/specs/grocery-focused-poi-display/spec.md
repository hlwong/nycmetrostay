# grocery-focused-poi-display Specification

## Purpose

Remove the generic "shopping" catch-all POI category from classification and map display, so only grocery-relevant POI types (grocery stores, bodegas) appear in the neighborhood display. Non-food retail shops like clothing stores, electronics shops, and hardware stores SHALL no longer appear as POI markers.

## ADDED Requirements

### Requirement: Unrecognized shop types produce no POI category

The backend POI classifier SHALL NOT return a category for OpenStreetMap `shop` tags other than `supermarket`, `grocery`, `convenience`, and `books`. Unrecognized shop types (e.g., `shop=clothes`, `shop=electronics`, `shop=hardware`) SHALL be silently discarded.

#### Scenario: Unrecognized shop is excluded from POI display

- **WHEN** an Overpass query returns a node with `shop=clothes` within the POI radius
- **THEN** `classifyPOI()` returns an empty string for that node
- **AND** the node is excluded from collected POI points and display counts

#### Scenario: Recognized shop types are still classified

- **WHEN** an Overpass query returns a node with `shop=supermarket` or `shop=grocery`
- **THEN** `classifyPOI()` returns `"grocery"`
- **AND** the node is included in POI display as before

#### Scenario: Shopping entry removed from Place ID resolution skip list

- **WHEN** the `categoryFallbacks` slice is inspected after the change
- **THEN** `"Shopping"` is not present
- **AND** `"Grocery"` and `"Bodega"` remain present

### Requirement: Shopping category is removed from frontend POI constants

The frontend SHALL NOT include `"shopping"` or `"supermarket"` as entries in POI color, icon, or label maps. The `"grocery"` and `"bodega"` entries SHALL remain.

#### Scenario: Shopping and supermarket entries are absent from POI_COLORS

- **WHEN** the `POI_COLORS` map is queried for `"shopping"` or `"supermarket"`
- **THEN** no entry exists (falls back to default color)

#### Scenario: Grocery and bodega entries remain in POI_COLORS

- **WHEN** the `POI_COLORS` map is queried for `"grocery"` or `"bodega"`
- **THEN** the existing purple color is returned

### Requirement: Map layer group is renamed from Shopping to Grocery

The frontend map SHALL group `grocery` and `bodega` POI types into a layer group labeled "Grocery" instead of the previous "Shopping" group. The catch-all routing that placed `library`, `museum`, `bookstore`, and `airport` types into the shopping group SHALL be removed.

#### Scenario: Grocery POIs appear in Grocery layer

- **WHEN** a `grocery` POI point is rendered on the map
- **THEN** it is placed in the "Grocery" layer group

#### Scenario: Bodega POIs appear in Grocery layer

- **WHEN** a `bodega` POI point is rendered on the map
- **THEN** it is placed in the "Grocery" layer group

#### Scenario: Library and museum POIs are not force-routed to Grocery layer

- **WHEN** a `library`, `museum`, `bookstore`, or `airport` POI point is rendered on the map
- **THEN** it is NOT placed in the "Grocery" layer group

### Requirement: Shopping legend item is removed

The POI legend SHALL NOT include a "Shopping" entry. The existing "Grocery" and "Bodega" legend entries SHALL remain.

#### Scenario: Legend does not include Shopping

- **WHEN** the POI legend is expanded on the map
- **THEN** no "Shopping" item is displayed
- **AND** "Grocery" and "Bodega" items are still displayed
