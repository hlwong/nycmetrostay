# interactive-map-view Delta Spec

## ADDED Requirements

### Requirement: Map SHALL provide zoom and locate controls

The MapViewport SHALL render standard map navigation controls: Zoom +/- buttons positioned at the top-left and a Locate (re-center on user position or selected apartment) button positioned at the bottom-right. Controls SHALL not overlap with each other or with the fullscreen button.

#### Scenario: Zoom controls are visible at top-left

- **WHEN** MapViewport renders
- **THEN** Zoom +/- buttons SHALL appear at the top-left of the map
- **AND** the controls SHALL not overlap with the fullscreen button

#### Scenario: Locate control is visible at bottom-right

- **WHEN** MapViewport renders
- **THEN** a Locate button SHALL appear at the bottom-right of the map
- **AND** clicking Locate SHALL re-center the map on the currently selected apartment

### Requirement: Map overlay controls SHALL not overlap

All map overlay controls (zoom, recenter, fullscreen, locate) SHALL be positioned such that no two controls overlap at desktop viewport sizes. The Recenter button SHALL be positioned at the bottom-left to avoid conflict with the fullscreen button at top-right.

#### Scenario: Controls are non-overlapping

- **WHEN** all map controls render on a 1440px viewport
- **THEN** no control SHALL overlap with any other control
- **AND** each control SHALL be independently clickable

## REMOVED Requirements

### Requirement: Map focus label renders as map surface overlay

**Reason:** The "Active" / "Filtered view" badge at the top-left of the map duplicates the sidebar footer's workspace status display. Two "Active" badges on screen cause confusion. Filter state is already evident from which apartment pins are visible on the map.

**Migration:** Workspace status is displayed in the sidebar footer. The map pins themselves naturally reflect filter state (only filtered apartments have pins). No replacement overlay badge is rendered on the map.
