# Design: Add Price per Square Foot

## Context

The workbench displays rent and square footage as separate rows. Users compare
apartments of different sizes but must mentally compute the ratio to assess
true affordability. This is a pure frontend-v2 computed metric — no backend
changes needed.

## Goals / Non-Goals

**Goals:**

- Display price per square foot as a comparison row alongside other metrics
- Handle edge cases (missing rent, missing square feet, zero values)
- Consistent formatting ($X/sqft) across the board

**Non-Goals:**

- Backend persistence or API changes
- Additional derived metrics (price per bedroom, etc.)
- Configurable precision or currency formatting

## Decisions

### Decision 1: Compute in frontend-v2, not backend

- Rent and square feet are already in the Apartment model
- No need to modify the backend or add a new API field
- Frontend-v2 can compute this trivially (rent / squareFeet)

### Decision 2: Placement in the grid

- Add after the square feet row, before amenities
- Groups physical attributes together (rent → sqft → $/sqft → features)

### Decision 3: Edge case handling

- Missing rent OR missing square feet: display "N/A"
- Zero square feet: display "N/A" (prevent division by zero)
- Round to nearest dollar (no cents needed for this granularity)

## Risks / Trade-offs

- **N/A clutter**: If many apartments have missing data, the row shows N/A
  repeatedly → Acceptable; better than showing incorrect values
- **Formatting consistency**: Must match existing row style → Follow existing
  workbench.ts patterns
