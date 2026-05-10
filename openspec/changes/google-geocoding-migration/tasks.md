## 1. Backend — Google Geocoding

- [ ] 1.1 Replace `geocode()` function with Google Geocoding API call (drop Geoapify + Nominatim)
- [ ] 1.2 Add `GooglePlaceID` and `FormattedAddress` fields to `GeocodeResult` and `Apartment` model
- [ ] 1.3 Drop `GeocodePayloadJSON` column
- [ ] 1.4 Remove `geoapifyKey` field from Clients struct and config
- [ ] 1.5 Remove geocode cache fallback logic (single provider, simpler cache)

## 2. Backend — POI Place ID Resolution

- [ ] 2.1 Add `resolvePlaceID()` function using Find Place API (`fields=place_id` only)
- [ ] 2.2 Add `GooglePlaceID` field to `POIPoint` model and SQLite schema
- [ ] 2.3 Call `resolvePlaceID()` during `poiDisplay()` for POIs with names and no cached Place ID
- [ ] 2.4 Ensure Place IDs are persisted via `persistPOIPoints()`

## 3. Frontend — URL Builders

- [ ] 3.1 Update `buildApartmentMapsUrl()` to use `googlePlaceID` when available
- [ ] 3.2 Update `buildPOIMapsUrl()` to use Place ID URL format (with OSM + coordinate fallbacks)
- [ ] 3.3 Add `googlePlaceID` to frontend `Apartment` and `POIPoint` types
- [ ] 3.4 Update tests for new URL formats

## 4. Validation

- [ ] 4.1 `go build ./...` + `go vet` — no errors
- [ ] 4.2 `gofmt -l .` — no unformatted files
- [ ] 4.3 `tsc --noEmit` — no type errors
- [ ] 4.4 `biome check` — no lint errors
- [ ] 4.5 Manual test: create apartment → verify Google Maps link opens with Place ID
- [ ] 4.6 Manual test: click POI → verify Google Maps link opens business page
