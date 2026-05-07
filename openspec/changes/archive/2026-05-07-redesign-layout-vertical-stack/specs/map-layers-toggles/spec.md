## ADDED Requirements

### Requirement: POI markers SHALL be organized into per-category layer groups

Each POI category displayed on the map SHALL be wrapped in a `MapLayerGroup` component inside a parent `MapLayers` provider. POI categories SHALL include at minimum: Transit, Dining, Shopping, Parks, Healthcare, and Pharmacy. Each layer group SHALL have a `name` prop matching the category label and a `disabled` prop controlled by the `MapLayersControl` toggle state.

#### Scenario: Each POI category is a separate layer group
- **WHEN** the map renders with a selected apartment and POI data available
- **THEN** transit POI markers are wrapped in a `MapLayerGroup name="Transit"`
- **THEN** dining POI markers are wrapped in a `MapLayerGroup name="Dining"`
- **THEN** each category's markers can be independently toggled

#### Scenario: Default layer groups are all active
- **WHEN** the map first loads with POI data
- **THEN** all POI layer groups are active (visible) by default
- **THEN** markers from all categories are displayed on the map

### Requirement: Map SHALL provide a LayersControl dropdown for POI category toggles

The map SHALL include a `MapLayersControl` component positioned at `top-1 right-1`. The control SHALL display a dropdown menu with a checkbox item for each POI category layer group. Toggling a checkbox SHALL immediately show or hide the corresponding POI markers.

#### Scenario: LayersControl dropdown shows all POI categories
- **WHEN** a user clicks the Layers control button on the map
- **THEN** a dropdown menu appears listing all POI categories (Transit, Dining, Shopping, Parks, Healthcare, Pharmacy)
- **THEN** each category has a checkbox indicating its current visibility state

#### Scenario: Toggling a category checkbox shows/hides markers
- **WHEN** a user unchecks "Dining" in the LayersControl dropdown
- **THEN** all dining POI markers are immediately hidden from the map
- **WHEN** the user re-checks "Dining"
- **THEN** all dining POI markers are immediately shown on the map

#### Scenario: LayersControl does not interfere with map interactions
- **WHEN** the LayersControl is open (dropdown visible)
- **THEN** clicking the map behind the dropdown does not trigger map events
- **THEN** the dropdown closes normally without propagating events to the Leaflet map
