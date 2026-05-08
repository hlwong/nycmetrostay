## 1. Restore Compare button

- [x] 1.1 In (Compare, Add, Edit grouped in button group div) `apartment-data-table.tsx`, wrap the right-side action buttons (Compare, Add, Edit) in `<ButtonGroup>` for joined segmented control appearance
- [x] 1.2 Disable Compare button when `canCompare` is false

## 2. Fix score badge overlap

- [x] 2.1 In `MapViewport.tsx`, move score badge from `top-3 left-3 z-20` to `top-3 right-3 z-20` (around line ~778)

## 3. Auto-zoom + remove dblclick handler

- [x] 3.1 In `MapViewport.tsx`, in `MapCenterController`, change `map.flyTo([...], map.getZoom(), ...)` to `map.flyTo([...], Math.max(map.getZoom(), 13), ...)`
- [x] 3.2 In `MapViewport.tsx`, remove the `dblclick: () => onOpenViewMode?.(item.id)` handler from pin marker eventHandlers — restore Leaflet default double-click zoom

## 4. Remove duplicate selectedAddress from toolbar

- [x] 4.1 In `apartment-data-table.tsx`, remove `selectedAddress` prop from interface
- [x] 4.2 Remove the `selectedAddress` text span from the toolbar badge area
- [x] 4.3 Update App.tsx to stop passing `selectedAddress` to ApartmentDataTable

## 5. Hide Actions column from Columns dropdown

- [x] 5.1 In `apartment-data-table.tsx`, remove `column.id === "actions"` from the Columns dropdown filter

## 6. Format, type-check, verify

- [x] 6.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 6.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 6.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 6.4 Verify on `localhost:5173`: Compare button visible in toolbar, score badge at top-right not overlapping zoom, selecting apartment zooms to ≥13, double-click on pin zooms in (no sheet opens), no duplicate address in toolbar, no Actions checkbox in Columns dropdown
