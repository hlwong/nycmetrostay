## Why

Two small visual issues: the POI legend overlaps the Recenter button at `bottom-3 left-3` on the map, and the AddApartmentSheet header shows a stray rent badge that's redundant with rent data already visible in the form.

## What Changes

- Move POI legend from `bottom-3 left-3` to `bottom-3 right-3` in MapViewport.tsx
- Remove stray `<Badge>{formatRent(apartment.rent)}</Badge>` from AddApartmentSheet.tsx header

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `interactive-map-view`: POI legend positioned at bottom-right to avoid overlap with Recenter button at bottom-left.
- No spec change for AddApartmentSheet — the rent badge was never specified, it's implementation cleanup.

## Impact

- **Frontend files**: `MapViewport.tsx`, `AddApartmentSheet.tsx`
- **No API, backend, or database changes**
