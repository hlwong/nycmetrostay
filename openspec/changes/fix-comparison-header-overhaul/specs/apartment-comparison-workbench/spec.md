## MODIFIED Requirements

### Requirement: The application SHALL provide a side-by-side apartment comparison workbench
The application SHALL present multiple apartments in one comparison view.

The initial comparison workbench SHALL target modern desktop browsers, primarily Safari and Chrome. Mobile-first or small-screen-optimized behavior SHALL NOT be required for the initial version.

For each apartment, the comparison workbench SHALL display:
- apartment identity facts: `addressInput` with borough extracted from `addressNormalized` as subtitle; `rent`; `bedrooms` and `bathrooms` when available
- `searchFitScore`, `locationFit`, and `apartmentSpecFit`
- `reviewAdjustment` and `finalDecisionScore` when review data exists
- top-level `confidence` for visible score sets
- `mustHaveState` summary
- key location facts: `computed.nearestSubwayMinutes` and `computed.commuteMinutes` displayed as "{n}m subway / {n}m commute"
- relevant apartment feature facts (`elevator`, `laundry`, `doorman`, `dishwasher`, `liveInSuper`) and fit-related information
- selected POI context from `computed.poiContext`
- `workflowStatus` displayed as a colored badge (new=gray, maybe=yellow, toured=blue, shortlist=green, rejected=red)
- qualitative annotations: `positiveTags`, `warningTags`, `shortNote`, and `detailedNote`

The comparison view SHALL highlight deltas between apartments: the best value (lowest rent) SHALL be rendered in a distinguishing style, the best score SHALL be rendered in bold, and amenities unique to each apartment SHALL be rendered with a distinguishing indicator.

The header section SHALL display the best available decision score, computed as `max(finalDecisionScore)` across visible apartments.

#### Scenario: Users compare multiple apartments in one view
- **WHEN** a user opens the comparison workbench with two or more apartments
- **THEN** the application shows their scores, facts, and annotations in one directly comparable layout

#### Scenario: Comparison view highlights deltas between apartments
- **WHEN** the CompareSheet displays two or more apartments
- **THEN** the apartment with the lowest rent is highlighted in green
- **THEN** the apartment with the highest `finalDecisionScore` is displayed in bold
- **THEN** amenities unique to one apartment are visually distinguished from shared amenities

#### Scenario: Header shows best final decision score
- **WHEN** apartments have `finalDecisionScore` values available
- **THEN** the "Best Score" header metric displays `max(finalDecisionScore)` across all visible apartments

#### Scenario: Workflow status badges use distinct colors
- **WHEN** an apartment's `workflowStatus` is "shortlist"
- **THEN** the badge renders in green
- **WHEN** an apartment's `workflowStatus` is "rejected"
- **THEN** the badge renders in red
- **WHEN** an apartment's `workflowStatus` is "toured"
- **THEN** the badge renders in blue
- **WHEN** an apartment's `workflowStatus` is "maybe"
- **THEN** the badge renders in yellow
- **WHEN** an apartment's `workflowStatus` is "new"
- **THEN** the badge renders in gray
