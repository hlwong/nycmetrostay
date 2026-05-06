# operational-observability Specification

## Purpose
TBD - created by archiving change add-operational-observability. Update Purpose after archive.

## Requirements

### Requirement: Backend exposes operational metrics
The backend SHALL expose Prometheus metrics at `GET /metrics` that report operational metrics for HTTP requests, database activity, external provider calls, and frontend-v2 telemetry handling.

#### Scenario: Prometheus scrapes backend metrics
- **WHEN** Prometheus requests `GET /metrics`
- **THEN** the response contains metrics for HTTP request counts and latency, database call counts and latency, external provider call counts and latency, and frontend-v2 telemetry event counts

#### Scenario: Metrics families are stable
- **WHEN** the backend records an operational event
- **THEN** it updates one of these metric families: `nycmetrostay_http_requests_total`, `nycmetrostay_http_request_duration_seconds`, `nycmetrostay_db_operations_total`, `nycmetrostay_db_operation_duration_seconds`, `nycmetrostay_provider_calls_total`, `nycmetrostay_provider_call_duration_seconds`, or `nycmetrostay_frontend_telemetry_total`

#### Scenario: Metrics stay low-cardinality
- **WHEN** a request, database call, or provider call is recorded
- **THEN** the metric labels identify only the route template, operation class, provider name, or status class rather than apartment IDs, addresses, or raw URLs

### Requirement: Backend emits structured operational logs
The backend SHALL write structured JSON logs for HTTP requests and operational failures so the logs can be searched through `docker compose logs` and a centralized log sink.

#### Scenario: Request logs include operational context
- **WHEN** the backend completes an HTTP request
- **THEN** the log entry includes the request route, method, status, duration, and request identifier

#### Scenario: Internal failures are logged with enough context to debug
- **WHEN** a database operation or provider call fails
- **THEN** the backend logs the operation name, failure type, duration when available, and a concise error summary

#### Scenario: Log fields are consistent
- **WHEN** any operational log entry is emitted
- **THEN** it is emitted as a JSON object with a stable structured set of fields including level, component, operation, request_id when available, duration_ms when available, and error when present

### Requirement: Backend provides request correlation identifiers
The backend SHALL attach a stable correlation identifier in an `X-Request-Id` response header for each HTTP response and use the same identifier in request logs so frontend-v2 telemetry can be joined to backend activity.

#### Scenario: Response carries correlation id
- **WHEN** the backend returns an HTTP response
- **THEN** the response includes an `X-Request-Id` header that can be read by the frontend-v2

#### Scenario: Request logs reuse the same identifier
- **WHEN** the backend logs a completed request
- **THEN** the log entry includes the same correlation identifier that was attached to the response

### Requirement: Backend accepts frontend-v2 operational telemetry
The backend SHALL accept small structured telemetry events from the frontend-v2 at `POST /api/telemetry` and write them through the same operational logging pipeline as server-side events.

#### Scenario: Frontend-v2 event reaches the backend log pipeline
- **WHEN** the frontend-v2 sends a telemetry event for a critical flow
- **THEN** the backend records the event name, flow context, and any available request correlation identifier

#### Scenario: Telemetry payload is minimally structured
- **WHEN** the frontend-v2 submits a telemetry event
- **THEN** the event includes `event_name`, `flow_name`, `outcome`, and either `context` or `summary`

#### Scenario: Telemetry outcomes are bounded
- **WHEN** the frontend-v2 submits a telemetry event
- **THEN** the outcome is one of success, fallback, failure, or dropped

#### Scenario: Telemetry flow names are bounded
- **WHEN** the frontend-v2 submits a telemetry event
- **THEN** the flow name identifies a bounded operational flow such as apartment load, apartment save, refresh, preferences save, map refresh, workspace interaction, external handoff, or runtime error capture

#### Scenario: Telemetry endpoint is operationally safe
- **WHEN** the frontend-v2 submits a telemetry event
- **THEN** the backend accepts the event without affecting the user-visible API response for the originating flow and returns a no-content response

#### Scenario: Telemetry submission is non-blocking to the flow
- **WHEN** the frontend-v2 submits a telemetry event
- **THEN** the originating user action continues without waiting on telemetry delivery

### Requirement: Frontend-v2 emits operational telemetry for critical flows
The frontend-v2 SHALL emit operational telemetry for critical flows including apartment loading, apartment save, refresh, preference save, fallback-to-cache or fallback-to-demo behavior, and bounded workspace interaction transitions.

#### Scenario: Failed save is observable
- **WHEN** a save request fails or falls back to cached state
- **THEN** the frontend-v2 records an operational event that can be correlated with the backend request identifier when available

#### Scenario: Fallback behavior is visible
- **WHEN** the frontend-v2 uses cached or demo data instead of live API data
- **THEN** the frontend-v2 records which fallback path was used and the affected flow name

#### Scenario: Focus and compare transitions are observable
- **WHEN** the user changes the focused apartment across surfaces or changes compare-set state
- **THEN** the frontend-v2 records a bounded operational event for that state transition
- **AND THEN** the event identifies the interaction surface or transition type without turning into raw click analytics

#### Scenario: Explicit viewport-scoped search is observable
- **WHEN** the user triggers an explicit viewport-scoped search action such as `Search this area`
- **THEN** the frontend-v2 records a bounded operational event for that action
- **AND THEN** the event does not require emitting telemetry for every underlying pan or zoom interaction

#### Scenario: External handoff actions are observable
- **WHEN** the user opens an external handoff such as Google Maps from the apartment, commute, or POI UI
- **THEN** the frontend-v2 records a bounded operational event identifying the handoff target kind
- **AND THEN** the event can be searched in logs without requiring a dedicated high-cardinality metric label

### Requirement: Frontend-v2 preserves request identifiers from API responses
The frontend-v2 SHALL preserve the `X-Request-Id` header from API responses for use in later telemetry events for the same flow.

#### Scenario: Request id is captured from the API response
- **WHEN** the frontend-v2 receives an API response for a critical flow
- **THEN** it stores the response `X-Request-Id` value when present

#### Scenario: Request id is captured on failed responses
- **WHEN** the frontend-v2 receives a non-OK API response for a critical flow
- **THEN** it still stores the response `X-Request-Id` value when present

#### Scenario: Request id is attached to the related telemetry event
- **WHEN** the frontend-v2 emits telemetry for that flow
- **THEN** the telemetry event includes the stored request identifier when one is available

### Requirement: Frontend-v2 observability is mode-agnostic
The frontend-v2 SHALL preserve the same observability behavior whether it is run directly with Vite or through Docker Compose, with only the `/api` proxy target changing between modes.

#### Scenario: Direct-run frontend-v2 still emits telemetry
- **WHEN** the frontend-v2 is running directly with Vite
- **THEN** it still captures request identifiers and emits telemetry events through the same API contract as Docker mode

#### Scenario: Docker-run frontend-v2 behaves the same
- **WHEN** the frontend-v2 is running in Docker Compose
- **THEN** it still captures request identifiers and emits telemetry events through the same API contract as direct-run mode

### Requirement: Frontend-v2 captures global runtime errors
The frontend-v2 SHALL record uncaught browser errors and unhandled promise rejections as operational telemetry events so runtime failures can be correlated with backend activity.

#### Scenario: Unhandled rejection is observable
- **WHEN** the browser emits an unhandled promise rejection
- **THEN** the frontend-v2 submits an operational telemetry event that identifies the failure class and the active flow when available

#### Scenario: Uncaught error is observable
- **WHEN** the browser emits an uncaught runtime error
- **THEN** the frontend-v2 submits an operational telemetry event that identifies the failure class and the active flow when available

### Requirement: Frontend-v2 telemetry does not recurse on itself
The frontend-v2 SHALL avoid reporting telemetry transport failures back through the same telemetry path so the observability system does not generate recursive error loops.

#### Scenario: Telemetry transport failure is not re-reported
- **WHEN** submitting a telemetry event fails
- **THEN** the frontend-v2 does not emit a second telemetry event for that transport failure

### Requirement: Frontend-v2 interaction telemetry remains operational rather than analytical
The frontend-v2 SHALL keep interaction telemetry focused on bounded state transitions and explicit actions that help debug the app, and SHALL avoid broad behavior tracking.

#### Scenario: Low-level interaction noise is excluded
- **WHEN** the user hovers, scrolls, drags the map, or types within ordinary controls
- **THEN** the frontend-v2 does not emit telemetry for those low-level interactions by default

#### Scenario: Detailed interaction traces stay in logs, not metric labels
- **WHEN** the frontend-v2 emits a bounded interaction event
- **THEN** Prometheus aggregation remains limited to bounded flow/outcome dimensions
- **AND THEN** detailed interaction shape is preserved through structured log fields and compact context suitable for Loki search

### Requirement: Local observability services are available in Docker Compose
The Docker Compose stack SHALL include local observability services for metrics collection and log storage, and those services SHALL be configured to observe the backend and application containers.

#### Scenario: Compose starts observability services
- **WHEN** the developer runs `docker compose up --build`
- **THEN** the observability services start alongside the frontend-v2 and backend services

#### Scenario: Local debugging uses shared data sources
- **WHEN** the developer inspects the local observability stack
- **THEN** Prometheus can query backend metrics and Loki can query backend and frontend-v2 logs from the local stack

### Requirement: Grafana is optional in Docker Compose
The Docker Compose stack SHALL support Grafana as an optional service that can be enabled without changing the core observability path, and the optional service SHALL be activated through a compose profile named `grafana`.

#### Scenario: Base stack works without Grafana
- **WHEN** the developer starts the default compose stack
- **THEN** the observability path still works with Prometheus, Loki, Alloy, and stdout logs even if Grafana is not started

#### Scenario: Optional Grafana receives a starter dashboard
- **WHEN** the developer enables Grafana
- **THEN** Grafana can query Prometheus metrics and Loki logs and exposes a starter operational dashboard with panels for request latency, database activity, provider activity, and telemetry events

### Requirement: Observability state persists across container restarts
The Docker Compose stack SHALL persist Prometheus and Loki data in named volumes, and SHALL persist Grafana data when Grafana is enabled, so metrics history, dashboards, and recent logs survive container restarts.

#### Scenario: Restart keeps observability data
- **WHEN** the developer stops and starts the compose stack again
- **THEN** previously configured dashboards when enabled, recent log history, and recent metrics history remain available
