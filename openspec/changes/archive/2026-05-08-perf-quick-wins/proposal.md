## Why

react-doctor scan found 36 performance issues across 3 categories: `Intl.NumberFormat` recreated inside render functions (7 instances), `array.includes()` O(n) lookups that should use `Set.has()` O(1) (5 instances), and chained `.filter().map()` that should be a single `.reduce()` pass (13 instances). These are safe, high-impact optimizations with no behavioral changes.

## What Changes

- Hoist `Intl.NumberFormat` instances to module scope (7 files)
- Replace `array.includes()` with `Set.has()` lookups (5 locations)
- Combine `.filter().map()` chains into `.reduce()` (13 locations)

## Capabilities

### Modified Capabilities

None — pure performance optimization, no behavioral or spec-level changes.

## Impact

- **Frontend files**: MapViewport.tsx, App.tsx, AddApartmentSheet.tsx, CompareSheet.tsx, ApartmentDetailsDialog.tsx, FilterPopover.tsx, apartment-data-table.tsx, data-table.tsx
- **No API, backend, or database changes**
- **No behavioral changes** — all outputs remain identical
