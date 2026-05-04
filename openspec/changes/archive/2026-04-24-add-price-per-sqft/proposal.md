# Proposal: Add Price per Square Foot

## Why

Rent and square footage are displayed separately but the ratio (price per
square foot) is the standard real estate affordability metric. Users have to
mentally compute it or use a calculator. Adding it as a computed row removes
that friction and enables direct comparison across apartments of different
sizes.

## What Changes

- Add a computed price-per-square-foot row to the comparison workbench
  displaying the derived metric (rent divided by square feet)
- Display formatted as $X/sqft with consistent rounding

## Capabilities

### New Capabilities

- `price-per-sqft`: Computed affordability metric showing rent per square foot
  as a dedicated comparison row in the workbench

### Modified Capabilities

<!-- None — no existing spec requirements are changing -->

## Impact

- `frontend-v2/src/workbench.ts`: Add `computePricePerSqft()` helper function
- `frontend-v2/src/App.tsx`: Add price/sqft row to the comparison grid
- Frontend-v2-only change, no backend or API modifications needed
