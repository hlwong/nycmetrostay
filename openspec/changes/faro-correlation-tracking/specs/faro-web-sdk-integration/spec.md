## MODIFIED Requirements

### Requirement: Frontend initializes Faro Web SDK at app startup

The frontend-v2 SHALL initialize the Grafana Faro Web SDK before React renders and SHALL expose the Faro SDK instance for flow-level telemetry use. The SDK captures Web Vitals, uncaught errors, unhandled promise rejections, console breadcrumbs, and navigation timing automatically, and supports `pushEvent` for custom flow-level events.

#### Scenario: Faro is initialized before React render

- **WHEN** the application starts in the browser
- **THEN** `initializeFaro` from `@grafana/faro-react` is called before `createRoot().render()`
- **AND THEN** the Faro configuration includes `app.name: "nycmetrostay-frontend"`, instrumentations for errors, web-vitals, console, session, and performance timing
- **AND THEN** `initFaro()` returns the Faro SDK instance for use by telemetry callers

#### Scenario: Faro instance is accessible for pushEvent

- **WHEN** the application is running and Faro is initialized
- **THEN** callers can access `faro.api.pushEvent(name, attributes)` on the returned instance
- **AND THEN** pushEvent calls transport through the same Alloy path as automatic instrumentations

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
- **THEN** Faro captures Core Web Vitals measurements including LCP, FCP, CLS, INP, and TTFB
- **AND THEN** the measurements are queued for transport as structured log events (kind=measurement)

#### Scenario: Faro captures console breadcrumbs

- **WHEN** console.log, console.warn, or console.error is called during application runtime
- **THEN** Faro records the console output as breadcrumbs
- **AND THEN** breadcrumbs are attached to any subsequent error event for debugging context

### Requirement: Faro does not track low-level user interactions

The Faro configuration SHALL exclude click-tracking and keyboard-tracking instrumentations so interaction telemetry stays operational rather than analytical. Flow-level events emitted through `pushEvent` are not low-level interactions and are permitted.

#### Scenario: Clicks and keystrokes are not captured

- **WHEN** a user clicks, types, scrolls, or hovers on the page
- **THEN** Faro does NOT record a telemetry event for that low-level interaction

#### Scenario: pushEvent flow events are captured

- **WHEN** the application explicitly calls `faro.api.pushEvent("flow_event", ...)` for a flow-level event
- **THEN** Faro captures the event and transports it to Alloy
- **AND THEN** the event is queryable in Loki unlike low-level interaction events

#### Scenario: Console breadcrumbs still capture explicit logging

- **WHEN** the application explicitly calls `console.log`, `console.warn`, or `console.error`
- **THEN** Faro captures the console output as a breadcrumb for error context
