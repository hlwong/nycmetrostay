# Frontend API Client Specification

## Purpose

Provides a typed, single-responsibility fetch layer that wraps all backend REST endpoints with consistent response unwrapping (`{ "data": ... }` envelope), error classification, and type safety. This module is the boundary between frontend components and the Go backend.

## ADDED Requirements

### Requirement: API client returns unwrapped data
When any endpoint function is called and the backend responds successfully, it SHALL return the inner data value — not the full `{ "data": ... }` envelope.

#### Scenario: GET /api/apartments returns apartment list
- **WHEN** `fetchApartments()` receives HTTP 200 with body `{"data":[...]}`  
- **THEN** `fetchApartments()` returns `[...]` (the array directly)

#### Scenario: PATCH /api/apartments/{id} returns updated apartment
- **WHEN** `updateApartment(id, req)` receives HTTP 200 with body `{"data":{...}}`  
- **THEN** `updateApartment()` returns `{...}` (the object directly)

#### Scenario: POST /api/telemetry returns no content
- **WHEN** `sendTelemetry(event)` receives HTTP 204  
- **THEN** `sendTelemetry()` resolves to `undefined`

### Requirement: API client classifies errors by status
When any endpoint function receives a non-successful response, it SHALL throw an error with a descriptive message and the HTTP status code.

#### Scenario: 400 Bad Request
- **WHEN** `saveApartment(apt)` receives HTTP 400  
- **THEN** throws `{ message: "Bad request", status: 400 }`

#### Scenario: 404 Not Found
- **WHEN** `getApartment(id)` receives HTTP 404  
- **THEN** throws `{ message: "Not found", status: 404 }`

#### Scenario: 500 Internal Server Error
- **WHEN** `fetchMapData()` receives HTTP 500  
- **THEN** throws `{ message: "Server error", status: 500 }`

### Requirement: API client handles network failures gracefully
When any endpoint function encounters a network-level failure (DNS error, connection refused), it SHALL throw with the underlying error information.

#### Scenario: Connection refused
- **WHEN** backend is down and `fetchApartments()` attempts to connect  
- **THEN** throws `{ message: "Network error", status: null }` preserving original DOMException details

### Requirement: API client supports AbortController cancellation
When a caller aborts the request signal, all endpoint functions SHALL cancel in-flight requests and not leave dangling network connections.

#### Scenario: User navigates away during fetch
- **WHEN** `fetchApartments()` is called with an AbortSignal and signal.aborts  
- **THEN** the pending request is cancelled; no error toast is shown (user intent was navigation)

### Requirement: API client provides typed function signatures
Each endpoint wrapper SHALL use TypeScript generics matching the backend model types to ensure compile-time type safety.

#### Scenario: fetchApartments return type matches Apartment[]
- **WHEN** `fetchApartments()` resolves  
- **THEN** the returned value is typed as `Apartment[]` (from `src/types/backend.ts`)

#### Scenario: saveApartment parameter type matches ApartmentCreateRequest
- **WHEN** calling `saveApartment(apt)`  
- **THEN** TypeScript enforces that `apt` conforms to `ApartmentCreateRequest` shape

### Requirement: API client is zero-dependency
The module SHALL use only native browser/Node APIs (`fetch`, AbortController) with no external HTTP libraries.

#### Scenario: No npm package imports
- **WHEN** scanning `src/api/client.ts` for import statements  
- **THEN** all imports are from internal paths (e.g., `@/types`) — zero third-party dependencies

## ADDED Requirements

### Requirement: loadApartments fetches from API with localStorage fallback
When `loadApartments()` is called, it SHALL attempt to fetch from `/api/apartments`; on failure, it falls back to the localStorage-stored demo array and returns `{ apartments, source }` where source indicates `'api'` or `'demo'`.

#### Scenario: API returns valid data
- **WHEN** `loadApartments()` receives HTTP 200  
- **THEN** returns `{ apartments: parsedData, source: 'api' }`  
- **THEN** the data is persisted to localStorage as a secondary cache

#### Scenario: API fails — fallback to demo
- **WHEN** `loadApartments()` encounters network error or non-200 status  
- **THEN** returns `{ apartments: fallbackData, source: 'demo' }` where fallbackData comes from localStorage or mock data

### Requirement: loadPreferences fetches preferences with fallback and merge
When `loadPreferences()` is called, it SHALL fetch from `/api/preferences`; on failure falls back to merged defaults + localStorage; saves preferences via `PUT /api/preferences` on changes.

#### Scenario: API returns valid preferences
- **WHEN** `loadPreferences()` receives HTTP 200  
- **THEN** returns `{ preferences: data, source: 'api' }`

#### Scenario: API fails — merge defaults with localStorage
- **WHEN** `loadPreferences()` encounters network error  
- **THEN** returns merged result: defaults overridden by any valid localStorage-parsed fields

### Requirement: saveApartment dispatches create or update based on isNew flag
When `saveApartment(apt, isNew)` is called, it SHALL POST to `/api/apartments` if `isNew=true`, or PATCH to `/api/apartments/{id}` if `isNew=false`. On failure, returns `{ apartment: apt, source: 'demo' }`.

#### Scenario: Create new apartment
- **WHEN** `saveApartment(apt, true)` succeeds  
- **THEN** POST `/api/apartments` is called; returns `{ apartment: responseData, source: 'api' }`

#### Scenario: Update existing apartment
- **WHEN** `saveApartment(existingApt, false)` succeeds  
- **THEN** PATCH `/api/apartments/{existingApt.id}` is called; returns `{ apartment: responseData, source: 'api' }`

#### Scenario: Save fails — return optimistic copy with demo source
- **WHEN** API returns error  
- **THEN** returns `{ apartment: originalApt, source: 'demo' }` for caller to decide rollback

### Requirement: refreshApartment dispatches domain-specific refresh
When `refreshApartment(id, domains)` is called, it SHALL POST to `/api/apartments/{id}/refresh` with the specified domains array. On failure, only updates the affected timestamp fields in local state without discarding other data.

#### Scenario: Single domain refresh succeeds
- **WHEN** `refreshApartment(1, ['vendor'])` receives HTTP 200  
- **THEN** returns `{ apartments: [updatedApt], source: 'api' }` with refreshed vendor timestamp

#### Scenario: Batch refresh succeeds
- **WHEN** `refreshApartments([1, 2], ['poi', 'commute'])` receives HTTP 200  
- **THEN** returns batch response with per-item success status and updated apartments

### Requirement: fetchMapData retrieves map viewport data
When `fetchMapData()` is called, it SHALL GET from `/api/map-data` and return the full MapDataResponse including POI points and route polylines.

#### Scenario: Map data loads successfully
- **WHEN** `fetchMapData()` receives HTTP 200  
- **THEN** returns `{ data: [...], requestedApartmentIds: [...], missingApartmentIds: [...] }` unwrapped to the inner data object
