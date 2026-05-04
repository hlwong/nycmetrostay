## 1. Update frontend-v2 types

- [x] 1.1 Change `rent`, `bedrooms`, `bathrooms`, `squareFeet` from `number | null` to `number` in `types.ts` Apartment interface
- [x] 1.2 Add scoring detail fields (`budgetPoints`, `bedroomPoints`, `bathroomPoints`, `squareFootagePoints`, `elevatorPoints`, `laundryPoints`, `dishwasherPoints`, `doormanPoints`, `liveInSuperPoints`) as `number` to ComputedBreakdown interface in types.ts

## 2. Fix vendor suggestion merge logic

- [x] 2.1 In `App.tsx`, change `applyVendorSuggestion()` numeric field lines from `??` pattern to `=== 0 ?` pattern (rent, bedrooms, bathrooms, squareFeet)
- [x] 2.2 Verify feature fields still use the existing `'unknown' === value` pattern (no changes needed there)

## 3. Update formatting functions for zero-as-missing

- [x] 3.1 In `workbench.ts`, update `formatCurrency()` to return `"Unknown"` when `value === 0`
- [x] 3.2 In `workbench.ts`, update `formatCount()` to return `"Unknown"` when `value === 0`
- [x] 3.3 Verify no other formatting function needs similar treatment (formatScore uses null check which is correct for scores; formatMinutes already handles <= 0)

## 4. Update input handlers in drawer

- [x] 4.1 In `App.tsx`, update rent/bedrooms/bathrooms/sqft onChange handlers to set `0` instead of `null` when the input is empty
- [x] 4.2 Verify the draft still works correctly with these numeric fields during form editing (empty field → 0, filled field → Number value; display uses `=== 0 ? '' : value`)

## 5. Fix test fixtures

- [x] 5.1 Review `api.test.ts` — no null values for rent/bedrooms/bathrooms/sqft found (all spread from demoApartments with concrete numeric values)
- [x] 5.2 Run `npm run test` — all 34 tests pass

## 6. Verify build and types

- [x] 6.1 Run `npx tsc --noEmit` — no errors found
- [x] 6.2 API-sourced apartments with rent=0 display as "Unknown" (formatCurrency(0) → "Unknown", formatCount(0, 'bd') → "Unknown"; drawer inputs use `=== 0 ? '' : value`)
