# api-telemetry-wiring Specification

## Purpose

The application SHALL report telemetry events to the backend via `POST /api/telemetry` for error and fallback scenarios.

## ADDED Requirements

### Requirement: Apartment load failures SHALL report telemetry
When `loadApartments` falls back to demo data due to API failure, the application SHALL send a telemetry event with `flow_name: "apartment_load"` and `outcome: "fallback"`.

#### Scenario: API load failure sends telemetry
- **WHEN** `fetch('/api/apartments')` fails with a network error
- **THEN** `sendTelemetry` is called with `{ event_name: "apartment_load_failed", flow_name: "apartment_load", outcome: "fallback", summary: "API unreachable, using demo data" }`
- **THEN** telemetry send failure does not affect the fallback data load

### Requirement: Apartment save failures SHALL report telemetry
When `saveApartment` fails (API error), the application SHALL send a telemetry event with `flow_name: "apartment_save"` and `outcome: "failure"`.

#### Scenario: Save failure sends telemetry
- **WHEN** `saveApartment(apt, true)` fails with an API error
- **THEN** `sendTelemetry` is called with `{ event_name: "apartment_save_failed", flow_name: "apartment_save", outcome: "failure", summary: error.message }`
- **THEN** telemetry send failure does not affect the rollback behavior

### Requirement: Unhandled React errors SHALL report telemetry
A React error boundary SHALL catch unhandled rendering errors and send a telemetry event with `flow_name: "runtime_error"` and `outcome: "failure"`.

#### Scenario: Unhandled render error sends telemetry
- **WHEN** a React component throws an unhandled error during rendering
- **THEN** the error boundary catches the error
- **THEN** `sendTelemetry` is called with `{ event_name: "runtime_error", flow_name: "runtime_error", outcome: "failure", context: error.stack }`
- **THEN** the error boundary displays a fallback UI

### Requirement: Telemetry send failures SHALL be silent
If `POST /api/telemetry` itself fails (network error, backend down), the application SHALL swallow the error silently — no user-visible notification, no retry loop.

#### Scenario: Telemetry backend is unreachable
- **WHEN** `sendTelemetry` is called but the backend is down
- **THEN** the error is caught and silently ignored
- **THEN** no toast, banner, or console error is shown to the user
