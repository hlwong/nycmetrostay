# stable-location-display-context Specification

## Purpose
TBD - created by archiving change clarify-poi-cache-contracts. Update Purpose after archive.
## Requirements
### Requirement: Score-driving location inputs SHALL be cached separately from display-only POI context
The system SHALL keep score-driving location caches separate from user-configurable display-only POI context caches.

Score-driving caches SHALL contain only the inputs needed to derive `Location Fit`.

Display-only caches SHALL contain the user-radius-based POI context used for UI display.

Transitional fallback to legacy shared POI payloads MAY be used only when dedicated score-driving payloads for that apartment are absent.

#### Scenario: Scoring and display read different POI caches
- **WHEN** the system computes `Location Fit` and also renders nearby POI context
- **THEN** score-driving calculations use scoring caches
- **THEN** nearby POI context uses display-only caches

#### Scenario: Dedicated scoring cache takes precedence over legacy shared payload
- **WHEN** an apartment has dedicated score-driving POI payload data
- **THEN** score-driving calculations ignore legacy shared POI payload fields for those inputs

### Requirement: User display radius SHALL NOT change Location Fit
Changing the user-configured POI display radius SHALL affect only display-only POI context and SHALL NOT change the fixed score-driving location inputs used for `Location Fit`.

#### Scenario: Changing display radius marks context stale without changing rank
- **WHEN** a user changes the POI display radius
- **THEN** the existing display-only POI context remains available as stale context until explicit refresh
- **THEN** the apartment's `Location Fit` remains based on the same fixed score-driving inputs

### Requirement: The UI SHALL indicate when cached display context no longer matches the current radius preference
When the current POI display radius differs from the cached display-only context radius, the UI SHALL indicate that the displayed context is based on the prior cached radius until the user refreshes it.

#### Scenario: Board shows cached vs selected radius while context is stale
- **WHEN** a user changes the POI display radius but has not yet refreshed display context
- **THEN** the UI shows the selected radius and the cached context radius
- **THEN** the UI indicates refresh is required to update displayed context for the selected radius

