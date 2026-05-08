# interactive-map-view Delta Spec

## ADDED Requirements

### Requirement: MapViewport SHALL render without Card wrapper or decorative header

The MapViewport component SHALL render as a flat `<div>` structure without Card, CardHeader, CardContent, or CardDescription wrappers. The component SHALL NOT display a "Map viewport" title or "Interactive map view" subtitle. The map SHALL fill its entire parent panel with no decorative chrome consuming vertical space.

#### Scenario: Map fills panel without Card wrapper

- **WHEN** MapViewport renders in its resizable panel
- **THEN** the outermost element SHALL be a `<div>` with no Card-related CSS classes (rounded-4xl, shadow-md, etc.)
- **AND** no "Map viewport" or "Interactive map view" text SHALL be visible

#### Scenario: Score badge renders as map surface overlay

- **WHEN** an apartment is selected and has a search fit score
- **THEN** the score badge SHALL render as an absolutely-positioned overlay on the map surface
- **AND** the badge SHALL use `Badge variant="secondary"` positioned at the top-left of the map

#### Scenario: Map focus label overlays the map surface

- **WHEN** the map has a focus mode (selected or filtered)
- **THEN** the focus label ("Active" or "Filtered view") SHALL render as an overlaid Badge on the map surface
- **AND** the label SHALL be positioned at the top-left of the map

### Requirement: MapViewport SHALL NOT impose a minimum height constraint

The MapViewport SHALL NOT apply `min-h-96` or any fixed minimum height to its content area. The component SHALL adapt to whatever height the parent resizable panel provides, enabling the panel to be sized freely from near-zero to full container height.

#### Scenario: Map renders correctly at small panel sizes

- **WHEN** the map panel is resized to a small height (e.g., 150px)
- **THEN** the map SHALL render within the constrained height without overflowing below the panel boundary
- **AND** map controls (Recenter button, focus label, score badge) SHALL remain visible

#### Scenario: Map renders correctly at large panel sizes

- **WHEN** the map panel is resized to a large height (e.g., near full container)
- **THEN** the map SHALL expand to fill the available space
- **AND** no empty space or padding SHALL consume extra height
