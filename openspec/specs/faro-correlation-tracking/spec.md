# faro-correlation-tracking Specification

## Purpose
TBD - created by archiving change faro-correlation-tracking. Update Purpose after archive.
## Requirements
### Requirement: Frontend generates correlation ID per API operation

The frontend API client SHALL generate a unique correlation ID for each logical operation and include it as the `X-Request-Id` request header.

#### Scenario: Correlation ID is generated and sent

- **WHEN** any `fetchJSON` call is made (load apartments, save apartment, refresh, etc.)
- **THEN** a UUIDv4 is generated via `crypto.randomUUID()` before the fetch is dispatched
- **AND THEN** the `X-Request-Id` header is set on the HTTP request to the generated UUID
- **AND THEN** the backend receives the correlation ID in the request header

#### Scenario: Raw fetch calls also include correlation ID

- **WHEN** `refreshApartment` or `refreshBatch` makes a raw `fetch()` call (bypassing `fetchJSON`)
- **THEN** a UUIDv4 is generated and included as the `X-Request-Id` header
- **AND THEN** the refresh status polling requests reuse the same correlation ID

#### Scenario: Backend preserves frontend-generated correlation ID

- **WHEN** the backend receives an `X-Request-Id` header from the frontend
- **THEN** the backend uses that value as the request context correlation ID
- **AND THEN** the `X-Request-Id` response header echoes the same correlation ID back
- **AND THEN** the JSON log entry includes the frontend-generated correlation ID

#### Scenario: Backend falls back when no correlation ID is provided

- **WHEN** the backend receives a request without an `X-Request-Id` header
- **THEN** the backend generates a new UUID as the correlation ID
- **AND THEN** the generated ID is returned in the `X-Request-Id` response header

### Requirement: Flow-level telemetry consolidated through Faro pushEvent

The application SHALL emit flow-level telemetry events through Faro's `pushEvent` API instead of the separate `POST /api/telemetry` endpoint, so all observability signals share a single transport path and carry browser session context. The exact payload shapes SHALL match the existing `sendTelemetry` call sites — only the transport mechanism changes and the `request_id` field is added.

> **Payload authority:** The `api-telemetry-wiring` MODIFIED spec defines the exact field names per event type. Illustrative examples below show the pattern; refer to `api-telemetry-wiring` for authoritative field shapes.

#### Scenario: Apartment load failure emits through Faro

- **WHEN** `loadApartments` falls back to demo data due to API failure
- **THEN** the application calls `faro.api.pushEvent("flow_event", { ...existing payload fields..., request_id: <correlationId> })` preserving the current `sendTelemetry` payload shape
- **AND THEN** Faro transports the event to Alloy with the Faro session ID automatically attached
- **AND THEN** the event is queryable in Loki alongside browser-native signals

#### Scenario: Apartment save failure emits through Faro

- **WHEN** `saveApartment` fails with an API error
- **THEN** the application calls `faro.api.pushEvent("flow_event", { ...existing payload fields..., request_id: <correlationId> })` preserving the current `sendTelemetry` payload shape
- **AND THEN** the event carries the correlation ID matching the failed API request

#### Scenario: Unhandled React error emits through Faro

- **WHEN** the React error boundary catches an unhandled rendering error
- **THEN** the error boundary calls `faro.api.pushEvent("flow_event", { ...existing payload fields..., request_id: <correlationId> })` preserving the current ErrorBoundary payload shape
- **AND THEN** the event is linked to the Faro session where the error occurred

#### Scenario: pushEvent failure degrades silently

- **WHEN** `faro.api.pushEvent` fails (Faro not initialized, Alloy unreachable, transport queue full)
- **THEN** the error is caught and silently ignored
- **AND THEN** no user-visible toast, banner, or console error is displayed
- **AND THEN** the application continues normal operation

### Requirement: Correlation ID links API requests to Faro event context

Every Faro flow event SHALL carry a `request_id` field matching the `X-Request-Id` of the associated API operation, so API requests and telemetry events can be correlated in logs.

#### Scenario: Flow event request_id matches API request header

- **WHEN** an API request is sent with `X-Request-Id: abc-123`
- **AND THEN** a flow telemetry event is emitted for that operation
- **THEN** the event's `request_id` field is `"abc-123"`
- **AND THEN** the event's Faro `session_id` is automatically attached
- **AND THEN** both fields are queryable in Loki

#### Scenario: Faro session ID links flow events to browser session

- **WHEN** a flow telemetry event is emitted via `pushEvent`
- **THEN** Faro automatically attaches the current browser session ID
- **AND THEN** all flow events from the same browser session share the same session ID
- **AND THEN** flow events can be filtered by session in Loki to see the full user journey

#### Scenario: UI-only events generate their own correlation ID

- **WHEN** a telemetry event is emitted for a pure UI interaction with no associated API call (e.g., viewport search, compare mode toggle, apartment focus change)
- **THEN** a fresh correlation ID is generated via `generateRequestId()` at the call site
- **AND THEN** the generated ID is passed as `request_id` in the `pushEvent` call
- **AND THEN** the event can still be correlated with Faro session context but not with a specific API request

