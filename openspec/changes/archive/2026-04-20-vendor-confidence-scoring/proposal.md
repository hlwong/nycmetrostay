## Why

The current `confidence()` function ignores the vendor provider field. When RentCast enrichment fails and all apartment facts come from manual entry, confidence remains High as long as commute/subway/POI routing succeeded. This creates a misleading signal — an apartment with no verified listing data (manual entry only) gets the same confidence as one enriched from a live API, even though the underlying factual accuracy is significantly different.

## What Changes

- Add vendor provider tracking to `confidence()` — if RentCast fails and vendor data came from manual entry, treat it as fallback
- Update spec requirements to clarify that "major scoring inputs" includes both location-based signals AND enrichment source reliability
- Document the distinction between confidence (data reliability) and score accuracy (band calculations still work regardless of source)

## Capabilities

### Modified Capabilities
- `confidence-tracking`: Add vendor provider as a fourth major input for confidence calculation. Vendor with empty Provider = fallback; non-empty Provider = verified enrichment.

## Impact

- `backend/internal/scoring/scoring.go`: Modify `usedFallback()` to also check `vendor.Provider`
- `openspec/specs/confidence-tracking/spec.md`: Update requirements to include vendor as a major input
- No API contract changes — only affects the Confidence field on apartment objects
- Behavioral change: apartments with manual-only enrichment will show Medium confidence instead of High (if location data is good)
