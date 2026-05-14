## 0. Foundation — Logger, Constants, Helper Setup (in providers.go)

- [ ] 0.1 Define `Logger` interface with `LogProvider(ctx, provider ProviderName, op Operation, start time.Time, err error)` method
- [ ] 0.2 Define `ProviderName` type and constants: `ProviderRentCast`, `ProviderGeocode`, `ProviderCommute`, `ProviderSubway`, `ProviderPOI`, `ProviderOverpass`
- [ ] 0.3 Define `Operation` type and constants: `OpFetch`, `OpLookup`, `OpQuery`, `OpWalkingRoute`
- [ ] 0.4 Define `getBaseURL(baseURLs []string, idx int) string` helper — returns `""` when idx out of bounds
- [ ] 0.5 Implement `defaultLogger` type (unexported, wraps `observeProvider`/`writeProviderLog`) implementing `Logger`
- [ ] 0.6 Add nil guard in constructor: if `*http.Client` is nil, create default with TLS 1.2 + 20s timeout
- [ ] 0.7 Convert `observeProvider` to use `ProviderName`/`Operation` typed params
- [ ] 0.8 Verify `go build ./...` compiles

## 1. Extract overpass (shared hub — must come first)

- [ ] 1.1 Create `overpass.go` with `overpass` struct: `http`, `baseURL`, `log Logger`
- [ ] 1.2 Move `osmElement` type and `query` method (was `overpass` on Clients) — use named returns for defer-observability
- [ ] 1.3 Remove in-memory `overpassCache` from `Clients` — no replacement needed
- [ ] 1.4 Wire `overpass` into `Clients` constructor, inject into `transit` and `poi` (constructed later)
- [ ] 1.5 Update `subwayScoring`, `poiDisplay`, `poiScoring` to call `c.overpass.query()` (uppercase `Query` → lowercase `query` per unexported methods)
- [ ] 1.6 Verify `go build ./...` compiles

## 2. Extract rentcast

- [ ] 2.1 Create `rentcast.go` with `rentcast` struct: `http`, `apiKey`, `baseURL`, `log Logger`
- [ ] 2.2 Move `fetchRentCast` → `fetchProperty` method, `fetchRentEstimate` → `fetchEstimate` method — use named returns
- [ ] 2.3 Move `normalizeRentCastAddress` free function to rentcast.go
- [ ] 2.4 Force-refresh: in `handleRefreshApartment`, when `req.Force=true`, clear `vendorPayloadJSON`, `vendorSuggestion`, `vendorRefreshedAt` on the apartment before calling `refreshInBackground` → `Refresh`, so `cachedRentCastSuggestion` returns false
- [ ] 2.5 Remove dead code: `rentCastEnrichmentEnabledFromEnv` (already passed as parameter)
- [ ] 2.6 Wire `rentcast` into `Clients` constructor
- [ ] 2.7 Update `Refresh` vendoring section to call `c.rentcast.fetchProperty()` / `c.rentcast.fetchEstimate()`
- [ ] 2.8 Verify `go build ./...` compiles
- [ ] 2.9 Verify enrichment still works: Docker rebuild + vendor refresh on apartment 9

## 3. Extract geocoder

- [ ] 3.1 Create `geocoding.go` with `geocoder` struct: `http`, `googleKey`, `googleBaseURL`, `nominatimBaseURL`, `log Logger`
- [ ] 3.2 Move `geocode` and `resolvePlaceID` methods — use named returns
- [ ] 3.3 Remove `geocodeCache` field from `Clients` and all `c.geocodeCache.get/set` calls — rely on `geocodedAt` DB field for staleness
- [ ] 3.4 Wire `geocoder` into `Clients` constructor, inject into `transit` and `poi` (constructed later)
- [ ] 3.5 Update `Refresh` geocoding section to call `c.geocoder.geocode()`
- [ ] 3.6 Verify `go build ./...` compiles

## 4. Extract transit

- [ ] 4.1 Create `transit.go` with `transit` struct: `http`, `overpass *overpass`, `geocoder *geocoder`, `googleKey`, `googleBaseURL`, `openRouteKey`, `openRouteBaseURL`, `osrmBaseURL`, `log Logger`
- [ ] 4.2 Move `commute` → `commute` method, `subwayScoring` → `subwayScoring` method — use named returns
- [ ] 4.3 Move `routeWalkingMinutes`, `routeTopCandidates` methods (unexported)
- [ ] 4.4 Move routing helpers: `routeTopCandidatesWith`, `toRoutedCandidates`, `haversineMinutes`, `radians`, `distanceMeters`, `titleCaseWord`, `nextWeekdayArrival` free functions, `candidate` type
- [ ] 4.5 Update `commute` to use `t.geocoder.geocode()` instead of `c.geocode()`
- [ ] 4.6 Update `subwayScoring` to use `t.overpass.query()` instead of `c.overpass()`
- [ ] 4.7 Wire `transit` into `Clients` constructor with `overpass` and `geocoder` injected
- [ ] 4.8 Update `Refresh` to call `c.transit.commute()` / `c.transit.subwayScoring()`
- [ ] 4.9 Verify `go build ./...` compiles

## 5. Extract poi

- [ ] 5.1 Create `poi.go` with `poi` struct: `http`, `overpass *overpass`, `geocoder *geocoder`, `log Logger`
- [ ] 5.2 Move `poiDisplay` → `poiDisplay` method, `poiScoring` → `poiScoring` method — use named returns
- [ ] 5.3 Move POI helpers: `collectPOIPoints`, `collectSubwayPoints`, `persistPOIPoints`, `classifyPOI`, `shouldResolvePlaceID`, `parseLineCount`, `parseLines` free functions
- [ ] 5.4 Update `poiDisplay` to use `p.overpass.query()` and `p.geocoder.resolvePlaceID()` instead of `Clients` methods
- [ ] 5.5 Wire `poi` into `Clients` constructor with `overpass` and `geocoder` injected
- [ ] 5.6 Update `Refresh` to call `c.poi.poiDisplay()` / `c.poi.poiScoring()`
- [ ] 5.7 Verify `go build ./...` compiles

## 6. Clean up providers.go

- [ ] 6.1 Remove all extracted functions, types, and fields from providers.go — keep only: package doc comment, `Logger` interface, `ProviderName`/`Operation` types+constants, `Clients` struct, `NewClients`/`NewClientsWithVendorPolicy` constructors, `Refresh` orchestrator, `cachedRentCastSuggestion`, shared utilities (`observeProvider`, `asString`, `asFloat`, `mustJSON`, `defaultString`, `coordinatesChanged`, `firstNonEmpty`, `requestIDFromContext`, `writeProviderLog`, `providerLogEvent`, `requestIDContextKey`, `defaultLogger`, `getBaseURL`)
- [ ] 6.2 Remove `rentCastKey`, `rentCastBaseURL`, `rentCastEnabled`, `googleMapsKey`, `googleMapsBaseURL`, `openRouteServiceKey`, `openRouteBaseURL`, `osrmBaseURL`, `nominatimBaseURL`, `overpassBaseURL` flat fields — all now in provider structs
- [ ] 6.3 Remove `overpassCache`, `geocodeCache` fields and `providerCache` type + methods — no longer used
- [ ] 6.4 Add doc comments on exported identifiers: package, `Clients`, `Logger`, `ProviderName`, `Operation`, constructor functions
- [ ] 6.5 Verify `providers.go` < 250 lines
- [ ] 6.6 Run `gofmt -w` and `go vet ./...`

## 7. Update tests

- [ ] 7.1 Update `providers_test.go` `NewClientsWithVendorPolicy` calls: add `*http.Client` as first param (pass `&http.Client{Transport: mock}` for tests that inject mocks, `nil` or `http.DefaultClient` for tests that test key-not-set short-circuits)
- [ ] 7.2 Update method calls: `clients.fetchRentCast(...)` → `clients.rentcast.fetchProperty(...)`, `clients.geocode(...)` → `clients.geocoder.geocode(...)`, `clients.commute(...)` → `clients.transit.commute(...)`, etc.
- [ ] 7.3 Update `providers_test.go` to use `NewClientsWithVendorPolicy(nil, ...)` for tests that rely on empty-key short-circuits
- [ ] 7.4 Update `server_test.go` `NewClients(...)` call: pass `nil` as first param (nil guard creates default client; all keys empty → providers short-circuit on key check)
- [ ] 7.5 If `NewClients` convenience constructor is now only used by 1 test, remove it and update test to use `NewClientsWithVendorPolicy` directly
- [ ] 7.6 Run `go test ./... -count=1` — all tests must pass

## 8. Final verification

- [ ] 8.1 Run `gofmt -l .` in backend/ — no unformatted files
- [ ] 8.2 Run `go vet ./...` — no warnings
- [ ] 8.3 Run `go test ./... -count=1` — all tests pass
- [ ] 8.4 Build Docker: `RENTCAST_ENRICHMENT_ENABLED=true docker compose up -d --force-recreate --build backend`
- [ ] 8.5 Smoke test: vendor refresh on apartment 9 (force), verify enrichment populates, verify cached data used on non-force refresh
