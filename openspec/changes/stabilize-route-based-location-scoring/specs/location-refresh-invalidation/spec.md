## ADDED Requirements

### Requirement: Location scoring caches SHALL be invalidated when score-driving source inputs change
The system SHALL invalidate and recompute only the location caches affected by the source input that changed.

The initial invalidation rules SHALL include:
- address or geocoded location change -> invalidate geocode-dependent location scoring caches
- commute destination or commute timing change -> invalidate commute cache only
- POI display radius change -> invalidate display-only POI context cache only

#### Scenario: Commute settings change without forcing unrelated location refresh
- **WHEN** a user changes commute destination or arrival-time settings
- **THEN** the system invalidates commute-derived scoring inputs
- **THEN** it does not force unrelated score-driving POI caches to refresh solely because commute settings changed

### Requirement: Cached location scoring inputs SHALL remain stable until explicit refresh or relevant source-input change
The system SHALL preserve cached score-driving location inputs until the user explicitly refreshes them or a relevant source input changes under the defined invalidation rules.

#### Scenario: Revisiting the board does not recompute stable scoring inputs
- **WHEN** a user revisits the comparison board without refreshing an apartment and without changing relevant source inputs
- **THEN** the system reuses cached score-driving location inputs for scoring
