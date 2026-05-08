# interactive-map-view Delta Spec

## MODIFIED Requirements

### Requirement: Map overlay controls SHALL not overlap

All map overlay controls SHALL be positioned such that no two controls overlap at desktop viewport sizes. The score badge ("{score} score") SHALL be positioned at the top-right to avoid conflict with zoom controls at top-left. Controls at top-left (zoom ±), top-right (fullscreen, score badge), bottom-left (Recenter), and bottom-right (POI legend) SHALL not overlap.

#### Scenario: Score badge and zoom controls are non-overlapping

- **WHEN** an apartment is selected with a valid search fit score and zoom controls are visible
- **THEN** the zoom controls SHALL render at `top-3 left-3`
- **AND** the score badge SHALL render at `top-3 right-3`
- **AND** no overlap exists between the two elements

### Requirement: Map SHALL auto-zoom to POI-visible level on apartment selection

When an apartment is selected (via pin click or table row), the map SHALL zoom to at least level 13 if the current zoom is below 13. This ensures the POI legend becomes visible when a selected apartment has nearby POI data. If the current zoom is already 13 or above, the existing zoom level SHALL be preserved.

#### Scenario: Map zooms to 13 when below threshold on apartment select

- **WHEN** the user selects an apartment and current zoom is below 13
- **THEN** the map SHALL fly to zoom level 13 centered on the selected apartment
- **AND** the POI legend SHALL appear if the apartment has POI data

#### Scenario: Map preserves zoom when already at or above 13

- **WHEN** the user selects an apartment and current zoom is 13 or above
- **THEN** the map SHALL fly to the apartment at the current zoom level
- **AND** the zoom level SHALL NOT decrease
