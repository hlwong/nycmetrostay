# section-cards-grid Specification

## Purpose
UX audit improvement: Replace the single dense SectionCards card with a responsive grid of individual metric cards following shadcn dashboard-01 patterns. Each card has gradient backgrounds, label+value header, and footer descriptions.

## Requirements

### Requirement: Metrics display as individual cards in a responsive grid

SectionCards SHALL render workspace metrics as individual Card components arranged in a responsive CSS grid. Each card SHALL display one metric with a label, value, and optional footer description. The system SHALL NOT render all metrics in a single dense card with vertical separators.

#### Scenario: Desktop viewport shows 4 cards per row

- **WHEN** the container width is at least 1024px (lg breakpoint)
- **THEN** the metric cards SHALL be arranged in a 4-column grid (`grid-cols-4`)
- **AND** each card SHALL display its metric label in the card header and value in the card title

#### Scenario: Tablet viewport shows 2 cards per row

- **WHEN** the container width is between 640px and 1023px
- **THEN** the metric cards SHALL be arranged in a 2-column grid
- **AND** all 4 metrics SHALL remain visible without horizontal scrolling

#### Scenario: Mobile viewport shows 1 card per row

- **WHEN** the container width is below 640px
- **THEN** the metric cards SHALL be arranged in a single-column grid
- **AND** each card SHALL expand to full available width

### Requirement: Each metric card SHALL display label, value, and description

Each individual metric card SHALL contain a CardHeader with the metric label (muted, uppercase) and value (semibold, tabular-nums), and a CardFooter with a contextual description of what the metric represents.

#### Scenario: Total listings card renders

- **WHEN** the workspace has filtered listings
- **THEN** a card labeled "Listings" SHALL display the count as its value
- **AND** the footer SHALL describe "Apartments in the current workspace"

#### Scenario: Median rent card renders

- **WHEN** median rent is available
- **THEN** a card labeled "Median Rent" SHALL display the formatted rent value
- **AND** the footer SHALL describe "Midpoint rent across all listings"

#### Scenario: Best score card renders

- **WHEN** best score is available
- **THEN** a card labeled "Best Score" SHALL display the score value
- **AND** the footer SHALL describe "Highest search fit score in results"

### Requirement: Selected apartment card SHALL handle empty state

The "Selected" card SHALL display the selected apartment address when an apartment is selected, and SHALL display empty-state text when no apartment is selected.

#### Scenario: Selected card with apartment

- **WHEN** an apartment is currently selected
- **THEN** the card SHALL display the apartment address as its value

#### Scenario: Selected card without apartment

- **WHEN** no apartment is currently selected
- **THEN** the card SHALL display "No apartment selected" in muted text
- **AND** the card SHALL remain visually consistent with other metric cards

### Requirement: Each metric card SHALL have a subtle gradient background

Each metric card SHALL use a gradient background class `bg-gradient-to-t from-primary/5 to-card` to match the shadcn dashboard-01 card styling pattern. The gradient SHALL be applied consistently across all metric cards in the grid.

#### Scenario: Cards render with gradient backgrounds

- **WHEN** SectionCards component renders
- **THEN** each metric card element SHALL have the CSS class `bg-gradient-to-t from-primary/5 to-card` applied
- **AND** all 4 metric cards SHALL display the same gradient styling

### Requirement: Workspace status SHALL NOT appear in SectionCards

The "Workspace Status" indicator SHALL be removed from SectionCards. Its content SHALL be relocated to the sidebar footer or another appropriate location.

#### Scenario: SectionCards does not render workspace status

- **WHEN** SectionCards component renders
- **THEN** no "Workspace Status" metric card or element SHALL be present in the grid
