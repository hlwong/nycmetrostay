# provider-response-caching Specification

## Purpose

Cache external API responses (Overpass, geocoding) in-memory to reduce redundant network requests, respect API rate limits, and improve response latency for repeated queries.

## Requirements

### Requirement: Overpass API responses are cached in-memory

The backend SHALL cache Overpass API responses in-memory with a configurable TTL to reduce redundant external API calls for overlapping queries.

#### Scenario: Cache hit returns stored response
- **WHEN** an Overpass query is made with a query string that has been previously cached and has not expired
- **THEN** the cached response is returned without making an HTTP request to the Overpass API

#### Scenario: Cache miss fetches from API
- **WHEN** an Overpass query is made with a query string that is not in the cache or has expired
- **THEN** a live HTTP request is made to the Overpass API and the response is stored in the cache with a TTL

#### Scenario: Subway stations have longer TTL
- **WHEN** a subway station query is cached
- **THEN** the cache entry has a longer TTL than POI display queries because subway infrastructure changes infrequently

#### Scenario: Cache is query-string-specific
- **WHEN** two apartments at different locations trigger different Overpass queries
- **THEN** each query string generates a separate cache entry and one cache hit does not affect the other

### Requirement: Geocoding results are cached by address

The backend SHALL cache geocoding results in-memory keyed by normalized address and provider name so repeated geocoding of the same address does not consume API quota.

#### Scenario: Same address returns cached geocode
- **WHEN** an address that was previously geocoded via Geoapify is geocoded again
- **THEN** the cached result is returned without making a new HTTP request to Geoapify

#### Scenario: Different providers have separate cache entries
- **WHEN** an address was geocoded via Geoapify and later geocoded via Nominatim (fallback)
- **THEN** the Nominatim result is cached separately from the Geoapify result

### Requirement: Overpass HTTP requests use library-standard OSM types

The backend SHALL parse Overpass API JSON responses using `github.com/paulmach/osm` types instead of hand-rolled structs so the parsing layer benefits from a maintained library with correct OSM JSON semantics.

#### Scenario: Overpass node response is parsed into osm.Node
- **WHEN** the Overpass API returns nodes in OSM JSON format
- **THEN** each node is parsed into `osm.Node` type with accessible Lat, Lon, and Tags fields

#### Scenario: Overpass way response is parsed into osm.Way
- **WHEN** the Overpass API returns ways with center coordinates
- **THEN** each way is parsed into `osm.Way` type and its center coordinates are accessible for distance calculations

### Requirement: Overpass requests use a non-default User-Agent

The backend SHALL set a custom User-Agent header on Overpass API requests to avoid rejection by the Overpass server.

#### Scenario: Overpass requests carry custom User-Agent
- **WHEN** a request is made to the Overpass API
- **THEN** the request includes a `User-Agent` header set to a project-specific value such as `NYCMetroStay/0.1`

#### Scenario: Overpass requests succeed with custom User-Agent
- **WHEN** a request with `User-Agent: NYCMetroStay/0.1` is sent to overpass-api.de
- **THEN** the Overpass API returns a 200 response instead of a 406

### Requirement: Provider HTTP client uses HTTP/1.1

The backend SHALL configure the shared provider HTTP client to avoid HTTP/2 negotiation to prevent protocol-level compatibility issues with external APIs.

#### Scenario: HTTP client forces HTTP/1.1
- **WHEN** the provider Clients struct is initialized
- **THEN** the internal HTTP client uses an explicit transport with HTTP/2 disabled
