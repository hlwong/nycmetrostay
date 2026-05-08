# interactive-map-view Delta Spec

## MODIFIED Requirements

### Requirement: Map overlay controls SHALL be visible in dark theme

Map overlay buttons, including the Recenter button, SHALL use a filled variant (`variant="secondary"`) rather than outline (`variant="outline"`) to ensure text remains readable against the dark map background in dark theme. Transparent background buttons SHALL NOT be used on the map surface.

#### Scenario: Recenter button is readable in dark theme

- **WHEN** the dark theme is active
- **THEN** the Recenter button SHALL have a solid background fill
- **AND** the button text SHALL be readable against both the button background and the map tiles

### Requirement: POI Legend SHALL always be visible

The POI Legend SHALL render unconditionally on the map surface. The legend SHALL NOT be hidden based on zoom level, selected apartment state, or POI data availability. If no POI data exists, the legend SHALL render with empty category sections.

#### Scenario: Legend visible without selected apartment

- **WHEN** no apartment is currently selected
- **THEN** the POI Legend SHALL be visible on the map surface
- **AND** legend categories SHALL display with their colors and labels

#### Scenario: Legend visible at low zoom

- **WHEN** the map zoom is below 13
- **THEN** the POI Legend SHALL be visible on the map surface
