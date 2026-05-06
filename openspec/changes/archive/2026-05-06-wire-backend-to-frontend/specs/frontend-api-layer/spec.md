# frontend-api-layer Specification (Delta)

## ADDED Requirements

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

## REMOVED Requirements

### Requirement: loadFallbackPreferences handles missing storage
**Reason**: Replaced by `scoring-config-panel` capability. Preferences are now called Scoring and loaded/saved via the typed API client without localStorage fallback helpers.

**Migration**: Remove `loadFallbackPreferences`, `persistFallbackPreferences`, and related helper functions. Use `loadScoring`/`saveScoring` from the typed client directly.

### Requirement: loadFallbackPreferences merges saved data with defaults
**Reason**: Same as above — merged into scoring-config-panel.

**Migration**: Removal alongside loadFallbackPreferences.

### Requirement: persistFallbackPreferences writes to localStorage
**Reason**: Same as above.

**Migration**: Removal alongside persistFallbackPreferences.

### Requirement: loadPreferences returns API source on success
**Reason**: Renamed to `loadScoring`; behavior is identical but endpoint is `/api/scoring`.

**Migration**: Use `loadScoring()` instead.

### Requirement: loadPreferences falls back to demo on failure
**Reason**: Renamed to `loadScoringWithFallback`; behavior unchanged.

**Migration**: Use `loadScoringWithFallback()` instead.

### Requirement: savePreferences handles save failure
**Reason**: Renamed to `saveScoring`; behavior unchanged.

**Migration**: Use `saveScoring()` instead.

### Requirement: loadFallbackApartments handles missing storage gracefully
**Reason**: Storage fallback logic is kept in `loadApartments` (the composite function) but the standalone helpers are unused.

**Migration**: Remove standalone helpers; `loadApartments` handles fallback internally.

### Requirement: loadFallbackApartments reads from localStorage
**Reason**: Same as above.

**Migration**: Remove standalone helpers.

### Requirement: loadFallbackApartments falls back on parse errors
**Reason**: Same as above.

**Migration**: Remove standalone helpers.

### Requirement: persistFallbackApartments writes to localStorage
**Reason**: Same as above.

**Migration**: Remove standalone helpers.

### Requirement: refreshApartments updates timestamps on failure
**Reason**: Replaced by typed `refreshApartment`/`refreshBatch` functions that use the backend API directly. Timestamp updates are handled by the backend, not the frontend.

**Migration**: Use `refreshApartment(id, domains)` or `refreshBatch(ids, domains)` from the typed client.

## MODIFIED Requirements

### Requirement: saveApartment handles existing apartment update
When `saveApartment` is called with `isNew=false`, it SHALL PATCH to `/api/apartments/{id}` and return the appropriate source. The apartment ID SHALL be sent in the URL path, not in the request body.

#### Scenario: API success for update
- **WHEN** `saveApartment(apt, false)` is called and API returns 200
- **THEN** `saveApartment` returns `{ apartment: apiData, source: 'api' }`

#### Scenario: API failure for update
- **WHEN** `saveApartment(apt, false)` is called and API fails
- **THEN** `saveApartment` returns `{ apartment: apt, source: 'demo' }`
- **THEN** the apartment replaces the existing one in the persisted fallback array
