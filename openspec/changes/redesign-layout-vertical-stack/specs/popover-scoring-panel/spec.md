## ADDED Requirements

### Requirement: Scoring controls SHALL render inside a Popover

The `ScoringConfigPanel` content SHALL render inside a Radix UI Popover, triggered by the Scoring sidebar entry button. The popover SHALL contain all existing scoring form controls: budget range, bedrooms min/max, bathrooms min/max, square footage, feature importance dropdowns, POI radius, commute destination, and commute arrive-by time.

#### Scenario: Clicking Scoring sidebar entry opens popover
- **WHEN** a user clicks the Scoring sidebar entry (icon or label)
- **THEN** a popover opens to the right of the sidebar, positioned near the Scoring entry
- **THEN** the popover contains all scoring config form controls

#### Scenario: Popover contains all existing scoring controls
- **WHEN** the ScoringPopover is open
- **THEN** budget minimum and maximum number inputs are visible
- **THEN** bedrooms and bathrooms min/max number inputs are visible
- **THEN** square footage minimum and ideal number inputs are visible
- **THEN** feature importance dropdowns (elevator, laundry, doorman, live-in super, dishwasher) are visible
- **THEN** POI radius number input is visible
- **THEN** commute destination text input and arrive-by time inputs are visible

### Requirement: Scoring config SHALL save on change when accessed via popover

The existing debounced save behavior SHALL be preserved when scoring config is accessed through the popover. Changes to any form field SHALL trigger a debounced (300ms) save to the backend.

#### Scenario: Field change in popover triggers debounced save
- **WHEN** a user changes the budget minimum from 2500 to 3000 inside the popover
- **THEN** after a 300ms debounce, a PUT request is sent to the scoring API
- **THEN** the popover remains open during and after the save

#### Scenario: Save failure shows warning inside popover
- **WHEN** a scoring save fails while the popover is open
- **THEN** a transient warning "Could not sync scoring config" appears inside the popover
- **THEN** the local form value is preserved
- **THEN** the popover remains open

### Requirement: ScoringPopover SHALL be independently openable

The ScoringPopover and FilterPopover SHALL have independent open/close states. Opening the ScoringPopover SHALL NOT close the FilterPopover, and vice versa.

#### Scenario: Opening Scoring does not close Filters
- **WHEN** the FilterPopover is open and a user clicks the Scoring sidebar entry
- **THEN** the ScoringPopover opens
- **THEN** the FilterPopover remains open

### Requirement: Scoring popover content SHALL scroll if it exceeds viewport height

The scoring popover content SHALL be constrained to a maximum height of 80% of the viewport height (`max-h-[80vh]`) with vertical scrolling (`overflow-y-auto`) if content exceeds this limit.

#### Scenario: Popover scrolls when scoring config is too tall
- **WHEN** the ScoringPopover is open on a short viewport (e.g., 768px height)
- **THEN** the popover height is capped at 80vh
- **THEN** a vertical scrollbar appears to access all scoring controls
- **THEN** all scoring controls remain accessible via scrolling
