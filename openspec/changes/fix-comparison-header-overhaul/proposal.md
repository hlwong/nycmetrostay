## Why

The header section cards show confusing badges styled like buttons, the "Best Score" metric uses `searchFitScore` instead of `finalDecisionScore` (showing wrong values), the CompareSheet and ApartmentDetailsDialog show nearly identical information with no delta comparison, workflow status badges lack color despite being specified in the workbench spec, and there is no dedicated compare board navigation — users must discover the CompareSheet through a button buried inside the DataTable overlay.

## What Changes

- Restructure header `<SectionCards>`: group metrics into clear read-only vs actionable sections, replace meaningless badges ("Live", "Match", "Scan", "Focus") with either actionable buttons or remove them.
- Fix "Best Score" to use `finalDecisionScore` (not `searchFitScore`) across header, CompareSheet, and ApartmentDetailsDialog.
- Implement workflow status badge colors per the existing spec: new=gray, maybe=yellow, toured=blue, shortlist=green, rejected=red.
- Add delta comparison highlighting to CompareSheet: highlight best value in green, best score in bold, show distinguishing amenities/features per apartment.
- Make CompareSheet visually distinct from ApartmentDetailsDialog (different card layout, different information density).
- Surface unused data fields in ApartmentDetailsDialog: `positiveTags`, `warningTags`, post-tour review ratings, listing source info, and data freshness indicators.
- Add a persistent "Compare" navigation button accessible from the header or sidebar (not buried inside DataTable).

## Capabilities

### New Capabilities

None — this change fixes bugs and implements already-specified behavior within `apartment-comparison-workbench`.

### Modified Capabilities

- `apartment-comparison-workbench`: Comparison view SHALL highlight deltas between compared apartments (best value, best score, distinguishing features). Workflow status badges SHALL render with distinct colors per status. The header "Best Score" metric SHALL display `finalDecisionScore`.

## Impact

- `frontend-v2/src/components/section-cards.tsx` — restructure header layout, fix score field, remove non-actionable badges.
- `frontend-v2/src/components/workspace/CompareSheet.tsx` — delta highlighting, distinct layout from DetailsDialog.
- `frontend-v2/src/components/workspace/ApartmentDetailsDialog.tsx` — remove "Map linked" badge, fix score field, color status badges, surface unused fields (tags, ratings, freshness).
- `frontend-v2/src/App.tsx` — add dedicated compare navigation button.
