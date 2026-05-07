## 1. Extract shared compare utility

- [ ] 1.1 Create `frontend-v2/src/utils/compare.ts` with `export function limitCompareSelection(ids: number[]): number[]` that deduplicates via Set and slices to last 3.
- [ ] 1.2 Update `frontend-v2/src/App.tsx` to import and use `limitCompareSelection` from `@/utils/compare` instead of inline definition.
- [ ] 1.3 Update `frontend-v2/src/components/apartment-data-table.tsx` to import and use `limitCompareSelection` from `@/utils/compare` instead of inline definition.
- [ ] 1.4 Run `cd frontend-v2 && npx tsc --noEmit` — no new type errors.

## 2. Fix nested button bug (B1)

- [ ] 2.1 In `apartment-data-table.tsx`, locate the collapsed header markup where `<CollapsibleTrigger asChild>` wraps a raw `<button>`. Replace the inner `<button>` with a `<div>` (or `<span>`) so CollapsibleTrigger is the sole button element.
- [ ] 2.2 Verify no console errors about nested `<button>` elements in browser devtools.

## 3. Fix transit column display (C3)

- [ ] 3.1 In `apartment-data-table.tsx`, update the Transit column cell renderer to produce the full formatted string: `"Xm subway"`, `"Ym commute"`, `"Xm subway / Ym commute"`, or `"—"` — matching the MapViewport popup format.
- [ ] 3.2 Ensure the Transit column has sufficient width to display full text without truncation (use `whitespace-nowrap` or increase min-width).

## 4. Unify comparison count labels (M7/M24)

- [ ] 4.1 In `apartment-data-table.tsx`, change the collapsed header badge text from "N/3 checked" to "N/3 compared".
- [ ] 4.2 In `apartment-data-table.tsx`, change the expanded footer badge text from "N/3 checked" to "N/3 compared" (if different from header).

## 5. Add keyboard accessibility (m10, m34)

- [ ] 5.1 Add `onKeyDown` handler to table rows: Enter or Space triggers `onSelect(row.original.id)`.
- [ ] 5.2 Ensure all rows consistently show `cursor: pointer` via CSS (fix first-row discrepancy).

## 6. Baseline tests — existing behavior

- [ ] 6.1 Create `frontend-v2/src/components/apartment-data-table.test.tsx`.
- [ ] 6.2 Baseline: test renders all columns (Status, Rent, Beds, Baths, Sqft, Transit, Score) with correct data.
- [ ] 6.3 Baseline: test renders one row per apartment, empty state when apartments=[].
- [ ] 6.4 Baseline: test pagination controls (Previous/Next disabled states, page indicator).
- [ ] 6.5 Baseline: test "Select all" checkbox toggles all row checkboxes.
- [ ] 6.6 Baseline: test single click selects apartment, double click opens details.
- [ ] 6.7 Baseline: test compare checkbox adds/removes from compare set (max 3).
- [ ] 6.8 Baseline: test collapse/expand toggle switches between docked and overlay states.
- [ ] 6.9 Baseline: test null/undefined apartment fields render as "—" without crash.

## 7. Fix-specific tests

- [ ] 7.1 Test transit column renders full "4m subway / 15m commute" without truncation.
- [ ] 7.2 Test transit column fallback cases: subway-only, commute-only, both missing.
- [ ] 7.3 Test collapsed and expanded states both show "compared" (not "checked").
- [ ] 7.4 Test no nested-button console errors when rendering collapsed state.
- [ ] 7.5 Test `limitCompareSelection()` utility: dedupes, caps at 3, preserves order.
- [ ] 7.6 Test Enter key on table row triggers apartment selection.
- [ ] 7.7 Test all rows have `cursor: pointer` style.

## 8. Verification

- [ ] 8.1 Run `cd frontend-v2 && npx vitest run` — all tests pass, no regressions.
- [ ] 8.2 Run `cd frontend-v2 && npx tsc --noEmit` — clean.
- [ ] 8.3 Run `cd frontend-v2 && npx biome check src/` — no new errors.
- [ ] 8.4 QA: Open app, verify transit column shows full text, no placeholder "checked", keyboard Enter selects row, no nested-button console errors.
