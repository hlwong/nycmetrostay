## ADDED Requirements

### Requirement: Provider Isolation

Each external API domain SHALL be represented by its own unexported struct within the `integrations` package.

#### Scenario: RentCast enrichment

- **GIVEN** a `rentcast` struct with `*http.Client`, API key, base URL, and Logger
- **WHEN** `fetchProperty` or `fetchEstimate` is called
- **THEN** the struct makes HTTP calls using only its own fields, without accessing any `Clients`-level state

#### Scenario: Geocoding

- **GIVEN** a `geocoder` struct with `*http.Client`, Google API key, base URLs, and Logger
- **WHEN** `geocode` is called
- **THEN** it attempts Google Maps geocoding, falling back to Nominatim if Google is unavailable

#### Scenario: Overpass queries

- **GIVEN** an `overpass` struct with `*http.Client`, base URL, and Logger
- **WHEN** `query` is called by any consumer (transit, poi)
- **THEN** it executes the Overpass API query and returns OSM elements

#### Scenario: Transit operations

- **GIVEN** a `transit` struct injected with `*overpass` and `*geocoder` dependencies
- **WHEN** `commute` or `subwayScoring` is called
- **THEN** it uses injected services rather than accessing `Clients` directly

#### Scenario: POI operations

- **GIVEN** a `poi` struct injected with `*overpass` and `*geocoder` dependencies
- **WHEN** `poiDisplay` or `poiScoring` is called
- **THEN** it uses injected services rather than accessing `Clients` directly

### Requirement: Constructor-based Dependency Injection

All provider dependencies SHALL be injected via `NewClientsWithVendorPolicy` constructor.

#### Scenario: HTTP client injection

- **GIVEN** a caller constructing `Clients`
- **WHEN** `*http.Client` is passed as a constructor parameter
- **THEN** all provider structs share the same HTTP client instance

#### Scenario: Test HTTP client swapping

- **GIVEN** a test constructing `Clients` with `&http.Client{Transport: mockTransport}`
- **WHEN** any provider method is called
- **THEN** it uses the mock transport without requiring per-provider field access

### Requirement: File Organization

Provider code SHALL be split across files by domain, with each file under 350 lines.

#### Scenario: File count

- **GIVEN** the `integrations` package
- **WHEN** the refactor is complete
- **THEN** it contains 6 files: `providers.go`, `rentcast.go`, `overpass.go`, `geocoding.go`, `transit.go`, `poi.go`

#### Scenario: File sizes

- **GIVEN** each file
- **WHEN** measured by line count
- **THEN** `providers.go` < 250 lines, `transit.go` < 370 lines, all others < 300 lines

### Requirement: Observable Provider Calls

All provider method calls SHALL be observable via a `Logger` interface.

#### Scenario: Logger interface

- **GIVEN** a `Logger` interface with a single `LogProvider` method
- **WHEN** a provider method completes (success or failure)
- **THEN** `LogProvider` is called with the provider name, operation, duration, and error state

#### Scenario: Default logger

- **GIVEN** no custom logger is provided
- **WHEN** `NewClientsWithVendorPolicy` constructs providers
- **THEN** a default stdout logger (`defaultLogger`) is used

#### Scenario: Named returns prevent silent errors

- **GIVEN** a provider method using the defer-observability pattern
- **WHEN** the method returns at any point
- **THEN** the named return `err` value is captured by the deferred `LogProvider` call

### Requirement: Typed Provider and Operation Constants

Provider names and operations SHALL use typed string constants rather than bare string literals.

#### Scenario: Provider name constant

- **GIVEN** provider code
- **WHEN** a provider name is needed
- **THEN** a `ProviderName` constant is used (e.g., `ProviderRentCast`) rather than the string `"rentcast"`

#### Scenario: Operation constant

- **GIVEN** provider code
- **WHEN** an operation name is needed
- **THEN** an `Operation` constant is used (e.g., `OpFetch`) rather than the string `"fetch"`

### Requirement: Refresh Orchestrator

A single `Refresh` method on `Clients` SHALL coordinate the sequential execution of provider domains.

#### Scenario: Domain dispatch

- **GIVEN** a list of `RefreshDomain` values
- **WHEN** `Refresh` is called
- **THEN** each requested domain is executed in dependency order (vendor → geocode → commute → subway → POI)

#### Scenario: Force refresh bypasses cache

- **GIVEN** an apartment with existing vendor enrichment data
- **WHEN** a vendor refresh is triggered with `force=true` (vendor payload and suggestion fields cleared in `handleRefreshApartment` before calling `refreshInBackground`)
- **THEN** the RentCast provider is called rather than reusing cached data
