## 1. Backend — Google Geocoding

- [ ] 1.1 Add `GooglePlaceID` and `FormattedAddress` fields to `GeocodeResult` and `Apartment` model
- [ ] 1.2 Implement Google Geocoding API call in `geocode()` — replaces Geoapify as primary
- [ ] 1.3 Keep Nominatim as fallback (free, rate-unlimited, eliminates SPOF)
- [ ] 1.4 Drop `GeocodePayloadJSON` column
- [ ] 1.5 Remove Geoapify API key from Clients struct and config (after Google Geocoding working)

## 2. Backend — POI Place ID Resolution

- [ ] 2.1 Add `GooglePlaceID` field to `POIPoint` model and SQLite schema
- [ ] 2.2 Implement `resolvePlaceID()` — Find Place API, `fields=place_id` only
- [ ] 2.3 Guard: only call Find Place when Overpass `tags["name"]` is non-empty (skip generic category fallbacks)
- [ ] 2.4 Add 100ms delay between sequential Find Place calls (rate limit compliance)
- [ ] 2.5 Call `resolvePlaceID()` during `poiDisplay()` for POIs with names and no cached Place ID
- [ ] 2.6 Persist Place IDs via `persistPOIPoints()`

## 3. Backend — Migration

- [ ] 3.1 Add lazy re-geocode: apartments with `Provider: "geoapify"` or `"nominatim"` and no Place ID re-geocode on next refresh
- [ ] 3.2 DB migration script for new `google_place_id` columns

## 4. Frontend — URL Builders

- [ ] 4.1 Update `buildApartmentMapsUrl()` to use `googlePlaceId` when available
- [ ] 4.2 Update `buildPOIMapsUrl()` — use `/search/?api=1&query=NAME&query_place_id=ID` when Place ID available
- [ ] 4.3 Add `googlePlaceID` to frontend `POIPoint` and `Apartment` types
- [ ] 4.4 Update tests for new URL formats

## 5. Validation

- [ ] 5.1 `go build ./...` + `go vet` — no errors
- [ ] 5.2 `gofmt -l .` — no unformatted files
- [ ] 5.3 `tsc --noEmit` — no type errors
- [ ] 5.4 `biome check` — no lint errors
- [ ] 5.5 Manual: create apartment → verify Google Maps link opens with Place ID
- [ ] 5.6 Manual: click POI → verify Google Maps link opens business page via Place ID
