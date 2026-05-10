## 1. Documentation — Remove Geoapify References

- [x] 1.1 Update `README.md` API keys table: replace Geoapify row with Google Geocoding (reuses `GOOGLE_MAPS_API_KEY`), note Nominatim as free fallback
- [x] 1.2 Update `docs/api-setup.md`: replace Geoapify section with Google Geocoding section — note it shares the same API key as Directions, $5/1K pricing, $200 credit pool, link to Google Cloud console setup
- [x] 1.3 Update `docs/api-setup.md` Quick Decision Matrix: replace Geoapify row, update "What Breaks Without It" for geocoding (Nominatim fallback)
- [x] 1.4 Remove `GEOAPIFY_API_KEY` environment variable line from `docker-compose.yml`
- [x] 1.5 Remove `GEOAPIFY_API_KEY` references from docs/api-setup.md environment variable examples

## 2. OpenSpec Cleanup

- [x] 2.1 Delete `openspec/changes/google-places-poi-resolution/` directory (ghost change, already implemented in geocoding-migration)
- [x] 2.2 Update `google-geocoding` spec in `openspec/changes/google-geocoding-migration/specs/google-geocoding/spec.md`: relax "GeocodePayloadJSON column removed" scenario to "column retained, always set to empty string"

## 3. Backend — Self-Heal Missing Place IDs

- [x] 3.1 In `Refresh()` geocode path (`providers.go`), ensure geocode is always called when `RefreshGeocode` domain is requested (cache prevents duplicate API calls for already-healed apartments)
- [x] 3.2 Verify `geocode()` cache key uses address as key so cache hits work across refresh cycles (no code change expected — verification only)
- [x] 3.3 Verify `geocode()` returns cached result for already-geocoded apartments (Place ID included in cached `GeocodeResult`)

## 4. Backend Tests

- [x] 4.1 Add test in `server_test.go`: create apartment with address, verify `googlePlaceId` appears in response after refresh
- [x] 4.2 Add test in `server_test.go`: verify `GeocodePayloadJSON` is empty string after geocode refresh (not dropped, just empty)
- [x] 4.3 Update `server_test.go` `TestAddressAndCommuteChangesInvalidateTargetedCaches`: relax `GeocodePayloadJSON` assertion from `!= ""` to confirming it stays empty or exists (column retained but empty)

## 5. Validation

- [x] 5.1 `go build ./...` — no compile errors
- [x] 5.2 `go vet ./...` — no warnings
- [x] 5.3 `gofmt -l .` — no unformatted files
- [x] 5.4 `go test ./...` — all tests pass
- [x] 5.5 `tsc --noEmit` — no type errors
- [x] 5.6 `biome check` — no lint errors
- [x] 5.7 `openspec validate --all` — all specs pass
- [x] 5.8 Manual: create apartment → verify `googlePlaceId` populated in API response → verify Maps link opens to Place ID
- [x] 5.9 Manual: take existing pre-migration apartment → refresh geocode → verify `googlePlaceId` backfilled
