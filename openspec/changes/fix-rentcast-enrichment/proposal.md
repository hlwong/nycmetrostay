## Why

RentCast API integration is wired end-to-end but produces zero usable enrichment: the `rent` field always returns 0 (wrong endpoint), unit numbers in addresses cause 404s, and the vendor data is invisible to users. The API docs reveal the Property Records and Rent Estimate endpoints serve different data — we need both, plus the Property Records response contains valuable property features (elevator, laundry, dishwasher, doorman, yearBuilt) that we should capture.

## What Changes

- **Backend**: Call `/v1/avm/rent/long-term` (Rent Estimate) in addition to `/v1/properties` (Property Records) to populate actual rent estimates with range bounds
- **Backend**: Strip unit number suffixes (`#710`, `#6A`) from addresses before querying RentCast to avoid 404s
- **Backend**: Extract property features from Property Records response — `yearBuilt`, `elevator`, `laundry` (in-unit vs. building), `doorman`, `dishwasher`, `lastSalePrice`
- **Backend**: Extract `rentRangeLow`/`rentRangeHigh` from Rent Estimate for confidence range display
- **Frontend**: Build a vendor data section that renders `vendorSuggestion` fields — rent estimate (with range), beds/baths/sqft, property features, listing status
- **Model**: Extend `VendorResult` with `yearBuilt`, `rentRangeLow`, `rentRangeHigh`, `lastSalePrice` fields
- **Model**: Map Property Records `features` object fields to existing `Elevator`, `Laundry`, `Doorman`, `Dishwasher` enum fields

## Capabilities

### New Capabilities
- `rentcast-enrichment`: Backend enrichment logic — correct RentCast endpoint usage (Property Records + Rent Estimate), address normalization (unit stripping), and rich property data extraction
- `vendor-data-display`: Frontend display of vendor-enriched property data including rent estimate, property features, and listing status

### Modified Capabilities
- `vendor-confidence`: Vendor confidence gating logic remains correct but the `Provider` field check now reflects actual RentCast data arriving (previously it was always empty because rent always failed or was 0). No requirement change needed — existing spec already handles the case correctly.

## Impact

- **Backend**: `providers.go` — `fetchRentCast` replaced with multi-endpoint enrichment; new address normalization helper
- **Backend**: `models.go` / `store.go` — `VendorResult` struct extended; DB migration for new columns
- **Frontend**: New vendor data component; integration into apartment detail view
- **API**: `vendorSuggestion` response shape grows with new fields (backward-compatible additions)
- **Rate limits**: Each enrichment now costs up to 2 RentCast API calls (1 Property Records + 1 Rent Estimate) instead of 1. Developer plan (50 calls/mo) covers 25 apartments.
