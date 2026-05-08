# interactive-map-view Delta Spec

## MODIFIED Requirements

### Requirement: Map controls SHALL be visually discoverable

Map overlay controls, including the Recenter button, SHALL use a solid background that contrasts with the underlying map tiles. Transparent or outline-only buttons on the map surface SHALL NOT be used — all interactive map controls SHALL have sufficient visual weight to be discovered against light OSM tile backgrounds.

#### Scenario: Recenter button has solid background

- **WHEN** the map renders with a selected apartment
- **THEN** the Recenter button SHALL have a dark solid background fill (e.g., `bg-background/90` or `variant="secondary"`)
- **AND** the button text SHALL remain white or high-contrast on the dark background
- **AND** the button SHALL be visually distinguishable from the map tile surface

### Requirement: Pin score dial text SHALL be readable across all score ranges

The PinScoreDial component SHALL render score numbers with sufficient contrast against all interpolated background colors in the 0–100 range. The yellow-green lightness range (scores ~50–75) SHALL use a lower lightness value so white text meets at least WCAG AA contrast (3:1 for large text).

#### Scenario: Score 71 is readable against yellow-green background

- **WHEN** a pin renders with a score of 71
- **THEN** the background color SHALL be dark enough for white "71" text to be clearly readable
- **AND** contrast ratio SHALL be at least 3:1 (AA large text)

#### Scenario: Score 50 is readable against yellow background

- **WHEN** a pin renders with a score of 50
- **THEN** the background color SHALL be dark enough for white "50" text to be clearly readable
- **AND** the pin SHALL remain visually distinct from the red (<30) and green (>90) pins
