# frontend-api-layer Specification (Delta)

## ADDED Requirements

### Requirement: refreshApartment SHALL fire-and-forget

The `refreshApartment` client function SHALL send the POST request and return immediately with HTTP 202 status, without awaiting the full refresh completion.

#### Scenario: Refresh returns 202

- **WHEN** `refreshApartment(id, domains)` is called
- **THEN** the function returns `{ accepted: true }` on HTTP 202
- **THEN** the function does not block waiting for the apartment data to update

#### Scenario: Refresh returns 409 conflict

- **WHEN** `refreshApartment(id, domains)` is called and the apartment is already refreshing
- **THEN** the function returns `{ accepted: false, conflict: true }`

### Requirement: The client SHALL provide a pollForCompletion helper

A `pollForCompletion(apartmentId, timeoutMs)` helper SHALL poll GET /api/apartments/{id} every 2 seconds until `refresh_status` is no longer `pending`.

#### Scenario: Poll returns on completion

- **WHEN** `pollForCompletion(id, 60000)` is called
- **THEN** it resolves with `{ status: "completed", apartment }` when status changes from `pending` to `completed`

#### Scenario: Poll returns on failure

- **WHEN** the apartment's status changes to `failed` during polling
- **THEN** `pollForCompletion` resolves with `{ status: "failed" }`

#### Scenario: Poll times out

- **WHEN** 60 seconds elapse without status change
- **THEN** `pollForCompletion` resolves with `{ status: "timeout" }`
