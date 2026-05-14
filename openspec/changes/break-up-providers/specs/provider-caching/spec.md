## ADDED Requirements

### Requirement: SQLite-Backed Provider Caching

All external API responses that benefit from caching SHALL be persisted to SQLite via the `Apartment` model.

#### Scenario: RentCast data persisted to vendor_payload_json

- **GIVEN** a successful RentCast enrichment
- **WHEN** `Refresh` stores the combined `VendorResult` struct
- **THEN** `vendorPayloadJSON` is written to the `vendor_payload_json` TEXT column via `store.SaveApartment`

#### Scenario: RentCast data read from vendor_payload_json

- **GIVEN** an apartment with existing `vendor_payload_json`
- **WHEN** `store.GetApartment` loads the apartment
- **THEN** `vendorPayloadJSON` is deserialized into `VendorSuggestion`

#### Scenario: Geocode data cached via geocoded_at timestamp

- **GIVEN** a successful geocode operation
- **WHEN** `Refresh` stores the apartment
- **THEN** `geocodedAt` is set to the current time and `geocodePayloadJSON` is cleared (recomputed)

#### Scenario: POI data cached via poi_refreshed_at timestamp

- **GIVEN** a successful POI display refresh
- **WHEN** `Refresh` stores the apartment
- **THEN** `poiRefreshedAt` and `poiDisplayRefreshedAt` are set to the current time

## REMOVED Requirements

### Requirement: In-Memory Provider Caching

The `providerCache` type and all in-memory cache usage SHALL be removed.

#### Scenario: providerCache type removed

- **GIVEN** the `integrations` package after refactor
- **WHEN** searching for `providerCache`, `newProviderCache`, `geocodeCache`, `overpassCache`
- **THEN** no references exist

#### Scenario: Overpass queries not cached in memory

- **GIVEN** an overpass query completion
- **WHEN** the response is processed
- **THEN** no in-memory cache is populated; results are used immediately and discarded

#### Scenario: Geocode results not cached in memory

- **GIVEN** a geocode operation
- **WHEN** results are returned
- **THEN** no `providerCache.set` call is made; staleness is determined from `geocodedAt`

### Requirement: Indefinite Vendor Caching

RentCast vendor enrichment data SHALL be cached indefinitely and reused until explicitly force-refreshed.

#### Scenario: Cached vendor data reused on refresh

- **GIVEN** an apartment with existing `vendorPayloadJSON`
- **WHEN** a vendor refresh is triggered without `force`
- **THEN** `cachedRentCastSuggestion` returns the cached data without calling the RentCast API

#### Scenario: Force refresh clears vendor cache

- **GIVEN** an apartment with existing vendor data
- **WHEN** a vendor refresh is triggered with `force=true`
- **THEN** `vendorPayloadJSON`, `vendorSuggestion`, and `vendorRefreshedAt` are cleared in `handleRefreshApartment` before calling `refreshInBackground`, causing a fresh API fetch

### Requirement: Dead Code Removal

Functions that are no longer called after the refactor SHALL be removed.

#### Scenario: rentCastEnrichmentEnabledFromEnv removed

- **GIVEN** the `integrations` package after refactor
- **WHEN** searching for `rentCastEnrichmentEnabledFromEnv`
- **THEN** no references exist; the function is deleted

#### Scenario: Enrichment enabled flag from constructor

- **GIVEN** `NewClientsWithVendorPolicy` receives `rentCastEnabled` as a parameter
- **WHEN** the constructor wires up providers
- **THEN** it uses the parameter value directly rather than reading the environment variable
