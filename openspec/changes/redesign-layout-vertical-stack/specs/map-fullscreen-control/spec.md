## ADDED Requirements

### Requirement: Map SHALL provide a fullscreen toggle control

The map SHALL include a `MapFullscreenControl` component from shadcn-map. When activated, the map SHALL expand to fill the entire browser window. When deactivated, the map SHALL return to its position within the vertical split layout.

#### Scenario: Fullscreen button is visible on the map
- **WHEN** the map renders
- **THEN** a fullscreen toggle button is visible on the map control bar

#### Scenario: Activating fullscreen expands map to fill window
- **WHEN** a user clicks the fullscreen toggle button
- **THEN** the map expands to occupy the full browser viewport
- **THEN** the sidebar, DataTable, and other UI chrome remain hidden while in fullscreen
- **THEN** all map controls (legend, layers, pins, popups) are visible in fullscreen mode

#### Scenario: Deactivating fullscreen restores layout
- **WHEN** a user exits fullscreen mode (via button or Escape key)
- **THEN** the map returns to its position in the vertical split layout
- **THEN** the sidebar, DataTable, and all UI chrome return to their normal positions
- **THEN** the vertical split ratio is preserved

#### Scenario: Fullscreen mode preserves map state
- **WHEN** a user enters fullscreen mode with a selected apartment and visible POI layers
- **THEN** the selected apartment remains selected
- **THEN** previously visible POI layers remain visible
- **THEN** the map zoom level and center position are preserved
