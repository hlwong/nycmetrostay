## 1. Add `paulmach/osm` dependency and cache infrastructure

- [x] 1.1 Add `github.com/paulmach/osm` to `backend/go.mod` and run `go mod tidy`.
- [x] 1.2 Add `providerCache` type in `backend/internal/integrations/providers.go` with `Get`/`Set` methods, `sync.RWMutex` protection, and TTL-based expiration.
- [x] 1.3 Add cache instances to the `Clients` struct for Overpass queries and geocoding responses.

## 2. Refactor Overpass integration to use `paulmach/osm` + caching

- [x] 2.1 Refactor `overpass()` function to parse responses into `*osm.OSM` instead of custom `overpassResponse`.
- [x] 2.2 Update `collectPOIPoints` and `collectSubwayPoints` to accept `osm.Nodes` instead of `[]overpassElement`.
- [x] 2.3 Update `subwayScoring`, `poiDisplay`, and `poiScoring` callers to use the new element types.
- [x] 2.4 Add Overpass query caching with TTL: 5 minutes for POI queries, 1 hour for subway queries.
- [x] 2.5 Set `User-Agent: NYCMetroStay/0.1` on Overpass requests (fixes 406).
- [x] 2.6 Ensure Overpass way `center` coordinates from `[out:json]` responses are accessible for distance calculations.

## 3. Add geocoding cache

- [x] 3.1 Add cache key computation from normalized address + provider name in the `geocode()` function.
- [x] 3.2 Cache successful geocoding results with a 24-hour TTL.
- [x] 3.3 Skip caching when the result came from the Nominatim fallback (only cache Geoapify results, or cache both with separate keys).

## 4. Fix provider HTTP client

- [x] 4.1 Configure `http.Transport` with `ForceAttemptHTTP2: false` in `NewClientsWithVendorPolicy`.
- [x] 4.2 Verify the custom transport applies to all provider calls (Geoapify, Overpass, Google Directions).

## 5. Verify

- [x] 5.1 Run `cd backend && go test ./...` — all existing tests pass.
- [x] 5.2 Run the backend locally with real API keys and verify Overpass calls succeed (no 406).
- [x] 5.3 Refresh the same apartment twice and verify the second refresh uses cached Overpass data (check metrics: provider call count does not increase).
- [x] 5.4 Verify geocoding cache: geocode the same address twice, confirm only one external API call.
