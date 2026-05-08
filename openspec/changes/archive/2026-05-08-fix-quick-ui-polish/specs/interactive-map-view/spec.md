# interactive-map-view Delta Spec

## MODIFIED Requirements

### Requirement: Map overlay controls SHALL not overlap

All map overlay controls SHALL be positioned such that no two controls overlap at desktop viewport sizes. The POI legend SHALL be positioned at the bottom-right to avoid conflict with the Recenter button at bottom-left. Zoom ± controls at top-left, fullscreen at top-right, and Recenter at bottom-left SHALL not overlap with each other or with the legend.

#### Scenario: Controls are non-overlapping at desktop viewport

- **WHEN** all map controls render on a 1440px viewport with a selected apartment and visible POI legend
- **THEN** the POI legend SHALL render at `bottom-3 right-3`
- **AND** the Recenter button SHALL render at `bottom-3 left-3`
- **AND** no control SHALL overlap with any other control
