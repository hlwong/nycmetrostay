# frontend-api-layer Specification

## Purpose

loadFallbackApartments handles missing storage gracefully
## Requirements
### Requirement: loadApartments returns API source on success

When `loadApartments` is called and the API responds successfully, it SHALL return source `'api'` and persist the data. The underlying API call SHALL include an `X-Request-Id` header.

#### Scenario: API returns valid data

- **WHEN** `fetch('/api/apartments')` returns a 200 response with valid JSON
- **THEN** `loadApartments` returns `{ apartments: data, source: 'api' }`
- **THEN** the data is persisted to localStorage
- **THEN** the API request included an `X-Request-Id` header

### Requirement: loadApartments falls back to demo on failure

When `loadApartments` is called and the API fails, it SHALL return source `'demo'` with fallback data. The failed API request SHALL have included an `X-Request-Id` header.

#### Scenario: API returns 404

- **WHEN** `fetch('/api/apartments')` returns a non-200 status
- **THEN** `loadApartments` returns `{ apartments: fallbackData, source: 'demo' }`
- **THEN** the fallback data is persisted to localStorage

#### Scenario: Network error

- **WHEN** `fetch('/api/apartments')` throws a network error
- **THEN** `loadApartments` returns `{ apartments: fallbackData, source: 'demo' }`

### Requirement: saveApartment handles new apartment creation

When `saveApartment` is called with `isNew=true`, it SHALL POST to `/api/apartments` with an `X-Request-Id` header and return the appropriate source.

#### Scenario: API success for new apartment

- **WHEN** `saveApartment(apt, true)` is called and API returns 200
- **THEN** `saveApartment` returns `{ apartment: apiData, source: 'api' }`
- **THEN** the request included an `X-Request-Id` header

#### Scenario: API failure for new apartment

- **WHEN** `saveApartment(apt, true)` is called and API fails
- **THEN** `saveApartment` returns `{ apartment: apt, source: 'demo' }`
- **THEN** the apartment is added to the persisted fallback array

### Requirement: saveApartment handles existing apartment update

When `saveApartment` is called with `isNew=false`, it SHALL PATCH to `/api/apartments/{id}` with an `X-Request-Id` header and return the appropriate source. The apartment ID SHALL be sent in the URL path, not in the request body.

#### Scenario: API success for update

- **WHEN** `saveApartment(apt, false)` is called and API returns 200
- **THEN** `saveApartment` returns `{ apartment: apiData, source: 'api' }`

#### Scenario: API failure for update

- **WHEN** `saveApartment(apt, false)` is called and API fails
- **THEN** `saveApartment` returns `{ apartment: apt, source: 'demo' }`
- **THEN** the apartment replaces the existing one in the persisted fallback array

### Requirement: saveApartment SHALL PATCH to path with apartment ID
When `saveApartment` is called with `isNew=false`, it SHALL send `PATCH /api/apartments/{id}` where `{id}` is the apartment's numeric ID. The request body SHALL contain only the fields being updated.

#### Scenario: Update sends PATCH with ID in URL
- **WHEN** `saveApartment(apt, false)` is called with `apt.id = 42`
- **THEN** the request is sent as `PATCH /api/apartments/42`
- **THEN** the body contains the `ApartmentUpdateRequest` fields

### Requirement: reviewApartment SHALL send PATCH to review endpoint
The client SHALL provide a `reviewApartment` function that sends `PATCH /api/apartments/{id}/review` with a `ReviewUpdateRequest` body.

#### Scenario: Review submission succeeds
- **WHEN** `reviewApartment(id, reviewBody)` is called
- **THEN** `PATCH /api/apartments/{id}/review` is sent with the review body
- **THEN** the function returns the updated `Apartment` on success

#### Scenario: Review submission fails
- **WHEN** `reviewApartment(id, reviewBody)` is called and the API returns an error
- **THEN** the function throws an `APIError` with the status and message

### Requirement: Response envelope SHALL be unwrapped exactly once
Client functions that call `fetchJSON<T>` SHALL declare their return type as `Promise<T>`, not `Promise<APIEnvelope<T>>`. The `fetchJSON` helper already unwraps the `{ data: T }` envelope.

#### Scenario: saveApartment returns Apartment directly
- **WHEN** `saveApartment(apt, true)` is called and API returns `{ data: { id: 42, ... } }`
- **THEN** the return value is `{ id: 42, ... }` (not `{ data: { id: 42, ... } }`)

#### Scenario: loadScoring returns Scoring directly
- **WHEN** `loadScoring()` is called and API returns `{ data: { budgetMin: 2500, ... } }`
- **THEN** the return value is `{ budgetMin: 2500, ... }` (not `{ data: { budgetMin: 2500, ... } }`)

### Requirement: API client SHALL send X-Request-Id on all requests

The frontend API client SHALL generate a correlation ID per logical operation and include it as the `X-Request-Id` request header on every HTTP request to the backend.

#### Scenario: fetchJSON includes X-Request-Id header

- **WHEN** any `fetchJSON` call is made
- **THEN** a UUIDv4 is generated via `crypto.randomUUID()`
- **AND THEN** the `X-Request-Id` header is set to the generated UUID on the outgoing request
- **AND THEN** the backend receives the header and uses it as the request correlation ID

#### Scenario: Correlation ID is unique per operation

- **WHEN** two `fetchJSON` calls are made sequentially
- **THEN** each call generates a distinct UUIDv4
- **AND THEN** no two calls share the same `X-Request-Id` value

#### Scenario: Raw fetch calls include X-Request-Id

- **WHEN** `refreshApartment` or `refreshBatch` makes a raw `fetch()` call (not through `fetchJSON`)
- **THEN** a UUIDv4 is generated and sent as the `X-Request-Id` header
- **AND THEN** any subsequent polling requests for the same refresh operation reuse the same correlation ID

### Requirement: X-Request-Id is accessible to telemetry callers

The correlation ID generated for each API operation SHALL be accessible to telemetry-emitting code so flow events can carry the matching correlation ID.

#### Scenario: Caller receives correlation ID for telemetry

- **WHEN** a function calls `saveApartment` or `loadApartments` and needs to emit telemetry
- **THEN** the correlation ID used for the `X-Request-Id` header is available for inclusion in `pushEvent` calls
- **AND THEN** the telemetry event's `request_id` field matches the API request's `X-Request-Id`

