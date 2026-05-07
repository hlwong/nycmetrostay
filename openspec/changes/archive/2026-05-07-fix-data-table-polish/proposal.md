## Why

The apartment data table has accumulated UI debt: a critical nested-button HTML bug that breaks accessibility, truncated transit data that creates information asymmetry with the map view, inconsistent comparison labels, and no keyboard support. These collectively degrade the primary listing interaction surface.

## What Changes

- Fix nested `<button>` inside `<CollapsibleTrigger>` — invalid HTML causing hydration errors and breaking screen readers (critical).
- Untruncate the Transit column to show full values ("4m subway / 15m commute") matching the map popup format.
- Deduplicate `limitCompareSelection()` logic (currently defined in 3 places) into a single shared utility.
- Unify comparison count labels — use "compared" consistently instead of mixing "checked" and "compared".
- Add keyboard accessibility: Enter/Space on table rows to select, cursor:pointer on all rows.
- Ensure collapsed and expanded datatable states show the same comparison terminology.

## Capabilities

### New Capabilities

None — this change fixes bugs and polishes existing behavior within the `apartment-data-table` capability.

### Modified Capabilities

- `apartment-data-table`: Transit column SHALL display full transit descriptions without truncation; comparison count labels SHALL be consistent across collapsed and expanded states; table rows SHALL be keyboard-accessible.

## Impact

- `frontend-v2/src/components/apartment-data-table.tsx` — nested button fix, transit formatting, label consistency, keyboard handlers, cursor fix.
- `frontend-v2/src/App.tsx` — remove duplicate `limitCompareSelection`, use shared utility.
- New shared utility for `limitCompareSelection` (e.g., in `src/utils/compare.ts`).
