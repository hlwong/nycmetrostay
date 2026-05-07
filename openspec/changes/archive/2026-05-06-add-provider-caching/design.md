## Context

NYCMetroStay makes external API calls to three providers during apartment refresh:
- **Geoapify** (or Nominatim fallback) — geocoding addresses to lat/lon
- **Overpass API** (free, openstreetmap.org) — POI data for subway stations, display, and scoring
- **Google Directions API** — commute routing

Overpass is called 3 times per apartment refresh (subway, POI display, POI scoring), each with a lat/lon/radius-bounded query. Two apartments 500m apart query nearly identical areas. Geocoding is deterministic per address — "201 W 72nd St" always geocodes to the same result.

The current code makes every call live with no caching. During debugging, a configuration error caused the Overpass API to return 406 responses traced to Go's default `User-Agent: Go-http-client/1.1` header being rejected.

## Goals

- Cache Overpass responses in-memory with TTL so adjacent apartments don't re-query the same area.
- Cache geocoding results by normalized address + provider.
- Use `github.com/paulmach/osm` for OSM JSON parsing (standard library, 80+ importers, handles the OSM JSON format natively).
- Fix the Overpass 406 by setting a proper User-Agent.
- Force HTTP/1.1 for the provider HTTP client to avoid protocol-level issues.

## Non-Goals

- Persistent cache (across restarts). In-memory is sufficient; cold start on restart is acceptable.
- Cache invalidation beyond TTL. POI data changes slowly (hours/days); short TTLs cover it.
- Caching Google Directions (commute routing is time-sensitive and user-specific).

## Decisions

### 1. In-memory cache with TTL, keyed by query string

Overpass responses don't change within minutes/hours. Cache key is the exact query string sent to Overpass (deterministic for a given lat/lon/radius). TTL: 5 minutes for POI display/scoring, 1 hour for subway stations (subway infrastructure changes infrequently).

Geocoding cache key is the normalized address + provider name. TTL: 24 hours (addresses don't move).

Implementation: internal `sync.RWMutex`-protected `map[string]cacheEntry` with `expiresAt time.Time`.

Alternative considered: Redis or external cache. Overkill for a local single-user app. In-memory is zero-config and fast.

### 2. Use `github.com/paulmach/osm` for OSM JSON parsing

This library is the standard Go library for OSM data (80+ importers). It handles OSM JSON format (which Overpass uses with `[out:json]`) and provides typed `Node`, `Way`, `Relation` structs with tag access methods. Replaces our hand-rolled `overpassResponse`/`overpassElement` types.

Alternative considered: `cwbudde/go-overpass` (dedicated Overpass client). This would handle HTTP + parsing + caching, but adds an external dependency for HTTP behavior we already have working. `paulmach/osm` is a narrower dependency (just data types + parsing) that integrates with our existing HTTP layer.

### 3. Fix Overpass 406 with User-Agent header

Root cause: Go's `http.Client` sends `User-Agent: Go-http-client/1.1` which the Overpass API (Apache behind overpass-api.de) rejects with 406. Fix: set `User-Agent: NYCMetroStay/0.1` on Overpass requests.

Alternative considered: using a third-party Overpass client library. Not necessary — the fix is a one-line header change.

### 4. Force HTTP/1.1 for provider HTTP client

Go's `http.Client` defaults to HTTP/2 via ALPN negotiation. Not all providers handle HTTP/2 correctly. Setting `ForceAttemptHTTP2: false` and creating an explicit `http.Transport` prevents protocol-level issues.

## Risks / Trade-offs

- [Cache staleness] → Mitigate with short TTLs (5 min for POI, 1 hour for subway).
- [Memory growth] → Mitigate with bounded map and TTL-based cleanup (entries evicted on expiry).
- [Library dependency] → `paulmach/osm` is stable (v0.9.0), pure Go, zero CGO dependency, 80+ importers.

## Implementation Plan

1. Add `github.com/paulmach/osm` to `go.mod`.
2. Add `providerCache` type with `Get`/`Set` methods and TTL-based expiration.
3. Refactor `overpass()` to use `*osm.OSM` for parsing and check cache before making HTTP calls.
4. Add geocoding cache in `geocode()` function.
5. Fix User-Agent header on Overpass requests.
6. Add `http.Transport` with `ForceAttemptHTTP2: false` to `Clients`.
7. Run backend tests, verify with live API calls.
