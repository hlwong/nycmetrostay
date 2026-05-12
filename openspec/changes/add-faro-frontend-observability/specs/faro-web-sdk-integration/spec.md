## ADDED Requirements

### Requirement: Frontend initializes Faro Web SDK at app startup
The frontend-v2 SHALL initialize the Grafana Faro Web SDK before React renders, capturing Web Vitals, uncaught errors, unhandled promise rejections, console breadcrumbs, and navigation timing automatically.

#### Scenario: Faro is initialized before React render
- **WHEN** the application starts in the browser
- **THEN** `initializeFaro` from `@grafana/faro-react` is called before `createRoot().render()`
- **AND THEN** the Faro configuration includes `app.name: "nycmetrostay-frontend"`, instrumentations for errors, web-vitals, console, session, and performance timing

#### Scenario: Faro captures uncaught errors
- **WHEN** an uncaught JavaScript error occurs during application runtime
- **THEN** Faro captures the error with stack trace, message, and timestamp
- **AND THEN** the error is queued for transport to Alloy without affecting the application

#### Scenario: Faro captures unhandled promise rejections
- **WHEN** an unhandled promise rejection occurs
- **THEN** Faro captures the rejection reason and stack trace
- **AND THEN** the rejection is queued for transport to Alloy without affecting the application

#### Scenario: Faro captures Web Vitals
- **WHEN** a page completes loading
- **THEN** Faro captures Core Web Vitals metrics including LCP, FCP, CLS, INP, and TTFB
- **AND THEN** the measurements are queued for transport as metrics

#### Scenario: Faro captures console breadcrumbs
- **WHEN** console.log, console.warn, or console.error is called during application runtime
- **THEN** Faro records the console output as breadcrumbs
- **AND THEN** breadcrumbs are attached to any subsequent error event for debugging context

### Requirement: Faro transport degrades silently when Alloy is unreachable
The Faro SDK SHALL not crash, block rendering, or produce user-visible errors when the Alloy collector is unreachable.

#### Scenario: Local dev mode without Docker
- **WHEN** the frontend-v2 is running locally via `npm run dev` without the Docker Compose stack
- **THEN** Faro attempts to connect to its configured collector URL and fails
- **AND THEN** Faro enters backoff and stops retrying without crashing the application
- **AND THEN** no user-visible error toast or banner is displayed

#### Scenario: Transient Alloy unavailability
- **WHEN** Alloy briefly becomes unreachable during a user session
- **THEN** Faro buffers pending telemetry and retries with exponential backoff
- **AND THEN** previously captured telemetry is not lost during the retry window

#### Scenario: Faro initialization failure does not block render
- **WHEN** Faro initialization itself throws an error
- **THEN** the React application still renders normally
- **AND THEN** the error is caught and silently ignored

### Requirement: Faro transport does not recurse on itself
The Faro integration SHALL avoid reporting Faro transport failures through Faro itself so the observability system does not generate recursive error loops.

#### Scenario: Faro transport error is not sent to Faro
- **WHEN** Faro fails to deliver telemetry to Alloy
- **THEN** the transport failure is not captured as a Faro error event
- **AND THEN** the failure does not create a feedback loop of transport errors

### Requirement: Faro does not track low-level user interactions
The Faro configuration SHALL exclude click-tracking and keyboard-tracking instrumentations so interaction telemetry stays operational rather than analytical.

#### Scenario: Clicks and keystrokes are not captured
- **WHEN** a user clicks, types, scrolls, or hovers on the page
- **THEN** Faro does NOT record a telemetry event for that low-level interaction

#### Scenario: Console breadcrumbs still capture explicit logging
- **WHEN** the application explicitly calls `console.log`, `console.warn`, or `console.error`
- **THEN** Faro captures the console output as a breadcrumb for error context

### Requirement: Alloy receives Faro telemetry and routes to Loki and Prometheus
The Alloy configuration SHALL expose a `faro.receiver` endpoint that accepts telemetry from the frontend-v2 and routes logs to Loki and metrics to Prometheus.

#### Scenario: Alloy Faro receiver starts with the stack
- **WHEN** `docker compose up` starts the observability services
- **THEN** Alloy exposes a Faro receiver endpoint on port 12346 at path `/collect`
- **AND THEN** the endpoint accepts HTTP POST requests from the frontend-v2

#### Scenario: Faro logs are written to Loki
- **WHEN** the frontend-v2 sends a Faro log event (error, console, event)
- **THEN** Alloy routes the log to Loki with labels identifying the app name, environment, and log kind
- **AND THEN** the log is queryable via LogQL in Loki

#### Scenario: Faro metrics are written to Prometheus
- **WHEN** the frontend-v2 sends a Faro measurement (Web Vitals)
- **THEN** Alloy routes the measurement to Prometheus via `prometheus.remote_write`
- **AND THEN** the metric is queryable via PromQL

### Requirement: Faro observability is mode-agnostic
The frontend-v2 SHALL configure Faro with the correct collector URL for each runtime mode, so observability behavior is consistent whether running in Docker Compose or directly with Vite.

#### Scenario: Docker Compose mode uses Alloy service name
- **WHEN** the frontend-v2 runs in Docker Compose
- **THEN** Faro is configured with collector URL `http://alloy:12346/collect`
- **AND THEN** telemetry reaches Alloy through the Docker network

#### Scenario: Direct Vite mode uses localhost
- **WHEN** the frontend-v2 runs directly with `npm run dev`
- **THEN** Faro is configured with collector URL `http://localhost:12346/collect`
- **AND THEN** telemetry reaches Alloy (if Docker stack is running) or silently degrades

### Requirement: Faro captures session metadata
The Faro SDK SHALL attach session metadata (app name, version, environment) to all telemetry so signals can be filtered and grouped in Grafana.

#### Scenario: Faro session includes app identity
- **WHEN** the frontend-v2 initializes Faro
- **THEN** the session metadata includes `app.name: "nycmetrostay-frontend"`, `app.version` from package.json, and `app.environment: "development"`
- **AND THEN** all subsequent telemetry events carry these labels
