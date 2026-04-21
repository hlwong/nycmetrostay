# vendor-confidence Specification

## Purpose
TBD - created by archiving change vendor-confidence-scoring. Update Purpose after archive.
## Requirements
### Requirement: Confidence shall include vendor provider reliability as a major input
The application SHALL track whether the vendor enrichment result came from a verified API source or manual entry by inspecting the `Provider` field in `VendorResult`.

High confidence SHALL be returned only when all four major inputs (commute, subway, grocery/pharmacy, and vendor) have non-zero/verified values AND each has a route-based or API-sourced Provider string. An empty Provider on any input indicates fallback (manual entry for vendor, haversine for location).

Medium confidence SHALL be returned when data exists for at least 2 of the major inputs but one or more use an empty/missing Provider (fallback), including vendor enrichment from manual entry instead of RentCast API.

Low confidence SHALL mean fewer than 2 major inputs have non-zero values, regardless of provider status.

#### Scenario: Manual-only apartment with good location data gets Medium confidence
- **WHEN** commute, subway, and grocery/pharmacy all have route-based providers AND non-zero values, but vendor.Provider is empty (no RentCast enrichment)
- **THEN** the system returns `Medium` confidence (not High)

#### Scenario: Apartment enriched from RentCast with good location data gets High confidence
- **WHEN** commute, subway, grocery/pharmacy have route-based providers AND non-zero values, and vendor.Provider = "rentcast"
- **THEN** the system returns `High` confidence

