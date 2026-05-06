## MODIFIED Requirements

### Requirement: loadFallbackScoring handles missing storage
When `loadFallbackScoring` is called in an environment without localStorage, it SHALL return a deep clone of `defaultScoring`.

#### Scenario: No storage available
- **WHEN** `hasWindow()` or `hasStorage()` returns false
- **THEN** `loadFallbackScoring` returns a deep clone of `defaultScoring`

### Requirement: loadFallbackScoring merges saved data with defaults
When `loadFallbackScoring` is called and valid data exists in localStorage, it SHALL merge the saved data with defaults (saved data overrides defaults).

#### Scenario: Partial saved scoring config
- **WHEN** localStorage contains `{ budgetMin: 3000 }` (only one field)
- **THEN** `loadFallbackScoring` returns defaults with `budgetMin` overridden to 3000

#### Scenario: Corrupted scoring JSON
- **WHEN** localStorage contains malformed JSON
- **THEN** `loadFallbackScoring` returns a deep clone of `defaultScoring`

### Requirement: persistFallbackScoring writes to localStorage
When `persistFallbackScoring` is called with a scoring object, it SHALL serialize and store it in localStorage.

#### Scenario: Successful persistence
- **WHEN** `persistFallbackScoring` is called with a scoring object
- **THEN** localStorage contains a valid JSON string matching the scoring config

### Requirement: loadScoring returns API source on success
When `loadScoring` is called and the API responds successfully, it SHALL return source `'api'` and persist the data.

#### Scenario: API returns valid scoring config
- **WHEN** `fetch('/api/scoring')` returns a 200 response with valid JSON
- **THEN** `loadScoring` returns `{ scoring: data, source: 'api' }`
- **THEN** the data is persisted to localStorage

### Requirement: loadScoring falls back to demo on failure
When `loadScoring` is called and the API fails, it SHALL return source `'demo'` with fallback data.

#### Scenario: API error
- **WHEN** `fetch('/api/scoring')` fails
- **THEN** `loadScoring` returns `{ scoring: fallbackData, source: 'demo' }`
- **THEN** the fallback data is persisted to localStorage

### Requirement: saveScoring handles save failure
When `saveScoring` is called and the API fails, it SHALL persist the scoring config to localStorage and return source `'demo'`.

#### Scenario: API failure
- **WHEN** `saveScoring(config)` is called and API fails
- **THEN** `saveScoring` returns `{ scoring: config, source: 'demo' }`
- **THEN** the scoring config is persisted to localStorage
