> **Archive Note (2026-05-04):** This change was made obsolete by `refactor-frontend-split-app`.
> The files referenced here (`types.ts`, `workbench.ts`, `applyVendorSuggestion()`, `ComputedBreakdown`)
> no longer exist in the codebase. The Apartment type was inlined into `App.tsx` with different field
> names (`beds`/`baths`/`sqft` instead of `bedrooms`/`bathrooms`/`squareFeet`). The tasks were marked
> complete at the time but the code was subsequently restructured such that the changes became irrelevant.

## Why

The frontend-v2 TypeScript types diverge from backend reality in two ways:

1. **Numeric fields (`rent`, `bedrooms`, `bathrooms`, `squareFeet`) are typed as `number | null` but the backend always sends a float64 value (defaulting to 0).** This causes two bugs:
   - Vendor suggestion merge (`applyVendorSuggestion`) uses `??` which doesn't detect `0` as "missing" — vendor-suggested rent/beds/baths are silently skipped when the apartment has no data.
   - Display formatting shows "$0" or "0 bd" for apartments with unknown numeric values instead of "Unknown".

2. **The frontend-v2 `ComputedBreakdown` interface omits 9 scoring detail fields** (`budgetPoints`, `bedroomPoints`, etc.) that the backend always includes in its response. These are silently dropped by TypeScript but prevent future features like per-criterion score breakdowns.

## What Changes

- Change `rent`, `bedrooms`, `bathrooms`, `squareFeet` from `number | null` to `number` in frontend-v2 types.
- Update `formatCurrency()` and `formatCount()` to treat `0` as "Unknown".
- Fix `applyVendorSuggestion()` to check `=== 0` instead of using `??` for numeric fields (matching the existing `'unknown' === value` pattern used for feature fields).
- Add missing scoring detail fields (`budgetPoints`, `bedroomPoints`, etc.) to frontend-v2 `ComputedBreakdown` interface.

## Capabilities

### Modified Capabilities
- **None.** This is a type correctness fix — no spec-level behavior changes. The requirements around vendor suggestions, display formatting, and scoring breakdowns already exist; the implementation just didn't match them correctly.

## Impact

**Frontend-v2:**
- `types.ts`: Change 4 field types, add 9 fields to ComputedBreakdown.
- `App.tsx`: Fix `applyVendorSuggestion()` nullish coalescing → zero-check.
- `workbench.ts`: Update `formatCurrency()`, `formatCount()` to treat 0 as "Unknown".
- `api.test.ts`: May need minor test adjustments if any tests rely on null values for these fields.

**Backend:** No changes needed — types already match backend reality.
**Database:** No changes.
