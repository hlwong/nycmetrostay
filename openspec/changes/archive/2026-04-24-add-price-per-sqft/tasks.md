# Tasks

## 1. Add price/sqft computation helper

- [x] 1.1 Add `formatPricePerSqft(rent, squareFeet)` function to
  `frontend-v2/src/workbench.ts` that returns "$X/sqft" or "N/A"
- [x] 1.2 Handle edge cases: missing rent, missing square feet, zero square
  feet → return "N/A"
- [x] 1.3 Round result to nearest dollar (no cents)

## 2. Add price/sqft row to the workbench

- [x] 2.1 Add "Price/sqft" to the row definitions in the comparison grid
- [x] 2.2 Place row after square feet, before amenities
- [x] 2.3 Pass rent and square feet to the formatter for each apartment column

## 3. Verification

- [x] 3.1 Run `npx tsc --noEmit` to verify TypeScript compilation passes
- [x] 3.2 Run `npx vitest run` to verify no test regressions
- [x] 3.3 Verify row displays correctly for apartments with valid data
- [x] 3.4 Verify row displays "N/A" for apartments with missing data
