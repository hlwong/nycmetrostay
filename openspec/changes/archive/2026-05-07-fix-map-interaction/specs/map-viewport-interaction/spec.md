## MODIFIED Requirements

### Requirement: Pin click SHALL select without opening detail immediately

A single click on an apartment pin SHALL set the shared `selectedId` state and highlight the corresponding table row WITHOUT opening a drawer or dialog. This enables browsing-first scanning of multiple apartments before committing to any detail view. The handler uses Leaflet's native `click` event for selection and `dblclick` for opening detail views — no manual timing heuristics.

#### Scenario: Single click selects pin and highlights table row
- **WHEN** a user clicks an apartment pin on the map
- **THEN** `selectedId` is set to that apartment's ID
- **THEN** the corresponding datatable row is highlighted
- **THEN** NO drawer, dialog, or slide-over panel opens

### Requirement: Drag and pan SHALL preserve selection state
Map drag/pan actions SHALL NOT mutate the current `selectedId`. If an apartment was selected before panning, it remains selected after the user pans away from its pin and back. Leaflet handles this natively — drag events don't fire marker click handlers.

#### Scenario: Panning map does not clear selection
- **WHEN** a pin is clicked (apartment is selected)
- **THEN** dragging or panning the map preserves `selectedId`
- **THEN** re-centering on the same pin shows it as still-selected

### Requirement: Clicking empty map space SHALL deselect
Clicking an area of the map that contains no apartment pins SHALL clear the current selection. Uses a `MapEmptySpaceHandler` component with `useMapEvents({ click })` — Leaflet's native event system. The handler checks `e.propagatedFrom` to distinguish genuine empty-space clicks from clicks propagated by markers or other layers.

#### Scenario: Empty space click clears selection
- **WHEN** a pin is currently selected
- **THEN** clicking on empty map space sets `selectedId` to null
- **THEN** the MapPopup auto-dismisses via Leaflet
- **THEN** the corresponding table row highlight is removed

### Requirement: Double-click or Enter key SHALL open detail slide-over
Double-clicking a pin SHALL open `AddApartmentSheet` in "view" mode — a read-only right-side slide-over panel showing all apartment fields. The double-click behavior SHALL use Leaflet's native `dblclick` event on the marker, not a manual timing heuristic.

#### Scenario: Double-click opens read-only detail slide-over
- **WHEN** a user double-clicks an apartment pin
- **THEN** `AddApartmentSheet` opens on the right side with all fields displayed read-only
- **THEN** rent is formatted as currency ($X,XXX)
- **THEN** a secondary-outline "Edit" button appears near the address header

#### Scenario: Inline view-to-edit transition within mounted sheet
- **WHEN** the detail slide-over is in view mode
- **THEN** clicking the "Edit" button transitions to edit mode inline
- **THEN** the same sheet panel remains mounted (no close/reopen)
- **THEN** form fields become editable inputs/textareas/selects

### Requirement: Compare affordance SHALL support toggle (add/remove) from map path

The selected apartment popup SHALL include a compare button that toggles between "+ Compare" (add) and "− Remove" (remove) states. When the apartment is not in the comparison set, the button shows "+ Compare" and adds it. When the apartment is already in the comparison set, the button shows "− Remove" and removes it. Toast notifications SHALL confirm both add and remove actions.

#### Scenario: Add to compare from popup
- **WHEN** a user clicks "+ Compare" on a popup for an apartment not in the comparison set
- **THEN** the apartment ID is added to `compareSelectedIds[]`
- **THEN** the button text changes to "− Remove"
- **THEN** a toast notification confirms the add action

#### Scenario: Remove from compare from popup
- **WHEN** a user clicks "− Remove" on a popup for an apartment already in the comparison set
- **THEN** the apartment ID is removed from `compareSelectedIds[]`
- **THEN** the button text changes to "+ Compare"
- **THEN** a toast notification confirms the remove action

#### Scenario: Compare set maximum of 3
- **WHEN** the comparison set already contains 3 apartments and the user clicks "+ Compare"
- **THEN** a toast notification indicates the 3-item maximum
- **THEN** the apartment is not added

## ADDED Requirements

### Requirement: Selected apartment pin SHALL render with visual distinction

When an apartment is selected (via pin click or table row click), the corresponding map pin SHALL render with visual distinction to indicate its selected state. Non-selected pins SHALL use the default visual style.

#### Scenario: Selected pin is visually distinct
- **WHEN** a user clicks a pin, selecting that apartment
- **THEN** the selected pin renders with a highlight ring, larger size, or distinct border color
- **THEN** all other pins render with the default style

#### Scenario: Deselecting clears pin highlight
- **WHEN** a pin is selected and the user clicks empty map space
- **THEN** the previously selected pin returns to the default visual style
