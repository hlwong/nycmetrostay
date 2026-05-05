# frontend-api-layer Specification

## Purpose

loadFallbackApartments handles missing storage gracefully

## Requirements

### Requirement: loadFallbackApartments handles missing storage gracefully
When `loadFallbackApartments` is called in an environment without localStorage, it SHALL return a deep clone of the demo apartments array.

#### Scenario: No window object
- **WHEN** `hasWindow()` returns false (e.g., server-side rendering)
- **THEN** `loadFallbackApartments` returns a deep clone of `demoApartments`

#### Scenario: No localStorage methods
- **WHEN** `window` exists but `localStorage.getItem` is undefined
- **THEN** `loadFallbackApartments` returns a deep clone of `demoApartments`

## Requirements

### Requirement: loadFallbackApartments reads from localStorage
When `loadFallbackApartments` is called and valid data exists in localStorage, it SHALL parse and return the stored apartments.

#### Scenario: Valid saved data
- **WHEN** localStorage contains a valid JSON array of apartments
- **THEN** `loadFallbackApartments` returns the parsed apartments

#### Scenario: Saved data is deep cloned
- **WHEN** `loadFallbackApartments` returns parsed apartments
- **THEN** modifying the returned array does not affect the localStorage value

## Requirements

### Requirement: loadFallbackApartments falls back on parse errors
When `loadFallbackApartments` is called and localStorage contains invalid JSON, it SHALL fall back to demo apartments.

#### Scenario: Corrupted JSON data
- **WHEN** localStorage contains malformed JSON (e.g., truncated string)
- **THEN** `loadFallbackApartments` returns a deep clone of `demoApartments`

## Requirements

### Requirement: persistFallbackApartments writes to localStorage
When `persistFallbackApartments` is called with an apartment array, it SHALL serialize and store it in localStorage.

#### Scenario: Successful persistence
- **WHEN** `persistFallbackApartments` is called with an array of apartments
- **THEN** localStorage contains a valid JSON string matching the apartments

## Requirements

### Requirement: loadApartments returns API source on success
When `loadApartments` is called and the API responds successfully, it SHALL return source `'api'` and persist the data.

#### Scenario: API returns valid data
- **WHEN** `fetch('/api/apartments')` returns a 200 response with valid JSON
- **THEN** `loadApartments` returns `{ apartments: data, source: 'api' }`
- **THEN** the data is persisted to localStorage

## Requirements

### Requirement: loadApartments falls back to demo on failure
When `loadApartments` is called and the API fails, it SHALL return source `'demo'` with fallback data.

#### Scenario: API returns 404
- **WHEN** `fetch('/api/apartments')` returns a non-200 status
- **THEN** `loadApartments` returns `{ apartments: fallbackData, source: 'demo' }`
- **THEN** the fallback data is persisted to localStorage

#### Scenario: Network error
- **WHEN** `fetch('/api/apartments')` throws a network error
- **THEN** `loadApartments` returns `{ apartments: fallbackData, source: 'demo' }`

## Requirements

### Requirement: saveApartment handles new apartment creation
When `saveApartment` is called with `isNew=true`, it SHALL POST to `/api/apartments` and return the appropriate source.

#### Scenario: API success for new apartment
- **WHEN** `saveApartment(apt, true)` is called and API returns 200
- **THEN** `saveApartment` returns `{ apartment: apiData, source: 'api' }`

#### Scenario: API failure for new apartment
- **WHEN** `saveApartment(apt, true)` is called and API fails
- **THEN** `saveApartment` returns `{ apartment: apt, source: 'demo' }`
- **THEN** the apartment is added to the persisted fallback array

## Requirements

### Requirement: saveApartment handles existing apartment update
When `saveApartment` is called with `isNew=false`, it SHALL PATCH to `/api/apartments/{id}` and return the appropriate source.

#### Scenario: API success for update
- **WHEN** `saveApartment(apt, false)` is called and API returns 200
- **THEN** `saveApartment` returns `{ apartment: apiData, source: 'api' }`

#### Scenario: API failure for update
- **WHEN** `saveApartment(apt, false)` is called and API fails
- **THEN** `saveApartment` returns `{ apartment: apt, source: 'demo' }`
- **THEN** the apartment replaces the existing one in the persisted fallback array

## Requirements

### Requirement: refreshApartments updates timestamps on failure
When `refreshApartments` is called and the API fails, it SHALL update only the domain-specific timestamps in the fallback data.

#### Scenario: Single apartment refresh failure with vendor domain
- **WHEN** `refreshApartments([1], ['vendor'])` fails
- **THEN** apartment 1's `vendorRefreshedAt` is set to the current time
- **THEN** other timestamps (`geocodedAt`, `commuteRefreshedAt`, etc.) remain unchanged

#### Scenario: Single apartment refresh failure with multiple domains
- **WHEN** `refreshApartments([1], ['geocode', 'commute'])` fails
- **THEN** apartment 1's `geocodedAt` and `commuteRefreshedAt` are updated
- **THEN** `vendorRefreshedAt`, `subwayRefreshedAt`, and `poiRefreshedAt` remain unchanged

#### Scenario: Batch apartment refresh failure
- **WHEN** `refreshApartments([1, 2], ['poi'])` fails
- **THEN** both apartments 1 and 2 have their `poiRefreshedAt` updated
- **THEN** apartments not in the ID list are unaffected

#### Scenario: Single apartment refresh success
- **WHEN** `refreshApartments([1], ['vendor'])` succeeds with a single apartment response
- **THEN** `refreshApartments` returns `{ apartments: [data], source: 'api' }`

#### Scenario: Batch apartment refresh success
- **WHEN** `refreshApartments([1, 2], ['vendor'])` succeeds with an array response
- **THEN** `refreshApartments` returns `{ apartments: data, source: 'api' }`

## Requirements

### Requirement: loadFallbackPreferences handles missing storage
When `loadFallbackPreferences` is called in an environment without localStorage, it SHALL return a deep clone of `defaultPreferences`.

#### Scenario: No storage available
- **WHEN** `hasWindow()` or `hasStorage()` returns false
- **THEN** `loadFallbackPreferences` returns a deep clone of `defaultPreferences`

## Requirements

### Requirement: loadFallbackPreferences merges saved data with defaults
When `loadFallbackPreferences` is called and valid data exists in localStorage, it SHALL merge the saved data with defaults (saved data overrides defaults).

#### Scenario: Partial saved preferences
- **WHEN** localStorage contains `{ budgetMin: 3000 }` (only one field)
- **THEN** `loadFallbackPreferences` returns defaults with `budgetMin` overridden to 3000

#### Scenario: Corrupted preferences JSON
- **WHEN** localStorage contains malformed JSON
- **THEN** `loadFallbackPreferences` returns a deep clone of `defaultPreferences`

## Requirements

### Requirement: persistFallbackPreferences writes to localStorage
When `persistFallbackPreferences` is called with a preferences object, it SHALL serialize and store it in localStorage.

#### Scenario: Successful persistence
- **WHEN** `persistFallbackPreferences` is called with a preferences object
- **THEN** localStorage contains a valid JSON string matching the preferences

## Requirements

### Requirement: loadPreferences returns API source on success
When `loadPreferences` is called and the API responds successfully, it SHALL return source `'api'` and persist the data.

#### Scenario: API returns valid preferences
- **WHEN** `fetch('/api/preferences')` returns a 200 response with valid JSON
- **THEN** `loadPreferences` returns `{ preferences: data, source: 'api' }`
- **THEN** the data is persisted to localStorage

## Requirements

### Requirement: loadPreferences falls back to demo on failure
When `loadPreferences` is called and the API fails, it SHALL return source `'demo'` with fallback data.

#### Scenario: API error
- **WHEN** `fetch('/api/preferences')` fails
- **THEN** `loadPreferences` returns `{ preferences: fallbackData, source: 'demo' }`
- **THEN** the fallback data is persisted to localStorage

## Requirements

### Requirement: savePreferences handles save failure
When `savePreferences` is called and the API fails, it SHALL persist the preferences to localStorage and return source `'demo'`.

#### Scenario: API failure
- **WHEN** `savePreferences(prefs)` is called and API fails
- **THEN** `savePreferences` returns `{ preferences: prefs, source: 'demo' }`
- **THEN** the preferences are persisted to localStorage
