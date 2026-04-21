## Context

The `confidence()` function in `scoring.go` currently checks three major inputs: commute, subway, and POI (grocery/pharmacy). Each has a `Provider` field that indicates whether the result came from route-based APIs or haversine fallback. The vendor provider (`VendorResult.Provider`) is not checked at all.

When RentCast enrichment fails and apartment facts are entered manually, confidence remains High as long as location routing succeeded. This misrepresents data reliability — an apartment with no verified listing data has different factual accuracy than one enriched from a live API, even if commute/subway/POI routing worked perfectly.

## Goals / Non-Goals

**Goals:**
- Add vendor provider check to `usedFallback()` function
- If RentCast fails (empty Provider), downgrade confidence from High to Medium even when location data is perfect
- Update spec to clarify that "major inputs" includes both location signals AND enrichment source reliability

**Non-Goals:**
- Changing score calculations or band thresholds — vendor affects confidence only, not the actual Search Fit Score
- Adding new API endpoints or changing existing refresh behavior
- Spec-level changes to Apartment Spec Fit calculation (vendor data quality doesn't change how bands work)

## Decisions

1. **Vendor as a fourth check in `usedFallback()`**
   - Decision: Add `if vendor.Provider == "" { return true }` alongside the existing commute/subway/POI checks
   - Rationale: Consistent with existing pattern; RentCast sets Provider to "rentcast" on success, empty string on failure/manual entry
   - Alternative considered: Adding vendor as a separate confidence bucket. Rejected — too complex for marginal benefit

2. **Vendor downgrades High → Medium only (not Low)**
   - Decision: If all 3 location inputs are perfect but vendor is missing/fallback, return Medium (not High)
   - Rationale: Location data determines score accuracy; vendor data determines factual reliability. Both matter for confidence, but location is primary
   - Alternative considered: Making vendor equal-weight with location inputs. Rejected — would require changing the majorAvailable threshold logic which could break existing behavior

3. **No change to Low/Medium thresholds**
   - Decision: Keep `majorAvailable < 2 → Low` and `>= 2 with fallback → Medium` unchanged
   - Rationale: Vendor is supplementary. If location data itself is sparse (< 2 available), vendor status doesn't matter — Low already applies

## Risks / Trade-offs

- **[Risk]** Existing apartments saved with High confidence will show Medium after this change (on next scoring pass)
  **Mitigation**: This is the intended behavior — it corrects a misrepresentation. Users who previously saw High for manual-entry apartments now get accurate Medium. No data loss.

- **[Risk]** Apartments where RentCast returns partial data (e.g., rent only, no beds/baths) still show Provider = "rentcast" → confidence stays High
  **Mitigation**: This is correct — RentCast did provide some verified data. Partial enrichment from a real API is better than manual entry even if incomplete.

- **[Risk]** Edge case: What if vendor result has empty Provider but non-empty data (manual override)?
  **Mitigation**: The `VendorResult` struct always sets Provider = "rentcast" when deserializing from the payload blob. Empty Provider only occurs when no enrichment was attempted (no payload string). Manual entry doesn't create a VendorPayloadJSON, so Provider stays empty — correctly treated as fallback.

## Migration Plan

1. Update `usedFallback()` in scoring.go to check vendor.Provider
2. Add unit test: "manual-only apartment with good location data → Medium confidence"
3. Run full test suite to verify no regressions
4. On next refresh/scoring pass, all apartments will re-evaluate confidence with the new logic

## Open Questions

- Should we add a visual indicator (e.g., tooltip) explaining why an apartment has Medium vs High confidence? Currently the confidence pill just shows "Medium confidence" without context.
- Is there value in tracking *which* inputs used fallback for debugging/audit purposes? Could store this as metadata on the Confidence field.
