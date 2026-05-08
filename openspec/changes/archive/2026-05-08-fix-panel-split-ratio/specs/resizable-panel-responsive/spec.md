# resizable-panel-responsive Delta Spec

## MODIFIED Requirements

### Requirement: ResizablePanelGroup SHALL persist layout across reloads

The ResizablePanelGroup containing MapViewport and DataTable SHALL use `autoSaveId` to persist the user's chosen panel split across page reloads. The default split SHALL be 60% map / 40% table on first load (or when no persisted layout exists). Panel sizes SHALL update via `onLayout` callback, firing once per drag-end.

#### Scenario: Map panel renders at 60% ratio on first load

- **WHEN** the app loads with no persisted layout
- **THEN** the map ResizablePanel SHALL render at 60% of the panel group height via `defaultSize`
- **AND** the table ResizablePanel SHALL render at 40%

#### Scenario: User layout persists across reload

- **WHEN** the user drags the resizable handle and reloads the page
- **THEN** the panels SHALL render at the previously chosen split ratio
- **AND** the layout SHALL be restored from localStorage via `autoSaveId`

### Requirement: Map panel SHALL have no maximum size constraint

The map ResizablePanel SHALL NOT have a `maxSize` constraint. Both panels SHALL have `minSize={20}` to prevent accidental collapse. Users SHALL be able to expand the map panel to fill available space.

#### Scenario: User can expand map to near 100%

- **WHEN** the user drags the resizable handle to expand the map
- **THEN** the map panel SHALL expand to fill nearly all available height
- **AND** no `maxSize` constraint SHALL prevent this expansion
