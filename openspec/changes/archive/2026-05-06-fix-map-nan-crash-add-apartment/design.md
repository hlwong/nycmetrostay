## Context

The AddApartmentSheet creates new apartment records via an optimistic update. The `ApartmentInput` type (used by the sheet) only includes form fields like `addressInput`, `rent`, `bedrooms`, etc. — it does not include geographic coordinates (`latitude`, `longitude`). When a new apartment is added, these coordinate fields are undefined on the optimistic record.

MapViewport renders `<MapMarker position={[item.latitude, item.longitude]}>` for every apartment in the list without filtering. Leaflet converts `[undefined, undefined]` into NaN pixel positions, which propagate into CSS calc expressions (e.g., `calc(NaN% + 0px)`). The css-tree parser throws a SyntaxError, caught by ErrorBoundary, crashing the entire app UI.

The existing spec (`interactive-map-view`) already requires excluding apartments without coordinates from map pins — the implementation simply doesn't enforce it.

## Goals / Non-Goals

**Goals:**
- Add defensive coordinate filtering in MapViewport so no pin renders for incomplete apartment records
- Ensure DataTable rows remain visible regardless of coordinate validity (table ≠ map)
- Verify interaction tests pass consistently (3x repeated runs) with RentCast disabled

**Non-Goals:**
- Adding latitude/longitude to ApartmentInput type (low priority, would require schema changes across multiple files)
- Backend geocoding for newly added apartments during the save flow
- Any changes to existing map pin styling or interaction behavior

## Decisions

### Decision 1: Filter in MapViewport render logic (not in data layer)
**Choice:** Add `.filter(item => item.latitude != null && Number.isFinite(item.latitude) && item.longitude != null && Number.isFinite(item.longitude))` before the `.map()` call that renders pins.

**Rationale:** 
- Minimal change surface — one guard clause
- Does not modify data structures or types
- Follows existing spec requirement (interactive-map-view already specifies this exclusion)
- Defensive: protects against any future source of incomplete records, not just AddApartmentSheet

**Alternatives considered:**
1. Assign default coordinates in the optimistic update → requires modifying ApartmentInput type and all consumers; over-engineered for a display concern
2. Filter at useWorkspaceFilters level → would also remove from DataTable/compare, violating spec requirement 2 (table should show all apartments)

### Decision 2: Use `Number.isFinite()` instead of truthiness check
**Choice:** Explicitly validate with `Number.isFinite()` rather than simple truthy checks (`!= null`).

**Rationale:** Catches edge cases like `NaN`, `Infinity`, `-0`, or string coordinates that might leak through TypeScript type coercion.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| New apartments temporarily lack coordinates, confusing users who expect to see a pin | DataTable row is still visible; user can see the apartment in the table even if no map pin appears yet. This matches existing spec behavior for geocoding-pending records. |
| Filter silently hides data without feedback | Low risk — spec already requires this exclusion; mock apartments with coordinates work normally. |
| Test suite brittle to timing (optimistic update → re-render race) | Tests use `findByText` and `waitFor` which handle async properly. Running 3x validates stability. |

## Migration Plan

1. Implement filter in MapViewport.tsx
2. Run frontend Vitest tests ×3
3. Run backend Go test + vet ×3 (with RENTCAST_ENRICHMENT_ENABLED=false)
4. No deployment or data migration needed — purely frontend change, zero-downtime

## Open Questions

- Should we also ensure AddApartmentSheet's `handleSaveApartment` assigns default latitude/longitude values (e.g., 0) so the Apartment type is always fully populated? This would be a follow-up enhancement rather than part of this fix.
- Should the DataTable show a visual indicator (badge/warning) for apartments without coordinates, matching the existing spec's "X apartments not shown — no coordinates" count?
