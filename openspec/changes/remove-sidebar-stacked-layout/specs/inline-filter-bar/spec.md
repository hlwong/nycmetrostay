# inline-filter-bar Specification

## Purpose

Provide inline filter controls above the map viewport with the most-used filters directly accessible and less-common filters in a "More filters" popover.

## ADDED Requirements

### Requirement: Filter bar SHALL render below the header

The application SHALL render an inline filter bar between the `SiteHeader` and the `MapViewport`. The bar SHALL contain search, sort, bedrooms, and price range controls plus a "More filters" popover trigger and a scoring popover trigger.

#### Scenario: Filter bar visible on load

- **WHEN** the application loads with apartment data
- **THEN** a filter bar SHALL be visible below the header and above the map
- **AND** the filter bar SHALL contain a search input, sort dropdown, bedrooms toggle group, price range slider, "More filters" button, and scoring button
- **AND** no sidebar SHALL be visible

### Requirement: Inline controls SHALL include most-used filters

The filter bar SHALL render the following controls inline (without requiring a popover): search input, sort dropdown, bedrooms toggle group, and price range slider.

#### Scenario: Search filters apartments by address

- **WHEN** the user types in the search input
- **THEN** the apartment list SHALL filter to matching addresses

#### Scenario: Sort changes table order

- **WHEN** the user selects a sort option from the dropdown
- **THEN** the table SHALL re-sort by the selected dimension

#### Scenario: Bedrooms toggle filters unit types

- **WHEN** the user clicks a bedroom option (Studio, 1BR, 2BR+)
- **THEN** the table and map SHALL show only apartments matching that bedroom count

#### Scenario: Price range filters by rent

- **WHEN** the user adjusts the price range slider
- **THEN** the table and map SHALL show only apartments within the selected rent range

### Requirement: "More filters" popover SHALL contain advanced filters

The filter bar SHALL include a "More filters" button that opens a popover containing amenities toggles, transit filter toggles, and exclusion filter toggles.

#### Scenario: More filters opens popover

- **WHEN** the user clicks the "More filters" button
- **THEN** a popover SHALL open containing amenities, transit, and exclusion filter sections
- **AND** the popover SHALL be dismissible by clicking outside or pressing Escape

#### Scenario: Amenity toggle filters apartments

- **WHEN** the user checks an amenity toggle (e.g., "Elevator") in the "More filters" popover
- **THEN** the table and map SHALL show only apartments with that amenity

#### Scenario: Transit toggle filters by transit type

- **WHEN** the user toggles a transit option in the "More filters" popover
- **THEN** apartments SHALL be filtered by the selected transit criteria

#### Scenario: Save filter set button in More filters popover

- **WHEN** the "More filters" popover is open
- **THEN** a "Save filter set" button SHALL be visible at the bottom of the popover
- **AND** clicking it SHALL save the current filter configuration locally

### Requirement: Filter bar SHALL render in both layout modes

The filter bar SHALL render identically in both the wide (vertical stacked) and narrow layout modes. The `isNarrowLayout` path SHALL include the filter bar above the map.

#### Scenario: Filter bar visible in narrow layout

- **WHEN** the viewport is narrow enough to trigger `isNarrowLayout`
- **THEN** the filter bar SHALL render above the Show/Hide Map toggle

### Requirement: Filter bar SHALL NOT include cache status

The filter bar SHALL NOT display cache status information — this is an internal concern not relevant to user decision-making.

#### Scenario: No cache badge visible

- **WHEN** the application loads
- **THEN** no cache status badge or indicator SHALL be visible anywhere in the UI
