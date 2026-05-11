# poi-marker-clustering Specification

## Purpose

TBD - created by archiving change poi-stacking-clusters. Update Purpose after archive.

## Requirements

### Requirement: All POI categories use cluster groups

The system SHALL wrap every POI category's markers in a `MapMarkerClusterGroup` so that multiple markers at the same coordinates render as a single cluster badge that can be click-expanded (spiderfied) to show individual markers.

#### Scenario: Transit markers remain clustered

- **WHEN** Transit POI markers are rendered on the map
- **THEN** they are wrapped in a `MapMarkerClusterGroup` with `maxClusterRadius={60}` (unchanged)

#### Scenario: Non-transit markers are clustered

- **WHEN** Dining POI markers are rendered on the map
- **THEN** they are wrapped in a `MapMarkerClusterGroup` with `maxClusterRadius={30}`
- **AND** Shopping, Parks, Healthcare, and Pharmacy markers follow the same pattern

#### Scenario: Same-location POIs cluster together

- **WHEN** two or more POIs in the same category share identical or near-identical coordinates (within `maxClusterRadius` pixels)
- **THEN** they render as a single cluster badge showing the count
- **AND** clicking the cluster badge at any zoom level spiderfies the markers so each is individually visible and clickable

#### Scenario: Dispersed non-transit POIs do not cluster

- **WHEN** non-transit POIs in the same category are at meaningfully different coordinates (not within 30px at current zoom)
- **THEN** they render as individual markers — no cluster badge appears

### Requirement: Cluster badges show per-category color

The system SHALL render cluster badges using each category's assigned color so the user can distinguish which POI type a cluster represents before expanding it.

#### Scenario: Dining cluster badge shows dining color

- **WHEN** a Dining cluster badge is rendered
- **THEN** the badge background uses the Dining color (`#f97316`, orange)

#### Scenario: Shopping cluster badge shows shopping color

- **WHEN** a Shopping cluster badge is rendered
- **THEN** the badge background uses the Shopping color (`#a855f7`, purple)

#### Scenario: Parks cluster badge shows parks color

- **WHEN** a Parks cluster badge is rendered
- **THEN** the badge background uses the Parks color (`#22c55e`, green)

#### Scenario: Healthcare cluster badge shows healthcare color

- **WHEN** a Healthcare cluster badge is rendered
- **THEN** the badge background uses the Healthcare color (`#ef4444`, red)

#### Scenario: Pharmacy cluster badge shows pharmacy color

- **WHEN** a Pharmacy cluster badge is rendered
- **THEN** the badge background uses the Pharmacy color (`#06b6d4`, cyan)

#### Scenario: Transit cluster badge shows transit color

- **WHEN** a Transit cluster badge is rendered
- **THEN** the badge background uses the Transit color (`#3b82f6`, blue)

### Requirement: Category layer toggling is preserved

The system SHALL keep each POI category as an independently toggleable layer in the `MapLayersControl` dropdown, exactly as before this change.

#### Scenario: User toggles Dining layer off

- **WHEN** the user unchecks "Dining" in the layers dropdown
- **THEN** all Dining POI markers (including any cluster badges) are hidden
- **AND** other categories (Transit, Shopping, Parks, Healthcare, Pharmacy) remain visible

#### Scenario: User toggles a non-transit layer on

- **WHEN** the user checks "Parks" in the layers dropdown
- **THEN** Parks POI markers and any Parks cluster badges appear on the map
