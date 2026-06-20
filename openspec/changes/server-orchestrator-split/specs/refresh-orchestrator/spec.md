## ADDED Requirements

### Requirement: Refresh lifecycle logic SHALL reside in a dedicated orchestrator module

The system SHALL implement background refresh orchestration in a dedicated `RefreshOrchestrator` module separate from HTTP handlers. The orchestrator SHALL own the full refresh lifecycle: loading the apartment, invoking provider clients, applying scoring, persisting results, and setting refresh status.

The HTTP server SHALL delegate refresh operations to the orchestrator rather than implementing refresh logic inline.

#### Scenario: Orchestrator can be tested without HTTP server

- **WHEN** a test constructs a `RefreshOrchestrator` with a `*data.Store` and `*integrations.Clients`
- **THEN** the test can invoke `RecomputeAll` or trigger a refresh
- **AND** verify results without standing up an HTTP listener

#### Scenario: HTTP handlers delegate refresh to orchestrator

- **WHEN** a `POST /api/apartments` creates an apartment
- **THEN** the handler calls `s.orchestrator.RefreshInBackground(apartmentID, domains)`
- **AND** the orchestrator performs the same refresh sequence as before the refactor

#### Scenario: Goroutine panic sets refresh status to failed

- **WHEN** a background refresh goroutine panics
- **THEN** the orchestrator recovers and sets the apartment's refresh status to `RefreshFailed`
- **AND** logs the panic

#### Scenario: All refresh domains fail sets status to failed

- **WHEN** every requested refresh domain fails for an apartment
- **THEN** the orchestrator sets the apartment's refresh status to `RefreshFailed`
- **AND** the apartment's existing data is preserved (not erased)

### Requirement: Invalidation logic SHALL move to the orchestrator

The system SHALL implement address-derived data invalidation (`invalidateAddressDerivedData`) and preference-change invalidation (`invalidateForPreferenceChanges`) within the orchestrator module.

#### Scenario: Address change triggers invalidation via orchestrator

- **WHEN** an apartment's address changes and the handler calls invalidation
- **THEN** the orchestrator zeros location-derived payloads and typed fields
- **AND** the apartment is marked `RefreshPending`

### Requirement: Recompute on preference change SHALL be an orchestrator operation

The system SHALL recompute scores for all apartments when scoring preferences change via the orchestrator's `RecomputeAll` method.

#### Scenario: Scoring preference save triggers recompute via orchestrator

- **WHEN** a `PUT /api/scoring` request changes preferences
- **THEN** the handler delegates to `s.orchestrator.RecomputeAll(ctx, previousPrefs, newPrefs)`
- **AND** all apartments are re-scored against the new preferences
- **AND** results are persisted via the store
