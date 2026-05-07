## ADDED Requirements

### Requirement: POI legend SHALL render inside MapControlContainer

The POI legend card SHALL be wrapped in a `MapControlContainer` component from shadcn-map at the `bottom-1 left-1` position. The container SHALL prevent click and scroll events from propagating to the underlying Leaflet map. The legend SHALL use popover styling (`bg-popover text-popover-foreground`) with border, shadow, and padding.

#### Scenario: Legend renders inside MapControlContainer at expected position
- **WHEN** the map displays POI markers and the legend is visible
- **THEN** the legend is positioned at bottom-left of the map
- **THEN** the legend is wrapped in a `MapControlContainer` component

#### Scenario: Legend styling uses shadcn design tokens
- **WHEN** the legend is visible on the map
- **THEN** the legend has `bg-popover` background styling
- **THEN** the legend has a rounded border, shadow, and internal padding
- **THEN** the legend uses `flex flex-col gap-2` layout for stacking POI category entries

#### Scenario: Legend interactions do not propagate to map
- **WHEN** a user clicks on the legend card
- **THEN** the click does NOT trigger map events (no apartment deselection, no popup close)
- **WHEN** a user scrolls while hovering over the legend
- **THEN** the scroll does NOT trigger map zoom

### Requirement: Legend SHALL display POI category counts with colored indicators

Each POI category entry in the legend SHALL display a colored dot matching the category's map marker color, the category label, and the count of visible POI markers for that category.

#### Scenario: Legend shows count per category
- **WHEN** the legend is visible and a selected apartment has 5 dining POIs, 3 transit POIs, and 2 parks
- **THEN** the legend shows "Dining" with a colored dot and the count "5"
- **THEN** the legend shows "Transit" with a colored dot and the count "3"
- **THEN** the legend shows "Parks" with a colored dot and the count "2"

#### Scenario: Legend updates when layer visibility changes
- **WHEN** a user toggles off the "Dining" layer via the LayersControl
- **THEN** the legend count for Dining may adjust or the entry may dim to indicate hidden state
