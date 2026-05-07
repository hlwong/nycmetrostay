## 1. Fix Best Score field in header (M26, M43)

- [ ] 1.1 In `section-cards.tsx`, change the "Best Score" computation from `Math.max(...apartments.map(a => a.searchFitScore))` to use `a.finalDecisionScore`.
- [ ] 1.2 Verify displayed score matches computed `max(finalDecisionScore)` in the running app.

## 2. Create workflow status badge utility (M27)

- [ ] 2.1 Create `frontend-v2/src/lib/status-utils.ts` with `getStatusBadgeVariant(status: WorkflowStatus): string` mapping: new→gray, maybe→yellow, toured→blue, shortlist→green, rejected→red.
- [ ] 2.2 Export from a barrel import or use direct import path.

## 3. SectionCards header restructure (M1, M6, M23, M38, N1)

- [ ] 3.1 Remove non-actionable badges ("Live", "Match") from read-only metric groups. Keep labels.
- [ ] 3.2 "Scan" and "Focus": if they have real click handlers, render as `<Button variant="outline">`. If they have no handler, remove them.
- [ ] 3.3 Ensure read-only metrics have no `cursor: pointer` or hover effects.
- [ ] 3.4 Remove CSS hover transitions (opacity/scale) from non-actionable badges. Only badges with actual click handlers should have hover transitions.
- [ ] 3.5 Add consistent spacing between metric groups.
- [ ] 3.6 Ensure action buttons are visually distinct from read-only metric text.

## 4. Dedicated compare board navigation (M3)

- [ ] 4.1 Add a "Compare (N)" button to the section-cards header row.
- [ ] 4.2 When clicked, open CompareSheet with the current compare set.
- [ ] 4.3 Disable when compare set is empty.
- [ ] 4.4 Ensure the DataTable's "Compare checked" button continues to work.

## 5. Baseline tests — section-cards

- [ ] 5.1 Create `frontend-v2/src/components/section-cards.test.tsx`.
- [ ] 5.2 Baseline: renders Listings count with correct value.
- [ ] 5.3 Baseline: renders Median Rent with correct currency format.
- [ ] 5.4 Baseline: renders Best Score with correct value using finalDecisionScore.
- [ ] 5.5 Baseline: renders Selected apartment name or "—" when none selected.
- [ ] 5.6 Baseline: renders Workspace Status mode text.
- [ ] 5.7 Baseline: zero apartments → Listings=0, Median Rent=$0, Best Score=0.
- [ ] 5.8 Baseline: badges that are non-interactive do NOT have cursor:pointer.

## 6. Fix-specific tests

- [ ] 6.1 Test Best Score uses finalDecisionScore, not searchFitScore.
- [ ] 6.2 Test `getStatusBadgeVariant` returns correct variant for each workflow status.
- [ ] 6.3 Test non-actionable badges have no hover transitions.
- [ ] 6.4 Test "Compare (N)" button renders with count, disabled when empty.
- [ ] 6.5 Test "Compare (N)" click opens CompareSheet.

## 7. Verification

- [ ] 7.1 Run `cd frontend-v2 && npx vitest run` — all tests pass.
- [ ] 7.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 7.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 7.4 QA: Verify Best Score correct, status badges colored, header not cluttered, compare button works.
