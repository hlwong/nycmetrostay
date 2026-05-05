## ADDED Requirements

### Requirement: Score-driving location inputs SHALL be cached separately from display-only POI context
The system SHALL keep score-driving location caches separate from user-configurable display-only POI context caches.

Score-driving caches SHALL contain only the inputs needed to derive `Location Fit`.

Display-only caches SHALL contain the user-radius-based POI context used for UI display.

#### Scenario: Scoring and display read different POI caches
- **WHEN** the system computes `Location Fit` and also renders nearby POI context
- **THEN** score-driving calculations use scoring caches
- **THEN** nearby POI context uses display-only caches

### Requirement: User display radius SHALL NOT change Location Fit
Changing the user-configured POI display radius SHALL affect only display-only POI context and SHALL NOT change the fixed score-driving location inputs used for `Location Fit`.

#### Scenario: Changing display radius invalidates context without changing rank
- **WHEN** a user changes the POI display radius
- **THEN** the display-only POI context is marked stale until the user explicitly refreshes it
- **THEN** the apartment's `Location Fit` remains based on the same fixed score-driving inputs

### Requirement: The UI SHALL indicate when cached display context no longer matches the current radius preference
When the current POI display radius differs from the cached display-only context radius, the UI SHALL indicate that the displayed context is based on the prior cached radius until the user refreshes it.

#### Scenario: Board shows cached vs selected radius
- **WHEN** a user changes the POI display radius but has not yet refreshed display context
- **THEN** the UI shows that the current displayed context is still based on the cached radius
