## Context

`backend/internal/integrations/providers.go` (1,353 lines) contains all external API integrations. The `Clients` struct holds 10 shared fields and 12 methods. Provider-specific concerns (RentCast, geocoding, commute, POI) are interleaved in one file with no structural grouping. Two providers use in-memory caching (`geocodeCache`, `overpassCache`) while `rentCast` uses SQLite — inconsistent and lost on restart.

Oracle audit of the dependency web (2026-05-13) identified 4 cross-domain calls that the design must account for: commute → geocode, subwayScoring → overpass, poiDisplay → overpass, poiDisplay → resolvePlaceID.

## Goals / Non-Goals

**Goals:**

- Every provider file < 350 lines
- Each provider struct receives only the dependencies it actually uses
- Remove in-memory caches (`providerCache` type); rely on SQLite Apartment timestamp fields
- Zero behavioral changes — same API calls, same responses, same DB writes
- Existing tests updated but not rewritten
- Idiomatic Go: `*http.Client` accepted via constructor, named returns for defer-observability, typed constants

**Non-Goals:**

- No provider interfaces (VendorEnricher, Geocoder, etc.) — provider structs are concrete types, called directly
- No extraction of `*data.Store` from provider methods — defer until multiple persistence targets exist
- No DB migration, no API changes, no frontend changes

## Decisions

### Decision 1: Provider structs over interfaces

**Chosen: Concrete provider structs with injected dependencies.** Each provider file defines its own struct (`rentcast`, `overpass`, `geocoder`, `transit`, `poi`). Unadorned names — the package name `integrations` already scopes them.

Interfaces (`VendorEnricher`, `Geocoder`, etc.) would add ceremony without benefit — we're not swapping providers, and the 5 providers have almost no behavioral overlap that an interface would unify.

### Decision 2: overpass as standalone shared service

**Chosen: `overpass` as its own file, injected into `transit` and `poi`.**

`overpass` is called by `subwayScoring` (in transit), `poiDisplay`, and `poiScoring` (in POI). Putting it in `poi` forces `transit → poi` dependency — semantically wrong. With `overpass` as a shared dependency, it's like `*http.Client` — a service both providers use without knowing about each other.

### Decision 3: Remove in-memory caching, use SQLite staleness

**Chosen: Remove `providerCache` entirely. Orchestrator checks DB timestamp fields for staleness.**

The `Apartment` model already has timestamp fields for every domain: `geocodedAt`, `poiRefreshedAt`, `vendorRefreshedAt`, `commuteRefreshedAt`, `subwayRefreshedAt`. The orchestrator checks these before calling providers.

**Verified (2026-05-13):** RentCast IS persisted to SQLite. Apartment 9 has a 404-byte `vendorPayloadJSON` blob in the `vendor_payload_json` TEXT column containing full enrichment data. The write path (`mustJSON(vendor)` → `store.SaveApartment`) and read path (`store.GetApartment` → `json.Unmarshal` → `VendorSuggestion`) both work correctly. `cachedRentCastSuggestion` reads from `VendorSuggestion` first, falling back to `VendorPayloadJSON` deserialization.

**Force-refresh gap:** `cachedRentCastSuggestion` correctly reuses cached `vendorPayloadJSON` indefinitely (no TTL needed — property data rarely changes), but the `force` flag from `handleRefreshApartment` is not passed to `Refresh`. Fixed in this change: when `force=true`, clear vendor fields before `Refresh` so the cache misses.

**In-memory caches removed:** `geocodeCache` (24h TTL) and `overpassCache` (variable TTL) are deleted. These providers already have DB timestamp fields that serve the same purpose.

**Dead code removed:** `rentCastEnrichmentEnabledFromEnv()` is dead — `rentCastEnabled` already arrives as a constructor parameter. Removed.

### Decision 4: Logger interface over Observer callback

**Chosen: 1-method `Logger` interface injected via constructor.**

```go
// Logger receives observability events from provider calls.
type Logger interface {
    LogProvider(ctx context.Context, provider ProviderName, op Operation, start time.Time, err error)
}
```

An interface is more idiomatic Go than a 5-parameter func type alias:

- Self-documenting method name (`LogProvider`)
- No-op implementation is trivial for tests
- Standard library convention (`io.Writer` is 1 method)
- Easy to extend later (`LogMetric`, `LogError`)

**Named returns** are used in all provider methods with the defer-observability pattern to prevent silent `err` = nil bugs:

```go
func (r *rentcast) FetchProperty(ctx context.Context, ...) (result models.VendorResult, propertyType string, err error) {
    defer func() { r.log.LogProvider(ctx, ProviderRentCast, OpFetch, start, err) }()
    // ...
}
```

### Decision 5: transitProvider (renamed from commuteProvider)

**Chosen: `transit` — handles both commute and subway scoring.**

Both share routing machinery (`routeTopCandidates`, `routeWalkingMinutes`, `haversineMinutes`, `candidate`). Separating them would duplicate ~150 lines of routing helpers. Renamed to `transit` to reflect the broader scope.

### Decision 6: cachedRentCastSuggestion stays in the orchestrator

**Chosen: `cachedRentCastSuggestion` remains in `providers.go` alongside `Refresh`.**

Its only caller is the `Refresh` vendoring section. It reads apartment state (`vendorPayloadJSON`, `vendorSuggestion`), not provider config. This is a caching/orchestration concern, not a provider concern.

### Decision 7: Typed constants for provider and operation names

**Chosen: Typed string constants replace magic strings.**

```go
type ProviderName string
const (
    ProviderRentCast  ProviderName = "rentcast"
    ProviderGeocode   ProviderName = "geocode"
    ProviderCommute   ProviderName = "commute"
    ProviderSubway    ProviderName = "subway"
    ProviderPOI       ProviderName = "poi"
    ProviderOverpass  ProviderName = "overpass"
)

type Operation string
const (
    OpFetch         Operation = "fetch"
    OpLookup        Operation = "lookup"
    OpQuery         Operation = "query"
    OpWalkingRoute  Operation = "walking_route"
)
```

Prevents typos, enables compile-time checking, and makes provider method signatures self-documenting.

### Decision 8: `*http.Client` accepted via constructor

**Chosen: `*http.Client` passed as a parameter to `NewClients`, not created internally.**

This is **critical** for testing. 8 test locations currently swap `clients.httpClient` with a mock transport. After the refactor, tests pass their own `&http.Client{Transport: mock}` to the constructor. No reaching into unexported provider fields.

```go
func NewClients(httpClient *http.Client, googleMapsKey, ...) *Clients
```

The TLS config and timeout are set by the caller (server.go). Tests pass `&http.Client{Transport: mock}`.

## File Layout

```
backend/internal/integrations/
├── providers.go    (~200)  // Package doc, Logger interface, ProviderName/Operation constants,
│                           // Clients struct, NewClients/NewClientsWithVendorPolicy,
│                           // Refresh orchestrator, cachedRentCastSuggestion,
│                           // shared utilities (observeProvider, asString, asFloat, mustJSON, etc.)
├── rentcast.go     (~180)  rentcast { http, apiKey, baseURL, log Logger }
│                           Methods: fetchProperty, fetchEstimate
│                           Free: normalizeRentCastAddress
├── overpass.go     (~120)  overpass { http, baseURL, log Logger }
│                           Methods: query
│                           Types: osmElement
├── geocoding.go    (~170)  geocoder { http, googleKey, googleBaseURL, nominatimBaseURL, log Logger }
│                           Methods: geocode, resolvePlaceID
├── transit.go      (~370)  transit { http, overpass *overpass, geocoder *geocoder,
│                                      googleKey, googleBaseURL, openRouteKey, osrmBaseURL, log Logger }
│                           Methods: commute, subwayScoring,
│                                    routeWalkingMinutes, routeTopCandidates
│                           Free: routeTopCandidatesWith, toRoutedCandidates,
│                                 haversineMinutes, distanceMeters, nextWeekdayArrival
│                           Types: candidate
└── poi.go          (~280)  poi { http, overpass *overpass, geocoder *geocoder, log Logger }
                            Methods: poiDisplay, poiScoring
                            Free: collectPOIPoints, collectSubwayPoints,
                                  persistPOIPoints, classifyPOI,
                                  shouldResolvePlaceID, parseLineCount, parseLines
```

All provider types are unexported. All shared types become exported if used by the constructor. Methods are exported for testability within the package.

## Dependency Graph

```
                        Clients (Refresh)
                            │
        ┌───────┬───────────┼───────────┬───────────┐
        ▼       ▼           │           ▼           ▼
    rentcast  overpass      │       geocoder      poi
    (iso)       ▲           │          ▲           ▲
                │           │          │           │
                └───────────┼──────────┘───────────┘
                            │          │
                            ▼          │
                          transit──────┘
```

No circular dependencies. `overpass` and `geocoder` are shared services injected into `transit` and `poi`. `rentcast` is fully isolated.

## Constructor

```go
// Package integrations provides HTTP clients for external API providers
// (RentCast, Google Maps, Nominatim, OSRM, OpenRoute, Overpass).
package integrations

// Logger receives observability events from provider HTTP calls.
type Logger interface {
    LogProvider(ctx context.Context, provider ProviderName, op Operation, start time.Time, err error)
}

type ProviderName string
const (
    ProviderRentCast ProviderName = "rentcast"
    ProviderGeocode  ProviderName = "geocode"
    ProviderCommute  ProviderName = "commute"
    ProviderSubway   ProviderName = "subway"
    ProviderPOI      ProviderName = "poi"
    ProviderOverpass ProviderName = "overpass"
)

type Operation string
const (
    OpFetch        Operation = "fetch"
    OpLookup       Operation = "lookup"
    OpQuery        Operation = "query"
    OpWalkingRoute Operation = "walking_route"
)

// Clients holds provider instances for all external API integrations.
type Clients struct {
    rentcast  *rentcast
    overpass  *overpass
    geocoder  *geocoder
    transit   *transit
    poi       *poi
    log       Logger
}

// NewClientsWithVendorPolicy creates provider instances wired with the given
// API keys and HTTP client. rentCastEnabled controls whether vendor enrichment
// calls are allowed; when false, the RentCast provider is still constructed
// but its calls are skipped at the orchestrator level.
func NewClientsWithVendorPolicy(
    httpClient *http.Client,
    googleMapsKey, openRouteServiceKey, rentCastKey string,
    rentCastEnabled bool,
    baseURLs ...string,
) *Clients {
    log := &defaultLogger{}

    rentcast := &rentcast{
        http:   httpClient,
        apiKey: rentCastKey,
        baseURL: defaultString(
            getBaseURL(baseURLs, 5),
            "https://api.rentcast.io",
        ),
        log: log,
    }

    overpass := &overpass{
        http: httpClient,
        baseURL: defaultString(
            getBaseURL(baseURLs, 1),
            "https://overpass-api.de/api/interpreter",
        ),
        log: log,
    }

    geocoder := &geocoder{
        http:            httpClient,
        googleKey:       googleMapsKey,
        googleBaseURL:   defaultString(getBaseURL(baseURLs, 0), "https://maps.googleapis.com"),
        nominatimBaseURL: defaultString(getBaseURL(baseURLs, 4), "https://nominatim.openstreetmap.org"),
        log:             log,
    }

    transit := &transit{
        http:          httpClient,
        overpass:      overpass,
        geocoder:      geocoder,
        googleKey:     googleMapsKey,
        googleBaseURL: defaultString(getBaseURL(baseURLs, 0), "https://maps.googleapis.com"),
        openRouteKey:  openRouteServiceKey,
        openRouteBaseURL: defaultString(getBaseURL(baseURLs, 2), "https://api.openrouteservice.org"),
        osrmBaseURL:   defaultString(getBaseURL(baseURLs, 3), "https://router.project-osrm.org"),
        log:           log,
    }

    poi := &poi{
        http:     httpClient,
        overpass: overpass,
        geocoder: geocoder,
        log:      log,
    }

    return &Clients{
        rentcast: rentcast,
        overpass: overpass,
        geocoder: geocoder,
        transit:  transit,
        poi:      poi,
        log:      log,
    }
}

// NewClients is a convenience constructor that reads rentCastEnabled from
// the RENTCAST_ENRICHMENT_ENABLED environment variable.
func NewClients(httpClient *http.Client, googleMapsKey, openRouteServiceKey, rentCastKey string, baseURLs ...string) *Clients {
    enabled, _ := strconv.ParseBool(os.Getenv("RENTCAST_ENRICHMENT_ENABLED"))
    return NewClientsWithVendorPolicy(httpClient, googleMapsKey, openRouteServiceKey, rentCastKey, enabled, baseURLs...)
}
```

## Method Signatures (Idiomatic Named Returns)

```go
// rentcast.go
func (r *rentcast) fetchProperty(ctx context.Context, address string, lat, lon float64) (result models.VendorResult, propertyType string, err error) {
    defer func() { r.log.LogProvider(ctx, ProviderRentCast, OpFetch, start, err) }()
    // ...
}

// geocoding.go
func (g *geocoder) geocode(ctx context.Context, address string) (result models.GeocodeResult, err error) {
    defer func() { g.log.LogProvider(ctx, ProviderGeocode, OpLookup, start, err) }()
    // ...
}

// transit.go
func (t *transit) commute(ctx context.Context, store *data.Store, apartment *models.Apartment, prefs models.Scoring) (result models.CommuteResult, err error) {
    defer func() { t.log.LogProvider(ctx, ProviderCommute, OpFetch, start, err) }()
    // ...
}

// poi.go
func (p *poi) poiDisplay(ctx context.Context, store *data.Store, apartment *models.Apartment, lat, lon, radius float64) (result models.POIDisplayResult, err error) {
    defer func() { p.log.LogProvider(ctx, ProviderPOI, OpQuery, start, err) }()
    // ...
}
```

## Default Implementations

```go
// defaultLogger implements Logger via the existing observeProvider/writeProviderLog path.
type defaultLogger struct{}

func (d *defaultLogger) LogProvider(ctx context.Context, provider ProviderName, op Operation, start time.Time, err error) {
    observeProvider(ctx, string(provider), string(op), start, err)
}

// getBaseURL returns baseURLs[idx] if idx is within bounds, otherwise "".
// Used in the constructor to extract position-dependent base URL overrides
// from the varargs parameter. The varargs pattern is pre-existing and a
// future improvement could use a Config struct with named fields.
func getBaseURL(baseURLs []string, idx int) string {
    if idx < len(baseURLs) {
        return baseURLs[idx]
    }
    return ""
}
```

## Test Impact

```go
// Before:
clients := NewClientsWithVendorPolicy("", "", "test-key", true)
clients.httpClient = &http.Client{Transport: roundTripperFunc(...)}
vendor, _, err := clients.fetchRentCast(ctx, "addr", 0, 0)

// After:
httpClient := &http.Client{Transport: roundTripperFunc(...)}
clients := NewClientsWithVendorPolicy(httpClient, "", "", "test-key", true)
vendor, _, err := clients.rentcast.FetchProperty(ctx, "addr", 0, 0)
```

Tests create a single mock `*http.Client` and pass it to the constructor. All providers share it — no per-provider field reaching needed. 14 tests, ~10 lines changed each.

## Risks / Trade-offs

| Risk                                                                                                  | Severity | Mitigation                                                                  |
| ----------------------------------------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------- |
| Constructor signature change breaks server.go call sites                                              | Low      | 2 call sites (server.go, server_test.go); compiler catches                  |
| Test call sites need method name updates (`clients.fetchRentCast` → `clients.rentcast.FetchProperty`) | Low      | 14 tests, mechanical find-replace                                           |
| Performance impact from struct indirection                                                            | None     | Go inlines method calls on concrete types                                   |
| Removing in-memory cache increases API calls                                                          | None     | `Refresh` only calls providers when explicitly requested via `domains`      |
| Named returns hide control flow                                                                       | Low      | Only in defer-observability methods; the pattern is explicit and documented |
