## 1. Fix Best Score in dialogs (M26, M43)

- [ ] 1.1 In `ApartmentDetailsDialog.tsx`, change the score badge from `searchFitScore` to `finalDecisionScore`.
- [ ] 1.2 In `CompareSheet.tsx`, change score display from `searchFitScore` to `finalDecisionScore`.

## 2. Apply status badge colors to dialogs + DataTable (M27)

- [ ] 2.1 In `ApartmentDetailsDialog.tsx`, apply `getStatusBadgeVariant` to workflow status badge.
- [ ] 2.2 In `CompareSheet.tsx`, apply `getStatusBadgeVariant` to workflow status badges.
- [ ] 2.3 In `apartment-data-table.tsx`, apply `getStatusBadgeVariant` to status column.
- [ ] 2.4 Import `getStatusBadgeVariant` from `@/lib/status-utils` (must exist from Ch 3a).

## 3. CompareSheet delta comparison (M2, M25, M32)

- [ ] 3.1 Highlight the apartment with the lowest rent in green text/border.
- [ ] 3.2 Display the best score in bold.
- [ ] 3.3 Render shared amenities in subdued style; unique amenities with highlight indicator.
- [ ] 3.4 Make CompareSheet layout visually distinct from DetailsDialog (different card layout or information density).

## 4. Remove "Map linked" badge (m2)

- [ ] 4.1 Remove "Map linked" badge from `ApartmentDetailsDialog.tsx`.
- [ ] 4.2 Remove "Map linked" badge from `CompareSheet.tsx`.

## 5. Surface unused data fields in detail dialog (m17, M31)

- [ ] 5.1 In `ApartmentDetailsDialog.tsx` view mode, add a read-only section for `positiveTags` (green badges) and `warningTags` (amber badges) if present.
- [ ] 5.2 Add a read-only section for review ratings when post-tour data exists. Show as labeled numeric values.
- [ ] 5.3 Add a read-only section for listing source info (`sourceName`, `sourceListingId`) if present.
- [ ] 5.4 Add a data freshness section: render amber "Data may be stale" badge when `displayContextStale` is true, or show the most recent refresh timestamp.

## 6. Update existing tests — CompareSheet

- [ ] 6.1 Update `CompareSheet.test.tsx`: test delta highlighting (green rent, bold score).
- [ ] 6.2 Test "Selected" / "Alternative 1" / "Alternative 2" rank labels.
- [ ] 6.3 Test unique amenities are visually distinguished.
- [ ] 6.4 Test status badges use correct colors per `getStatusBadgeVariant`.

## 7. Update existing tests — ApartmentDetailsDialog

- [ ] 7.1 Update `ApartmentDetailsDialog.test.tsx`: test "Map linked" badge is absent.
- [ ] 7.2 Test score badge uses `finalDecisionScore`.
- [ ] 7.3 Test status badge uses correct color variant.
- [ ] 7.4 Test transit info with correct formatting.
- [ ] 7.5 Test positiveTags render as badges when present.
- [ ] 7.6 Test warningTags render as badges when present.
- [ ] 7.7 Test review ratings show when present.
- [ ] 7.8 Test freshness indicator shows when displayContextStale is true.

## 8. Verification

- [ ] 8.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 8.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 8.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 8.4 QA: Verify compare deltas visible, Map linked absent, status colors applied, unused fields surfaced.
