# async-apartment-refresh Specification

## Purpose

Non-blocking apartment refresh with polling-based frontend notification, replacing the current synchronous refresh that blocks for up to 47 seconds.

## ADDED Requirements

### Requirement: Refresh SHALL return 202 Accepted immediately

The backend SHALL accept refresh requests and return HTTP 202 Accepted before processing begins, rather than waiting for all external API calls to complete.

#### Scenario: Single apartment refresh returns 202

- **WHEN** the frontend sends POST /api/apartments/{id}/refresh with valid domains
- **THEN** the backend returns HTTP 202 Accepted immediately
- **THEN** processing begins in a background goroutine

#### Scenario: Batch refresh returns 202

- **WHEN** the frontend sends POST /api/apartments/refresh with valid apartment IDs and domains
- **THEN** the backend returns HTTP 202 Accepted immediately
- **THEN** processing begins in a background goroutine

### Requirement: Apartment SHALL expose refresh_status

Each apartment SHALL have a `refresh_status` field with values `idle`, `pending`, `completed`, or `failed`.

#### Scenario: Refresh status transitions

- **WHEN** a refresh request is accepted
- **THEN** the apartment's `refresh_status` is set to `pending`
- **THEN** upon successful completion, status is set to `completed`
- **THEN** upon failure, status is set to `failed`

### Requirement: Frontend SHALL poll for refresh completion

The frontend SHALL poll GET /api/apartments/{id} every 2 seconds after initiating a refresh, until `refresh_status` is no longer `pending` or timeout is reached.

#### Scenario: Successful poll completion

- **WHEN** the frontend polls and receives `refresh_status: "completed"`
- **THEN** polling stops and `workspace.actions.refresh()` is triggered to reload apartment data

#### Scenario: Poll timeout

- **WHEN** 60 seconds elapse without status changing from `pending`
- **THEN** polling stops and a warning toast is shown: "Refresh taking longer than expected — data will update when ready"

#### Scenario: Refresh failure

- **WHEN** the frontend polls and receives `refresh_status: "failed"`
- **THEN** polling stops and an error toast is shown

### Requirement: Frontend SHALL show loading state during refresh

The frontend SHALL display a visual indicator while an apartment's refresh is pending.

#### Scenario: Loading state on apartment card

- **WHEN** an apartment has `refresh_status: "pending"`
- **THEN** the apartment card SHALL show a "Refreshing…" indicator

### Requirement: Concurrent refreshes SHALL be rejected

The backend SHALL reject a refresh request if the apartment is already being refreshed.

#### Scenario: Duplicate refresh request

- **WHEN** POST /api/apartments/{id}/refresh is sent while status is already `pending`
- **THEN** the backend returns HTTP 409 Conflict
