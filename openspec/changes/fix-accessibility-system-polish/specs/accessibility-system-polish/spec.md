## ADDED Requirements

### Requirement: Interactive elements SHALL have tooltips for progressive disclosure
Key interactive elements throughout the application SHALL provide tooltips on hover to explain their purpose and behavior. Tooltipped elements include sidebar collapsible sections, sort dropdown, map popup action buttons, scoring config spinbuttons, and status badges.

#### Scenario: Tooltip appears on map popup button hover
- **WHEN** a user hovers over the "Maps" button in the apartment popup
- **THEN** a tooltip appears reading "Open location in Google Maps"
- **WHEN** a user hovers over the "Commute" button
- **THEN** a tooltip appears reading "Get commute directions"

#### Scenario: Tooltip explains disabled compare button
- **WHEN** the "Compare checked" button is disabled (fewer than 2 apartments selected)
- **THEN** hovering over it displays a tooltip reading "Select 2–3 apartments to compare"

### Requirement: Disabled buttons SHALL be visually distinct from enabled buttons
All disabled buttons in the application SHALL render with reduced opacity and `cursor: not-allowed` to visually distinguish them from enabled buttons.

#### Scenario: Disabled button has reduced opacity
- **WHEN** any button is in a disabled state
- **THEN** its opacity is reduced (e.g., 0.5) compared to enabled buttons
- **THEN** its cursor is `not-allowed` on hover

### Requirement: Keyboard shortcut hints SHALL be visible in the UI
Common keyboard shortcuts SHALL be displayed as visible `<kbd>` hints in the relevant UI areas, with associated `aria-keyshortcuts` attributes on the target elements.

#### Scenario: Sidebar toggle shows shortcut hint
- **WHEN** the sidebar is rendered
- **THEN** a keyboard shortcut hint (⌘K or Ctrl+K) is visible near the sidebar toggle
- **THEN** the sidebar toggle element has `aria-keyshortcuts` attribute

#### Scenario: Dialog close shows shortcut hint
- **WHEN** a modal dialog or sheet is open
- **THEN** an Esc shortcut hint is visible near the close button
