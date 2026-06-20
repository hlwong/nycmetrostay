## ADDED Requirements

### Requirement: Telemetry tracking SHALL be provided by a reusable hook

The system SHALL provide a `useTelemetryTracker(faro)` hook that returns a `track` function for dispatching flow events. The hook SHALL encapsulate the `faro?.api.pushEvent("flow_event", ...)` pattern, accepting an event name, context string, and optional overrides.

The `track` function SHALL be stable across renders (via `useCallback`) and SHALL silently no-op when `faro` is undefined or gated.

#### Scenario: Track function dispatches a flow event

- **WHEN** a component calls `track("viewport_search", "search: midtown")`
- **THEN** Faro receives a `flow_event` with `event_name: "viewport_search"` and `context: "search: midtown"`
- **AND** the event includes `flow_name: "workspace_interaction"` and `outcome: "success"` by default

#### Scenario: Track function accepts overrides

- **WHEN** a component calls `track("apartment_load_failed", "network error", { flow_name: "apartment_load", outcome: "failure" })`
- **THEN** the event uses the provided `flow_name` and `outcome` instead of defaults

#### Scenario: Track no-ops when Faro is unavailable

- **WHEN** `useTelemetryTracker` is called with `faro === undefined`
- **THEN** `track()` completes without error and without dispatching any event

### Requirement: Pass-through event handlers SHALL be inlined into JSX

The system SHALL inline handler functions that are pure pass-throughs (dispatch to `workspace.actions` or `setState`, plus optional telemetry tracking) directly into JSX props, eliminating named function indirection.

#### Scenario: Search query change dispatches filter action and tracks event

- **WHEN** a user types in the search input
- **THEN** `workspace.actions.setSearchQuery(value)` is called
- **AND** a `viewport_search` telemetry event is tracked with the search context
- **AND** the implementation uses an inline JSX callback, not a named handler function
