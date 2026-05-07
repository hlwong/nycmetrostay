## Why

The CompareSheet and ApartmentDetailsDialog show nearly identical information with no delta comparison — users cannot distinguish the comparison view from the detail view. The "Map linked" badge appears in both dialogs with no explanation. Workflow status badges in dialogs lack colors despite the shared `getStatusBadgeVariant` utility. Unused data fields (tags, review ratings, freshness) exist in the Apartment type but are never rendered.

## What Changes

- Implement delta comparison highlighting in CompareSheet: best value in green, best score in bold, distinguishing amenities highlighted.
- Make CompareSheet layout visually distinct from ApartmentDetailsDialog.
- Remove "Map linked" badge from both dialogs.
- Apply `getStatusBadgeVariant()` (from `fix-header-polish`) to badges in CompareSheet, ApartmentDetailsDialog, and the DataTable status column.
- Fix score display in CompareSheet and ApartmentDetailsDialog to use `finalDecisionScore`.
- Surface unused data fields in ApartmentDetailsDialog: `positiveTags`, `warningTags`, post-tour review ratings, listing source info, and data freshness.

## Capabilities

### New Capabilities

None — this change implements already-specified behavior in `apartment-comparison-workbench`.

### Modified Capabilities

- `apartment-comparison-workbench`: Comparison view SHALL highlight deltas between apartments. The detail dialog SHALL display tags, review ratings, and data freshness indicators when present.

## Impact

- `frontend-v2/src/components/workspace/CompareSheet.tsx` — delta highlighting, distinct layout, remove Map linked, apply status colors, fix score.
- `frontend-v2/src/components/workspace/ApartmentDetailsDialog.tsx` — remove Map linked, fix score, apply status colors, surface tags/ratings/freshness.
- `frontend-v2/src/components/apartment-data-table.tsx` — apply getStatusBadgeVariant to status column (1 line).
- `frontend-v2/src/lib/status-utils.ts` — imported from Ch 3a (must already exist).
