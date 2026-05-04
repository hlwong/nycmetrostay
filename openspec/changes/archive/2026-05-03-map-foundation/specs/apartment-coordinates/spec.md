## ADDED Requirements

### Requirement: Apartment type includes coordinate fields

The frontend-v2 `Apartment` interface SHALL include `latitude` and `longitude` fields typed as `number | null`.

#### Scenario: Coordinate fields exist on Apartment type
- **WHEN** the `Apartment` interface is defined in `types.ts`
- **THEN** it includes `latitude: number | null` and `longitude: number | null`

### Requirement: Backend wraps apartment responses in data envelope

The backend SHALL wrap `GET /api/apartments` and `GET /api/apartments/{id}` responses in a `{ data: ... }` envelope matching the frontend-v2's expected format.

#### Scenario: List apartments returns envelope
- **WHEN** a client calls `GET /api/apartments`
- **THEN** the response is `{ "data": [apt1, apt2, ...] }` not a bare array

#### Scenario: Get single apartment returns envelope
- **WHEN** a client calls `GET /api/apartments/3`
- **THEN** the response is `{ "data": { ...apartment } }` not a bare object

### Requirement: Frontend-v2 parses API envelope and preserves coordinates

The apartment loading logic SHALL parse the `{ data: ... }` envelope and preserve `latitude` and `longitude` from the backend response.

#### Scenario: API returns coordinates in envelope
- **WHEN** `loadApartments()` receives `{ "data": [{ "latitude": 40.68, "longitude": -73.98, ... }] }`
- **THEN** the `latitude` and `longitude` fields are included in the `Apartment` objects passed to state

#### Scenario: API returns zero coordinates (not geocoded)
- **WHEN** the backend returns `latitude: 0` and `longitude: 0` for an un-geocoded apartment
- **THEN** the values are preserved as-is (frontend-v2 treats `0` as "no data" for display purposes)

### Requirement: Demo data includes approximate coordinates

The demo apartment dataset SHALL include realistic NYC coordinates for each apartment.

#### Scenario: Demo apartments have coordinates
- **WHEN** `demoApartments` is loaded from `data.ts`
- **THEN** each apartment has non-null `latitude` and `longitude` values within NYC bounds (40.5–40.9 lat, -74.3 to -73.7 lng)
