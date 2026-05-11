# async-apartment-refresh Specification

## Purpose

Non-blocking apartment refresh with polling-based frontend notification, replacing the current synchronous refresh that blocks for up to 47 seconds.

## ADDED Requirements

### Requirement: Refresh SHALL return 202 Accepted immediately

The backend SHALL accept refresh requests and return HTTP 202 Accepted with body `{ data: { accepted: true } }` before processing begins, rather than waiting for all external API calls to complete.

#### Scenario: Single apartment refresh returns 202

- **WHEN** the frontend sends POST /api/apartments/{id}/refresh with valid domains
- **THEN** the backend returns HTTP 202 Accepted with `{ data: { accepted: true } }`
- **THEN** `refresh_status` is committed as `pending` before the response is sent
- **THEN** processing begins in a background goroutine with a detached context

#### Scenario: Batch refresh returns 202

- **WHEN** the frontend sends POST /api/apartments/refresh with valid apartment IDs and domains
- **THEN** the backend returns HTTP 202 Accepted immediately
- **THEN** all apartments are set to `pending`
- **THEN** N goroutines spawn (one per apartment), each with a detached 90s timeout context

### Requirement: Goroutine SHALL use detached context

The background goroutine SHALL use `context.Background()` with a timeout, NOT the HTTP request context which is cancelled when the handler returns.

#### Scenario: Goroutine completes after handler returns

- **WHEN** the handler returns 202 and the request context is cancelled
- **THEN** the background goroutine continues executing external API calls
- **THEN** the goroutine completes within 90s or exits on timeout

### Requirement: Apartment SHALL expose refresh_status

Each apartment SHALL have a `refresh_status` field with values `idle`, `pending`, `completed`, or `failed`. The backend SHALL use a typed `RefreshStatus` constant, not raw strings. Existing rows SHALL be migrated to `idle` (not NULL).

#### Scenario: Refresh status transitions

- **WHEN** a refresh request is accepted
- **THEN** the apartment's `refresh_status` is set to `pending` (committed before 202 response)
- **THEN** upon any domain succeeding, status is set to `completed`
- **THEN** only upon zero domains succeeding or goroutine panic, status is set to `failed`

### Requirement: Backend SHALL provide lightweight status endpoint

A `GET /api/apartments/{id}/status` endpoint SHALL return only `{ id, refresh_status }` for efficient polling, without loading the full apartment or computing scoring.

#### Scenario: Status endpoint returns minimal payload

- **WHEN** `GET /api/apartments/{id}/status` is called
- **THEN** response contains only `{ id, refresh_status }`
- **THEN** no scoring computation or external API calls are made

### Requirement: Frontend SHALL poll for refresh completion

The frontend SHALL poll `GET /api/apartments/{id}/status` every 2 seconds (defined as `POLL_INTERVAL_MS` constant) after initiating a refresh, until `refresh_status` is no longer `pending` or timeout is reached. Polling SHALL accept an `AbortSignal` for component lifecycle cleanup and silently catch `AbortError`.

#### Scenario: Successful poll completion

- **WHEN** the frontend polls and receives `refresh_status: "completed"`
- **THEN** polling stops and `workspace.actions.refresh()` is triggered to reload apartment data

#### Scenario: Poll aborted on unmount

- **WHEN** the component unmounts during polling
- **THEN** the AbortSignal cancels all in-flight requests
- **THEN** AbortError is caught silently (no console error)
- **THEN** no orphaned polling requests continue

#### Scenario: Poll timeout with failed distinction

- **WHEN** 60 seconds elapse without status changing from `pending`
- **THEN** one final status check is made
- **THEN** if status is `failed`, an error toast is shown
- **THEN** if status is still `pending`, a warning toast is shown: "Refresh taking longer than expected — data will update when ready"

#### Scenario: Refresh failure

- **WHEN** the frontend polls and receives `refresh_status: "failed"`
- **THEN** polling stops and an error toast is shown

### Requirement: Frontend SHALL show loading state during refresh

On receiving a 202 response, the frontend SHALL optimistically set `apartment.refresh_status = 'pending'` in local state. While an apartment has `refresh_status: 'pending'`, its card/row SHALL display a "Refreshing…" indicator.

#### Scenario: Loading state on apartment card

- **WHEN** refresh returns 202
- **THEN** local state is optimistically updated with `refresh_status: 'pending'`
- **THEN** the apartment card SHALL show a "Refreshing…" indicator
- **THEN** on completion, `workspace.actions.refresh()` reloads the full list, removing the indicator

### Requirement: Concurrent refreshes SHALL be rejected

The backend SHALL reject a refresh request if the apartment is already being refreshed.

#### Scenario: Duplicate refresh request

- **WHEN** POST /api/apartments/{id}/refresh is sent while status is already `pending`
- **THEN** the backend returns HTTP 409 Conflict with `{ data: { accepted: false, conflict: true } }`

### Requirement: Stale pending status SHALL be cleared on startup

On server startup, the backend SHALL reset all apartments with `refresh_status = 'pending'` to `idle`.

#### Scenario: Server restart clears stale pending

- **WHEN** the server starts up
- **THEN** any apartments stuck in `pending` are reset to `idle`
- **THEN** a log message records how many were reset

### Requirement: SQLite SHALL use WAL journal mode

The database SHALL be configured with WAL journal mode, busy_timeout, foreign_keys, and single-connection pool during store initialization.

#### Scenario: WAL mode is active

- **WHEN** the store is opened
- **THEN** `PRAGMA journal_mode=WAL` is set
- **THEN** `PRAGMA busy_timeout=5000` is set
- **THEN** `db.SetMaxOpenConns(1)` is set
- **THEN** concurrent reads and writes do not produce SQLITE_BUSY errors
