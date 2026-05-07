## ADDED Requirements

### Requirement: Filter controls SHALL render inside a Popover

All apartment filter controls SHALL render inside a Radix UI Popover, triggered by the Filters sidebar entry button. The popover SHALL contain: the search/address input, bedroom toggle group, cost range slider, and amenity/transit/exclusion accordions.

#### Scenario: Clicking Filters sidebar entry opens popover
- **WHEN** a user clicks the Filters sidebar entry (icon or label)
- **THEN** a popover opens to the right of the sidebar
- **THEN** the popover contains all filter controls
- **THEN** the popover is positioned at the top of the sidebar, aligned to the Filters entry

#### Scenario: Popover contains all existing filter controls
- **WHEN** the FilterPopover is open
- **THEN** the search/address text input is visible and functional
- **THEN** the bedroom toggle group (Studio, 1BR, 2BR, 3BR+) is visible and functional
- **THEN** the cost range dual-thumb slider is visible and functional
- **THEN** the secondary filter accordions (Amenities, Transit, Exclusions) are visible and functional

#### Scenario: Filter interactions work inside popover
- **WHEN** a user changes a bedroom toggle inside the popover
- **THEN** the apartment list filters immediately as before
- **WHEN** a user drags the cost slider inside the popover
- **THEN** the apartment list filters immediately as before
- **THEN** the popover remains open while filters are being adjusted

### Requirement: FilterPopover SHALL be independently openable

The FilterPopover and ScoringPopover SHALL have independent open/close states. Opening the FilterPopover SHALL NOT close the ScoringPopover, and vice versa. Users MAY have both popovers open simultaneously.

#### Scenario: Opening Filters does not close Scoring
- **WHEN** the ScoringPopover is open and a user clicks the Filters sidebar entry
- **THEN** the FilterPopover opens
- **THEN** the ScoringPopover remains open

#### Scenario: Both popovers can be open simultaneously
- **WHEN** both the FilterPopover and ScoringPopover are open
- **THEN** both popovers render side by side to the right of the sidebar
- **THEN** interacting with one popover does not affect the other

### Requirement: Popover content SHALL scroll if it exceeds viewport height

The filter popover content SHALL be constrained to a maximum height of 80% of the viewport height (`max-h-[80vh]`) with vertical scrolling (`overflow-y-auto`) if content exceeds this limit.

#### Scenario: Popover scrolls when content is too tall
- **WHEN** the FilterPopover is open on a short viewport (e.g., 768px height)
- **THEN** the popover height is capped at 80vh
- **THEN** a vertical scrollbar appears to access all filter controls
- **THEN** all filter controls remain accessible via scrolling

### Requirement: FilterPopover SHALL have consistent width

The FilterPopover SHALL use a fixed width of 360px (`w-[360px]`) to provide adequate space for sliders, toggle groups, and accordion content.

#### Scenario: Popover maintains consistent width
- **WHEN** the FilterPopover is open
- **THEN** the popover content area is 360px wide
- **THEN** filter controls have adequate horizontal space for comfortable interaction
