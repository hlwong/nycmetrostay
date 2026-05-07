## 1. Fix Best Score field (M26, M43)

- [ ] 1.1 In `section-cards.tsx`, change the "Best Score" computation from `Math.max(...apartments.map(a => a.searchFitScore))` to use `a.finalDecisionScore`.
- [ ] 1.2 In `ApartmentDetailsDialog.tsx`, change the score badge from `searchFitScore` to `finalDecisionScore`.
- [ ] 1.3 In `CompareSheet.tsx`, change score display from `searchFitScore` to `finalDecisionScore`.
- [ ] 1.4 Verify displayed score values match computed `finalDecisionScore` in the running app.

## 2. Workflow status badge colors (M27)

- [ ] 2.1 Create a `getStatusBadgeVariant(status: WorkflowStatus): string` utility that maps: new→gray, maybe→yellow, toured→blue, shortlist→green, rejected→red.
- [ ] 2.2 Apply in `ApartmentDetailsDialog.tsx` — status badge uses the mapped variant.
- [ ] 2.3 Apply in `CompareSheet.tsx` — status badge uses the mapped variant.
- [ ] 2.4 Apply in `apartment-data-table.tsx` — status column uses the mapped variant.

## 3. SectionCards header restructure (M1, M6, M23, M38)

- [ ] 3.1 Remove non-actionable badges ("Live", "Match") from read-only metric groups. Keep labels.
- [ ] 3.2 "Scan" and "Focus": if they have real click handlers, render as `<Button variant="outline">`. If they have no handler, remove them.
- [ ] 3.3 Ensure read-only metrics have no `cursor: pointer` or hover effects.
- [ ] 3.4 Remove CSS hover transitions (opacity/scale) from non-actionable badges. Only badges with actual click handlers should have hover transitions.
- [ ] 3.5 Add consistent spacing between metric groups.
- [ ] 3.6 Ensure action buttons are visually distinct from read-only metric text.

## 4. CompareSheet delta comparison (M2, M25, M32)

- [ ] 4.1 Highlight the apartment with the lowest rent in green text/border.
- [ ] 4.2 Display the best score in bold.
- [ ] 4.3 Render shared amenities in subdued style; unique amenities with highlight indicator.
- [ ] 4.4 Make CompareSheet layout visually distinct from DetailsDialog (different card layout or information density).

## 5. Remove "Map linked" badge (m2)

- [ ] 5.1 Remove "Map linked" badge from `ApartmentDetailsDialog.tsx`.
- [ ] 5.2 Remove "Map linked" badge from `CompareSheet.tsx`.

## 6. Dedicated compare board navigation (M3)

- [ ] 6.1 Add a "Compare (N)" button to the section-cards header row.
- [ ] 6.2 When clicked, open CompareSheet with the current compare set.
- [ ] 6.3 Disable when compare set is empty.
- [ ] 6.4 Ensure the DataTable's "Compare checked" button continues to work.

## 7. Baseline tests — section-cards

- [ ] 7.1 Create `frontend-v2/src/components/section-cards.test.tsx`.
- [ ] 7.2 Baseline: renders Listings count with correct value.
- [ ] 7.3 Baseline: renders Median Rent with correct currency format.
- [ ] 7.4 Baseline: renders Best Score with correct value using finalDecisionScore.
- [ ] 7.5 Baseline: renders Selected apartment name or "—" when none selected.
- [ ] 7.6 Baseline: renders Workspace Status mode text.
- [ ] 7.7 Baseline: zero apartments → Listings=0, Median Rent=$0, Best Score=0.
- [ ] 7.8 Baseline: badges that are non-interactive do NOT have cursor:pointer.

## 8. Update existing tests — CompareSheet

- [ ] 8.1 Update `CompareSheet.test.tsx`: test delta highlighting (green rent, bold score).
- [ ] 8.2 Test "Selected" / "Alternative 1" / "Alternative 2" rank labels.
- [ ] 8.3 Test unique amenities are visually distinguished.
- [ ] 8.4 Test status badges use correct colors per the utility function.

## 9. Update existing tests — ApartmentDetailsDialog

- [ ] 9.1 Update `ApartmentDetailsDialog.test.tsx`: test "Map linked" badge is absent.
- [ ] 9.2 Test score badge uses `finalDecisionScore`.
- [ ] 9.3 Test status badge uses correct color variant.
- [ ] 9.4 Test transit info with correct formatting.

## 10. Surface unused data fields in detail dialog (m17, M31)

- [ ] 10.1 In `ApartmentDetailsDialog.tsx` view mode, add a read-only section for `positiveTags` (displayed as green badges) and `warningTags` (displayed as amber badges) if present.
- [ ] 10.2 Add a read-only section for review ratings (`layoutSpaceRating`, `buildingCommonRating`, `streetNoiseRating`, `valueAfterSeeingRating`) when post-tour data exists. Show as labeled numeric values with description.
- [ ] 10.3 Add a read-only section for listing source info (`sourceName`, `sourceListingId`) if present.
- [ ] 10.4 Add a data freshness section showing `displayContextStale` flag: render an amber "Data may be stale" badge when true, or show the most recent refresh timestamp.
- [ ] 10.5 Add tests in `ApartmentDetailsDialog.test.tsx`: test positiveTags render as badges, warningTags render as badges, review ratings show when present, freshness indicator shows when displayContextStale is true.

## 11. Verification

- [ ] 10.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 10.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 10.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 10.4 QA: Verify Best Score correct, status badges colored, compare deltas visible, header not cluttered.
