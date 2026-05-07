# apartment-comparison-workbench Specification

## Purpose

The application SHALL provide a side-by-side apartment comparison workbench
## Requirements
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

### Requirement: The workbench SHALL use fixed default comparison rows and sorting
The initial comparison workbench SHALL default to showing these rows:
- address
- rent
- beds or baths
- workflow status
- `Search Fit Score`
- `Review Adjustment`
- `Final Decision Score`
- `Location Fit`
- `Apartment Spec Fit`
- commute
- subway access
- essentials
- must-have summary state
- key feature summary
- tags
- warnings
- short note

The initial default sort SHALL use the best available score in descending order, meaning `Final Decision Score` when present and otherwise `Search Fit Score`, with lower rent as the first tie-breaker and shorter commute as the second tie-breaker.

Softer POI context such as parks, restaurants, gyms, museums, bookstores, tennis, libraries, airports, bodegas, and other shopping SHOULD remain collapsed by default.

#### Scenario: Default board prioritizes the strongest decision signals
- **WHEN** a user first opens the comparison workbench
- **THEN** the application shows the fixed default rows and default sort intended for quick apartment triage

### Requirement: The workbench SHALL support desktop-oriented comparison density
The comparison workbench SHALL support layouts that take advantage of desktop screen width, including aligned comparison rows and multiple visible apartment columns.

The initial design SHALL prioritize desktop legibility and direct side-by-side comparison over mobile responsiveness.

#### Scenario: Desktop layout preserves multi-column comparison context
- **WHEN** a user views the comparison workbench in a supported desktop browser
- **THEN** the application presents a dense comparison-oriented layout that keeps multiple apartments visible at the same time

### Requirement: The header SHALL display the best score and a persistent Compare button
The header section SHALL display the best available decision score, computed as `max(finalDecisionScore)` across visible apartments. A persistent "Compare (N)" button SHALL be available in the header, opening the comparison sheet directly.

#### Scenario: Header shows best final decision score
- **WHEN** apartments have `finalDecisionScore` values available
- **THEN** the "Best Score" header metric displays `max(finalDecisionScore)` across all visible apartments

#### Scenario: Header Compare button opens the workbench
- **WHEN** a user clicks "Compare (N)" in the header
- **THEN** the comparison workbench opens, pre-populated with the current compare-selected apartments

### Requirement: The application SHALL support manual apartment review inputs
The application SHALL allow users to record manual apartment review inputs including:
- positive tags
- warning tags
- short notes
- optional detailed notes
- optional manual review ratings for later-stage adjustment

The review-adjustment categories SHALL include:
- `Layout / Space Reality`
- `Building / Common Areas`
- `Street / Noise / Feel`
- `Value After Seeing It`

The application SHALL support workflow states including:
- `new`
- `maybe`
- `toured`
- `shortlist`
- `rejected`

#### Scenario: A toured apartment can carry qualitative review state
- **WHEN** a user updates an apartment after learning more about it or touring it
- **THEN** the application allows the user to record notes, tags, warnings, and workflow status on that apartment

#### Scenario: A toured apartment can show baseline and adjusted decision views together
- **WHEN** an apartment has post-tour review ratings
- **THEN** the comparison workbench shows both the original `Search Fit Score` and the resulting `Final Decision Score`

- **THEN** the visible `Final Decision Score` also carries the apartment's top-level confidence state

### Requirement: The workbench SHALL surface must-have results as explicit states
The workbench SHALL display must-have results using these states:
- `Matches must-haves`
- `Has unresolved must-haves`
- `Fails must-have`

`Fails must-have` apartments SHALL remain visible by default and SHALL be presented as strong warnings rather than silently removed.

#### Scenario: Must-have failures stay visible unless the user hides them
- **WHEN** an apartment fails a must-have preference
- **THEN** the workbench continues to display that apartment with a strong warning state

### Requirement: The application SHALL support comparison-friendly sorting and filtering
The application SHALL support sorting or filtering apartments by useful comparison dimensions including:
- score
- price
- commute
- subway access
- workflow state

The initial filtering defaults SHALL:
- hide rejected apartments by default
- continue showing must-have failures by default
- continue showing unresolved must-haves by default

The initial workbench SHOULD support toggles for:
- showing rejected apartments
- hiding must-have failures
- showing only shortlisted apartments
- showing only toured apartments

#### Scenario: Users narrow the board to the most relevant candidates
- **WHEN** a user applies score, price, or status-based comparison controls
- **THEN** the application updates the workbench to help the user focus on the most relevant apartments

### Requirement: The application SHALL support on-demand refresh from the comparison workbench
The comparison workbench SHALL allow users to refresh external data for one apartment or for a selected set of apartments.

The initial workbench SHALL NOT require background auto-refresh for enrichment, commute, or POI data.

#### Scenario: User refreshes a selected batch of apartments
- **WHEN** a user selects multiple apartments in the workbench and requests refresh
- **THEN** the application refreshes the external data for only that selected set of apartments
- **THEN** unselected apartments keep their existing cached results

### Requirement: The application SHALL provide a structured add and edit workflow
The application SHALL provide a structured apartment entry and edit workflow that groups:
- basic info
- imported or reviewed listing facts
- computed context
- annotations and workflow state

The application SHALL preserve already computed context and source provenance when apartments are edited later.

The add and edit workflow SHALL allow users to request explicit refresh for the current apartment without forcing refresh of every apartment in the board.

#### Scenario: Editing an apartment preserves comparison context
- **WHEN** a user reopens an apartment for editing after enrichment or scoring has already occurred
- **THEN** the application preserves previously computed and source-related context while allowing the user to update apartment facts and annotations

