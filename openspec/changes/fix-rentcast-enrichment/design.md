## Context

The backend's `fetchRentCast()` currently calls only RentCast's Property Records endpoint (`/v1/properties`) and incorrectly reads a `rent` field that doesn't exist in that response. The Rent Estimate endpoint (`/v1/avm/rent/long-term`) provides actual rent estimates but is never called. Additionally, addresses with unit numbers (`#710`, `#6A`) cause 404s because the API expects `Street, City, State, Zip` format. On the frontend, `vendorSuggestion` is populated and persisted but no component renders it — users never see enrichment results.

RentCast API schema (cached at `docs/rentcast-openapi.json`):

- **Property Records** (`GET /v1/properties`): `id`, `formattedAddress`, `bedrooms`, `bathrooms`, `squareFootage`, `lotSize`, `yearBuilt`, `lastSalePrice`, `lastSaleDate`, `propertyType`, `features` (cooling, fireplace, garage, pool, floorCount, unitCount, viewType, etc.), `propertyTaxes`, `owner`, `history`
- **Rent Estimate** (`GET /v1/avm/rent/long-term`): `rent`, `rentRangeLow`, `rentRangeHigh`, `comparables[]`

## Goals / Non-Goals

**Goals:**

- Call Rent Estimate endpoint to populate actual `rent` with range bounds
- Strip unit number suffixes from addresses before querying RentCast
- Extract `yearBuilt`, `lastSalePrice`, and raw `features` object from Property Records
- Display vendor enrichment data in the frontend UI
- Keep existing `vendorPayloadJSON` caching mechanism for persisted data

**Non-Goals:**

- Calling Rental Listings endpoint (separate from enrichment; requires listing-level data model)
- Market statistics or comparable property display
- Auto-mapping `features` fields to existing Elevator/Laundry/Doorman/Dishwasher enums (RentCast `features` has different field set — no direct mapping)
- Changing the confidence scoring formula (already handles vendor correctly)

## Decisions

### 1. Sequential API calls: Property Records → Rent Estimate

**Choice**: Call Property Records first, then pass its `propertyType`, `bedrooms`, `bathrooms`, `squareFootage` to Rent Estimate for higher-quality comps.

**Alternatives considered**:

- A: Parallel calls → Faster but lower-quality rent estimates; Rent Estimate gets no property attributes
- B: Rent Estimate only → Loses beds/baths/sqft/yearBuilt/features; less data overall

**Rationale**: The 1-2 second sequential penalty is acceptable for a manual refresh action. Better comp quality from passing property attributes outweighs latency.

### 2. Address normalization: strip unit suffix before query

**Choice**: Strip everything after and including `#` from the address before querying. Do not append or modify the state/city portion — let RentCast resolve from the existing address components.

**Implementation**: Helper function `normalizeRentCastAddress(address)` that:

```
"400 West 113th Street #710"  → "400 West 113th Street"
"92 E 7th St, New York, NY"   → "92 E 7th St, New York, NY" (already clean)
"620 West 153rd Street #6A"   → "620 West 153rd Street"
"72-01 Queens Boulevard #220" → "72-01 Queens Boulevard"
```

**Rationale**: Simple string split on `#`. The normalized address preserves existing city/state/zip if present. RentCast can resolve partial addresses.

### 3. VendorResult model extension

**Choice**: Add `rentRangeLow`, `rentRangeHigh`, `yearBuilt`, `lastSalePrice`, `featuresJSON` to `VendorResult` struct and persist via `vendorPayloadJSON`.

**No DB migration needed**: `vendorPayloadJSON` stores the full JSON blob (already backed by `mustJSON(result)`). The struct extension adds fields that serialize/deserialize naturally. No new columns required.

**Fields added**:

```go
RentRangeLow  float64 `json:"rentRangeLow"`
RentRangeHigh float64 `json:"rentRangeHigh"`
YearBuilt     float64 `json:"yearBuilt"`
LastSalePrice float64 `json:"lastSalePrice"`
FeaturesJSON  string  `json:"featuresJson"`
```

### 4. Frontend component: VendorDataCard

**Choice**: A dedicated card component rendered in the apartment detail view, conditionally shown when `vendorSuggestion` is non-null.

**Layout**: Grid of stat rows — rent (with range), beds/baths/sqft, year built, last sale price, features list. Badge for listing status.

**UI framework**: shadcn Card + table-like stat layout, following existing SectionCards pattern.

### 5. Features JSON storage

**Choice**: Store the raw `features` object as a JSON string in `featuresJSON`. Parse in the frontend for display.

**Rationale**: The `features` object from Property Records has ~20 fields (cooling, fireplace, garage, pool, floorCount, etc.) that don't map 1:1 to our typed enums. A raw JSON field is flexible and avoids adding 20 columns. The frontend can selectively render key features.

## Risks / Trade-offs

| Risk                                                                                                      | Mitigation                                                                                                                                                                                    |
| --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Rent Estimate 404s for addresses not in database                                                          | Graceful degradation — if Property Records succeeds but Rent Estimate fails, still return property data with rent left at 0. Mark in `failedDomains` only if both calls fail.                 |
| 2x API calls per enrichment doubles rate limit consumption                                                | Developer plan (50 calls/mo) → 25 apartments with full enrichment. Acceptable for v1. Add Prometheus counter `rentcast_api_calls_total` (with `endpoint` label) for cumulative call tracking. |
| Features JSON could grow large                                                                            | Property Records response is ~2KB for features — fits easily in SQLite TEXT column via `vendorPayloadJSON`.                                                                                   |
| Address normalization may not cover all edge cases (e.g., addresses where `#` is part of the street name) | Accept as edge case. Normalization only affects RentCast query — original address preserved.                                                                                                  |

## Open Questions

- Should we cache Rent Estimate results separately from Property Records? (Current answer: no — combine into one `vendorPayloadJSON` blob)
