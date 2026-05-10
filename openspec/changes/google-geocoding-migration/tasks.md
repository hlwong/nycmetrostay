## 1. Backend — Google Geocoding

- [x] 1.1 Add `GooglePlaceID` and `FormattedAddress` fields to `GeocodeResult` and `Apartment` model
- [x] 1.2 Implement Google Geocoding API call in `geocode()` — replaces Geoapify as primary
- [x] 1.3 Keep Nominatim as fallback (free, rate-unlimited, eliminates SPOF)
- [x] 1.4 Drop `GeocodePayloadJSON` column
- [x] 1.5 Remove Geoapify API key from Clients struct and config (after Google Geocoding working)

## 2. Backend — POI Place ID Resolution

- [x] 2.1 Add `GooglePlaceID` field to `POIPoint` model and SQLite schema
- [x] 2.2 Implement `resolvePlaceID()` — Find Place API, `fields=place_id` only
- [x] 2.3 Guard: only call Find Place when Overpass `tags["name"]` is non-empty (skip generic category fallbacks)
- [x] 2.4 Add 100ms delay between sequential Find Place calls (rate limit compliance)
- [x] 2.5 Call `resolvePlaceID()` during `poiDisplay()` for POIs with names and no cached Place ID
- [x] 2.6 Persist Place IDs via `persistPOIPoints()`

## 3. Backend — Migration

- [x] 3.1 Add lazy re-geocode: apartments with `Provider: "geoapify"` or `"nominatim"` and no Place ID re-geocode on next refresh
- [x] 3.2 DB migration script for new `google_place_id` columns

## 4. Frontend — URL Builders

- [x] 4.1 Update `buildApartmentMapsUrl()` to use `googlePlaceId` when available
- [x] 4.2 Update `buildPOIMapsUrl()` — use `/search/?api=1&query=NAME&query_place_id=ID` when Place ID available
- [x] 4.3 Add `googlePlaceID` to frontend `POIPoint` and `Apartment` types
- [x] 4.4 Update tests for new URL formats

## 5. Validation

- [x] 5.1 `go build ./...` + `go vet` — no errors
- [x] 5.2 `gofmt -l .` — no unformatted files
- [x] 5.3 `tsc --noEmit` — no type errors
- [x] 5.4 `biome check` — no lint errors
- [x] 5.5 Manual: create apartment → verify Google Maps link opens with Place ID
- [x] 5.6 Manual: click POI → verify Google Maps link opens business page via Place ID
