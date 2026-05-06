# apartment-comparison-workbench Specification (Delta)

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

#### Scenario: Users compare multiple apartments in one view
- **WHEN** a user opens the comparison workbench with two or more apartments
- **THEN** the application shows their scores, facts, and annotations in one directly comparable layout
