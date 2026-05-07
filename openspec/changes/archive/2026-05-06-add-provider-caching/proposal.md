## Why

Every apartment refresh triggers multiple Overpass API calls (subway stations, POI display, POI scoring) and a geocoding call. Adjacent apartments query overlapping areas, wasting quota. Additionally, the hand-rolled Overpass HTTP client got 406 errors from overpass-api.de due to Go's default User-Agent header.

## What Changes

- Replace custom Overpass response types with `github.com/paulmach/osm` for OSM JSON parsing.
- Add in-memory cache with TTL for Overpass API responses (keyed by query string) to deduplicate calls across apartments and refreshes.
- Add in-memory cache for Geoapify geocoding results (keyed by address + provider).
- Fix Overpass 406 by setting a proper User-Agent header.
- Force HTTP/1.1 for provider HTTP client (avoids HTTP/2 compatibility issues with Overpass).

## Capabilities

### New Capabilities
- `provider-response-caching`: in-memory caching of external provider API responses to reduce redundant calls and respect rate limits. Overpass queries are cached by query string with TTL; geocoding results are cached by normalized address with TTL.

### Modified Capabilities
- None

## Impact

- Backend code: `backend/internal/integrations/providers.go` (caching layer, Overpass parsing), `backend/go.mod` + `backend/go.sum` (new dependency).
- New dependency: `github.com/paulmach/osm` v0.9.0.
- No API contract changes.
- Docker rebuild required for the updated binary.
