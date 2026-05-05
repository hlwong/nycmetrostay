# vendor-confidence Specification

## Purpose

Add vendor enrichment reliability as a signal in the top-level
apartment confidence state.

**Design note:** Vendor is treated as a *quality gate*, not an availability
dimension. It downgrades High→Medium when `vendor.Provider` is empty but does
not factor into the `< 2` threshold used to determine Low confidence — that
threshold counts only the three location-based inputs (commute, subway,
grocery/pharmacy). This keeps Low tied to whether there's enough routing data
for a meaningful score, while vendor gates High based on factual verification.

When vendor enrichment is disabled by policy (the `vendor` refresh domain is
toggled off), cached vendor data from previous fetches continues to serve.
An empty `vendor.Provider` can mean: (1) manual apartment entry with no
enrichment, or (2) vendor enrichment is disabled AND no cached data exists.
Both cases correctly result in Medium confidence.

## Requirements

### Requirement: Vendor provider reliability in confidence

The application SHALL track whether the vendor enrichment result came from a
verified API source or manual entry by inspecting the `Provider` field in
`VendorResult`.

High confidence SHALL be returned only when all three location inputs (commute,
subway, grocery/pharmacy) have non-zero values with route-based Provider strings
AND vendor.Provider is non-empty (verified API enrichment). An empty
vendor.Provider indicates manual entry and downgrades confidence from High to
Medium. An empty Provider on any location input also indicates fallback.

Medium confidence SHALL be returned when data exists for at least 2 of the 3
location inputs but one or more use an empty/missing Provider (fallback), OR
when vendor enrichment is missing/fallback even if all three location inputs are
route-based and non-zero.

Low confidence SHALL mean fewer than 2 of the 3 location inputs have non-zero
values, regardless of provider status or vendor data.

#### Scenario: Manual-only apartment gets Medium confidence

- **WHEN** commute, subway, and grocery/pharmacy all have route-based providers
  AND non-zero values, but vendor.Provider is empty (no RentCast enrichment —
  either manual entry or vendor enrichment disabled by policy)
- **THEN** the system returns `Medium` confidence (not High)

#### Scenario: RentCast-enriched apartment gets High confidence

- **WHEN** commute, subway, grocery/pharmacy have route-based providers AND
  non-zero values, and vendor.Provider = "rentcast"
- **THEN** the system returns `High` confidence
