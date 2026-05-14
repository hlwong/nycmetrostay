## Why

`backend/internal/integrations/providers.go` is 1,353 lines with 48 functions/types — a single `Clients` struct with 10 fields and 12 methods covering five provider domains (RentCast, Google Maps, Nominatim, OSRM/OpenRoute, Overpass). All share `httpClient`, caches, and observability through flat field access. When we needed to fix RentCast enrichment, the relevant code was buried in a monolith. Additionally, `geocode` and `overpass` use in-memory caches that are lost on restart, while `rentCast` correctly persists to SQLite — the caching strategy is inconsistent.

## What Changes

- Break `providers.go` into 6 files, each with its own unexported provider struct receiving only the dependencies it needs
- Extract `overpass` as a shared hub used by both `transit` and `poi`
- Remove in-memory `providerCache` usage from `geocode` and `overpass` — rely on SQLite-backed staleness fields already on `Apartment`
- Fix force-refresh to bypass RentCast cache (data already persisted to SQLite via `vendorPayloadJSON`; the gap is that `force` flag doesn't clear cached fields before refresh)
- Inject observability via `Logger` interface rather than calling package-level `observeProvider` directly from provider methods
- `Refresh` stays as the orchestrator on `Clients`, calling provider methods and handling staleness/caching decisions
- Idiomatic Go: `*http.Client` accepted via constructor, named returns for defer-observability, typed provider/operation constants

## Capabilities

### New Capabilities

- `provider-structs`: Each external provider (RentCast, geocoding, transit, POI) has its own unexported struct with explicit dependencies, independently readable in files under 350 lines
- `provider-caching`: All providers use SQLite-backed caching via Apartment timestamp fields — in-memory providerCache removed, RentCast caches indefinitely with force-refresh bypass

### Modified Capabilities

None. This is a pure refactoring — no requirement changes, no behavioral changes. All existing spec requirements remain satisfied.

## Impact

- 6 files in `backend/internal/integrations/`: `providers.go`, `rentcast.go`, `overpass.go`, `geocoding.go`, `transit.go`, `poi.go`
- Remove `providerCache` type, `newProviderCache`, `geocodeCache`, `overpassCache` fields, `rentCastEnrichmentEnabledFromEnv`
- `Clients` struct: 10 fields → 5 provider references + `log Logger`
- Constructor accepts `*http.Client` as a parameter (enables test transport injection)
- 14 existing tests updated for constructor signature and method name changes
- No API changes, no behavioral changes, no DB schema changes
- `NewClients` + `NewClientsWithVendorPolicy` constructors wire up all providers explicitly
