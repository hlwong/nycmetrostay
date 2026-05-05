# frontend-qa-coverage Specification

## Purpose

Define the set of frontend interactive surfaces that SHALL have Chrome DevTools MCP interaction validation, the scenario count per surface, and the verification gate requirements for passing QA.

## ADDED Requirements

### Requirement: Sidebar filter panel SHALL pass interaction validation

The sidebar filter panel (search input, sort dropdown, bedroom radio group, amenities checkboxes, transit/exclusions expand buttons, save filter set button) SHALL be validated via Chrome DevTools MCP for correct filtering behavior, state transitions, and visual rendering.

#### Scenario: Search input filters listings

- **WHEN** a user types a partial address into the search input
- **THEN** the listing count in the datatable decreases to show only matching apartments
- **THEN** clearing the search restores the full listing count

#### Scenario: Sort dropdown reorders listings

- **WHEN** a user selects a non-default sort option (e.g., "Price: low to high")
- **THEN** the datatable rows are reordered to match the selected sort criteria
- **THEN** the map state label changes to "Filtered view"

#### Scenario: Bedroom radio group filters by bedroom count

- **WHEN** a user clicks "Studio", "1BR", or "2BR" in the bedroom radio group
- **THEN** the datatable shows only apartments matching that bedroom count
- **THEN** clicking "All" restores all apartments

#### Scenario: Amenities checkboxes filter by amenities

- **WHEN** a user toggles one or more amenity checkboxes (e.g., Laundry, Pets)
- **THEN** the datatable shows only apartments that have ALL selected amenities
- **THEN** unchecking all restores the full listing

#### Scenario: Transit and Exclusions buttons expand and collapse

- **WHEN** a user clicks the "Transit" or "Exclusions" expandable button
- **THEN** the section expands to show its child content
- **THEN** clicking again collapses the section

### Requirement: Workspace interactions SHALL pass interaction validation

The workspace interaction surfaces (Add/Edit datatable buttons, AddApartmentSheet create/edit modes, form field validation, datatable column sort and pagination, Export button) SHALL be validated for correct behavior.

#### Scenario: Add button opens sheet in create mode

- **WHEN** a user clicks the "Add" button in the datatable header
- **THEN** AddApartmentSheet opens with empty form fields and "Add apartment" title
- **THEN** closing the sheet returns to the previous workspace state

#### Scenario: Edit button opens sheet in edit mode with pre-filled values

- **WHEN** an apartment is selected and user clicks "Edit" in the datatable header
- **THEN** AddApartmentSheet opens in edit mode with all fields pre-filled from the selected apartment
- **THEN** the title shows "Edit apartment" and the primary button shows "Save changes"

#### Scenario: Create form validates required address field

- **WHEN** a user submits the create form with an empty address field
- **THEN** the form does not submit and the address input indicates a validation error

#### Scenario: Edit form saves changes and preserves workspace state

- **WHEN** a user modifies fields in edit mode and clicks "Save changes"
- **THEN** the apartment is updated in the listings without disturbing compare state or selection
- **THEN** the sheet closes and focus returns to the workspace

#### Scenario: Cancel button discards changes and closes sheet

- **WHEN** a user clicks "Cancel" in create or edit mode
- **THEN** any form changes are discarded
- **THEN** the sheet closes without modifying the apartment list

#### Scenario: Datatable column headers sort rows on click

- **WHEN** a user clicks a sortable column header (e.g., Rent, Score)
- **THEN** the rows are sorted by that column in ascending order
- **THEN** clicking the same header again sorts in descending order

#### Scenario: Datatable pagination navigates between pages

- **WHEN** the datatable has more rows than fit on one page
- **THEN** pagination controls (first, previous, next, last) appear and navigate between pages

### Requirement: Compare sheet SHALL pass interaction validation

The compare sheet (2-panel and 3-panel layouts, Focus button, Close button) SHALL be validated for correct rendering and interaction.

#### Scenario: Compare sheet renders 2-panel layout for 2 selected apartments

- **WHEN** exactly 2 apartments are in the compare set and user clicks "Compare checked"
- **THEN** the CompareSheet opens with a 2-column grid layout showing both apartments side-by-side
- **THEN** the first apartment is labeled "Selected" and the second is labeled "Alternative 1"

#### Scenario: Compare sheet renders 3-panel layout for 3 selected apartments

- **WHEN** 3 apartments are in the compare set and user clicks "Compare checked"
- **THEN** the CompareSheet opens with a 3-column grid layout showing all apartments
- **THEN** the second and third apartments are labeled "Alternative 1" and "Alternative 2"

#### Scenario: Focus button selects apartment and closes compare sheet

- **WHEN** a user clicks "Focus this apartment" on an alternative panel in the compare sheet
- **THEN** that apartment becomes the selected apartment in the workspace
- **THEN** the compare sheet closes

#### Scenario: Close button dismisses compare sheet

- **WHEN** a user clicks the "Close" button in the compare sheet
- **THEN** the compare sheet closes without changing selection or workspace state

### Requirement: Cross-cutting concerns SHALL pass interaction validation

Dark theme rendering, empty states, toast notifications, and Lighthouse accessibility/best-practices audit SHALL be validated.

#### Scenario: Dark theme renders correctly

- **WHEN** the color scheme is set to dark via emulation
- **THEN** all text remains readable with sufficient contrast
- **THEN** map tiles, buttons, and form inputs render correctly in dark mode

#### Scenario: Empty state appears when search yields no results

- **WHEN** a search query matches zero apartments
- **THEN** an empty state message is displayed instead of the datatable
- **THEN** the map viewport remains visible

#### Scenario: Toast notifications appear and dismiss for user actions

- **WHEN** a user action triggers a toast (e.g., compare set cap reached)
- **THEN** the toast notification appears with the correct message
- **THEN** the toast dismisses after the configured timeout

#### Scenario: Lighthouse audit passes accessibility and best-practices thresholds

- **WHEN** a Lighthouse snapshot audit is run on the default workspace view
- **THEN** the accessibility score is ≥ 90
- **THEN** the best-practices score is ≥ 80

### Requirement: Verification Gate

All QA scenarios SHALL be executed via Chrome DevTools MCP before archiving. No scenario may be skipped without documented justification.

#### Scenario: Build verification

- **WHEN** QA validation is complete
- **THEN** `cd frontend-v2 && npm run build` passes with zero TypeScript errors

#### Scenario: OpenSpec validation

- **WHEN** QA validation is complete
- **THEN** `rtk openspec validate --type change qa-frontend-surface-coverage` passes
