# api-telemetry-wiring Specification

## Purpose
TBD - created by archiving change wire-backend-to-frontend. Update Purpose after archive.
## Requirements
### Requirement: Apartment load failures SHALL report telemetry

When `loadApartments` falls back to demo data due to API failure, the application SHALL send a telemetry event via `faro.api.pushEvent("flow_event", { ... })` with `flow_name: "apartment_load"`, `outcome: "fallback"`, and the correlation ID from the failed API request.

#### Scenario: API load failure sends telemetry

- **WHEN** `fetch('/api/apartments')` fails with a network error
- **THEN** `faro.api.pushEvent` is called with `{ event_name: "apartment_load_failed", flow_name: "apartment_load", outcome: "fallback", summary: "API unreachable, using demo data", request_id: <correlationId> }`
- **THEN** pushEvent failure does not affect the fallback data load

### Requirement: Apartment save failures SHALL report telemetry

When `saveApartment` fails (API error), the application SHALL send a telemetry event via `faro.api.pushEvent("flow_event", { ... })` with `flow_name: "apartment_save"`, `outcome: "failure"`, and the correlation ID from the failed API request.

#### Scenario: Save failure sends telemetry

- **WHEN** `saveApartment(apt, true)` fails with an API error
- **THEN** `faro.api.pushEvent` is called with `{ event_name: "apartment_save_failed", flow_name: "apartment_save", outcome: "failure", summary: error.message, request_id: <correlationId> }`
- **THEN** pushEvent failure does not affect the rollback behavior

### Requirement: Unhandled React errors SHALL report telemetry

A React error boundary SHALL catch unhandled rendering errors and send a telemetry event via `faro.api.pushEvent("flow_event", { ... })` preserving the existing payload shape: `flow_name: "runtime_error"`, `outcome: "error"`, `error_message`, and `component_stack`.

#### Scenario: Unhandled render error sends telemetry

- **WHEN** a React component throws an unhandled error during rendering
- **THEN** the error boundary catches the error
- **THEN** `faro.api.pushEvent` is called with `{ flow_name: "runtime_error", outcome: "error", error_message: error.message, component_stack: info.componentStack?.slice(0, 1000), request_id: <correlationId> }`
- **THEN** the error boundary displays a fallback UI

### Requirement: Telemetry send failures SHALL be silent

If `faro.api.pushEvent` fails (Faro not initialized, Alloy unreachable, transport queue full), the application SHALL swallow the error silently — no user-visible notification, no retry loop.

#### Scenario: Faro transport is unavailable

- **WHEN** `faro.api.pushEvent` is called but Faro is not initialized or the transport fails
- **THEN** the error is caught and silently ignored
- **THEN** no toast, banner, or console error is shown to the user

### Requirement: Flow telemetry SHALL emit through Faro pushEvent

Flow-level telemetry events SHALL be emitted through `faro.api.pushEvent("flow_event", { ... })` instead of `POST /api/telemetry`, carrying the same event payload shape plus a `request_id` field matching the `X-Request-Id` of the associated API operation.

#### Scenario: pushEvent carries all existing telemetry fields

- **WHEN** a telemetry event is emitted through Faro
- **THEN** the event payload includes `event_name`, `flow_name`, `outcome`, and any additional context fields (e.g., `summary`, `context`)
- **AND THEN** the event payload includes `request_id` matching the `X-Request-Id` header of the associated API request

#### Scenario: pushEvent payload shape matches sendTelemetry

- **WHEN** a previously `sendTelemetry`-based event is migrated to `pushEvent`
- **THEN** the event name, flow name, outcome, and context fields are preserved
- **AND THEN** only the transport mechanism changes (from `POST /api/telemetry` to Faro transport via Alloy)

