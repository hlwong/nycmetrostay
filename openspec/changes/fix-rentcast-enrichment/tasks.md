## 1. Backend: Address Normalization

- [x] 1.1 Add `normalizeRentCastAddress(address string) string` helper to `providers.go` that strips `#...` suffix only (preserves existing city/state/zip as-is)
- [x] 1.2 Write unit tests for normalization: with unit, without unit, multi-char unit, already-clean, edge cases
- [x] 1.3 Use normalized address in `fetchRentCast` (and new `fetchRentEstimate`) instead of raw address

## 2. Backend: VendorResult Model Extension

- [x] 2.1 Add `RentRangeLow`, `RentRangeHigh`, `YearBuilt`, `LastSalePrice`, `FeaturesJSON` fields to `VendorResult` struct in `models.go`
- [x] 2.2 Update any mock/test `VendorResult` literals to include new fields (zero values acceptable)
- [x] 2.3 Run `go vet` and `go test ./...` to verify no compilation errors from struct change

## 3. Backend: Property Records Enrichment (Extended)

- [x] 3.1 Extend `fetchRentCast` to also extract `yearBuilt`, `lastSalePrice`, `propertyType`, `features` from the Property Records response
- [x] 3.2 Marshal `features` object to JSON string for `FeaturesJSON` field
- [x] 3.3 Store extracted `propertyType` in local variable for passing to Rent Estimate call
- [x] 3.4 Write unit test for successful property records response with all new fields
- [x] 3.5 Write unit test for property records response missing optional fields (yearBuilt, features, etc.)

## 4. Backend: Rent Estimate Endpoint

- [x] 4.1 Add `fetchRentEstimate(ctx, address, propertyType string, bedrooms, bathrooms, squareFootage float64)` to `providers.go`
- [x] 4.2 Use existing `rentCastBaseURL` with path `/v1/avm/rent/long-term` (same base as Property Records)
- [x] 4.3 Call Rent Estimate sequentially after successful property records lookup in `Refresh`
- [x] 4.4 Extract `rent`, `rentRangeLow`, `rentRangeHigh` from response into `VendorResult`
- [x] 4.5 Skip optional property attribute params when values are zero
- [x] 4.6 Write unit test: successful rent estimate with attributes
- [x] 4.7 Write unit test: rent estimate returns 404 (partial success — property data preserved)
- [x] 4.8 Write unit test: rent estimate called without property attributes when zero

## 5. Backend: Refresh Flow Integration

- [x] 5.1 Update `Refresh` vendor domain logic: Property Records failure = failed domain; Rent Estimate failure = partial success (no failed domain)
- [x] 5.2 Ensure `vendorPayloadJSON` contains combined result (property + rent estimate data)
- [x] 5.3 Add Prometheus counter `rentcast_api_calls_total` with `endpoint` label (`"properties"` or `"avm"`) for cumulative call tracking
- [x] 5.4 Run `go test ./... -count=1` to verify refresh flow

## 6. Frontend: Type Updates

- [x] 6.1 Add `rentRangeLow`, `rentRangeHigh`, `yearBuilt`, `lastSalePrice`, `featuresJson` to the `VendorResult` interface in `src/types/index.ts`
- [x] 6.2 Update mock apartment data in `src/data/mock-apartments.ts` with example vendor data (at least one mock with full enrichment)
- [x] 6.3 Update MSW handlers in `src/mocks/handlers.ts` to include vendor suggestion in apartment responses
- [x] 6.4 Run `tsc --noEmit` to verify type compatibility

## 7. Frontend: VendorDataCard Component

- [x] 7.1 Create `src/components/VendorDataCard.tsx` — receives `vendor: VendorResult` prop
- [x] 7.2 Implement rent display with range: primary value formatted as USD, range as secondary text
- [x] 7.3 Implement property stats grid: beds, baths, square footage, year built, last sale price
- [x] 7.4 Implement features section: parse `featuresJson`, render key features with labels (floorCount, garage, pool, cooling, etc.)
- [x] 7.5 Implement year built display from `VendorResult.yearBuilt` field (separate from features JSON)
- [x] 7.6 Implement source attribution ("Powered by RentCast") in muted styling
- [x] 7.7 Add unit tests for VendorDataCard: full data, partial data (no rent), empty features, malformed JSON, null input

## 8. Frontend: Integration into Apartment Detail

- [x] 8.1 Find the apartment detail/sidebar component and add conditional `VendorDataCard` when `vendorSuggestion` is non-null
- [x] 8.2 Position the card among existing SectionCards (e.g., after location cards)
- [x] 8.3 Run Biome lint + format: `npx @biomejs/biome check --write src/`
- [x] 8.4 Run `tsc --noEmit` and `npx vitest run` to verify all tests pass

## 9. QA Validation

- [ ] 9.1 Start backend with `RENTCAST_ENRICHMENT_ENABLED=true` and valid API key
- [ ] 9.2 Add an apartment with a RentCast-covered address (no unit number, e.g. "400 West 113th Street, New York, NY")
- [ ] 9.3 Trigger vendor refresh and verify rent, beds, baths, sqft, yearBuilt, features populate
- [ ] 9.4 Verify vendor data card renders in apartment detail with rent + stats + features
- [ ] 9.5 Verify apartment with unit number address ("400 West 113th Street #710") normalizes correctly and enriches
- [ ] 9.6 Verify apartment not in RentCast DB shows vendor as unavailable gracefully
- [ ] 9.7 Verify cached vendor data is served on re-refresh without new API calls
- [ ] 9.8 Verify old cached vendor payloads (without new fields) deserialize correctly without errors
