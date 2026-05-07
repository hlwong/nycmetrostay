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

The apartment detail dialog SHALL display `positiveTags`, `warningTags`, post-tour review ratings (`layoutSpaceRating`, `buildingCommonRating`, `streetNoiseRating`, `valueAfterSeeingRating`), listing source information (`sourceName`, `sourceListingId`), and data freshness indicators when `displayContextStale` is true or relevant timestamps exist.

#### Scenario: Comparison view highlights deltas between apartments
- **WHEN** the CompareSheet displays two or more apartments
- **THEN** the apartment with the lowest rent is highlighted in green
- **THEN** the apartment with the highest `finalDecisionScore` is displayed in bold
- **THEN** amenities unique to one apartment are visually distinguished from shared amenities

#### Scenario: Detail dialog shows tags and review data
- **WHEN** an apartment has `positiveTags` or `warningTags`
- **THEN** the detail dialog displays them as colored badges
- **WHEN** an apartment has post-tour review ratings
- **THEN** the detail dialog displays them as labeled numeric values
- **WHEN** an apartment has `displayContextStale` set to true
- **THEN** the detail dialog displays an amber "Data may be stale" indicator
