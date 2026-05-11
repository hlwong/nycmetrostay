# frontend-api-layer Specification (Delta)

## ADDED Requirements

### Requirement: refreshApartment SHALL fire-and-forget

The `refreshApartment` client function SHALL send the POST request and return immediately with HTTP 202 status, without awaiting the full refresh completion. It SHALL handle the 202 response body format `{ data: { accepted: true } }` and 409 `{ data: { accepted: false, conflict: true } }`.

#### Scenario: Refresh returns 202

- **WHEN** `refreshApartment(id, domains)` is called
- **THEN** the function sends `POST /api/apartments/{id}/refresh`
- **THEN** the function returns `{ accepted: true }` on HTTP 202
- **THEN** the function does not block waiting for the apartment data to update

#### Scenario: Refresh returns 409 conflict

- **WHEN** `refreshApartment(id, domains)` is called and the apartment is already refreshing
- **THEN** the function returns `{ accepted: false, conflict: true }`

### Requirement: The client SHALL provide a pollForCompletion helper

A `pollForCompletion(apartmentId, timeoutMs?, signal?)` helper SHALL poll `GET /api/apartments/{id}/status` every 2 seconds until `refresh_status` is no longer `pending`. The helper SHALL accept an `AbortSignal` parameter and abort all in-flight requests when the signal is triggered.

#### Scenario: Poll returns on completion

- **WHEN** `pollForCompletion(id, 60000)` is called
- **THEN** it polls `GET /api/apartments/{id}/status` every 2 seconds
- **THEN** it resolves with `{ status: "completed" }` when status changes from `pending` to `completed`

#### Scenario: Poll returns on failure

- **WHEN** the apartment's status changes to `failed` during polling
- **THEN** `pollForCompletion` resolves with `{ status: "failed" }`

#### Scenario: Poll times out with final check

- **WHEN** 60 seconds elapse without status change
- **THEN** `pollForCompletion` makes one final request
- **THEN** if status is `failed`, resolves with `{ status: "failed" }`
- **THEN** if status is still `pending`, resolves with `{ status: "timeout" }`

#### Scenario: Poll aborted via AbortSignal

- **WHEN** the AbortSignal is triggered (e.g., component unmount)
- **THEN** all in-flight fetch requests are aborted
- **THEN** `pollForCompletion` resolves with `{ status: "aborted" }`
