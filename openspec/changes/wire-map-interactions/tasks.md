## 1. Add pin click handlers to MapViewport.tsx

- [ ] 1.1 Accept `onOpenViewMode?: (id: string) => void` prop in MapViewportProps type definition.
- [ ] 1.2 Create `lastClickTimeRef = useRef<Record<string, number>>({})` and `pendingTimerRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})` at the top of MapViewport component body.
- [ ] 1.3 Implement `handlePinClick(apartmentId: string)` function using click-timing heuristic:
    - If gap > 300ms from last click on this pin → call `onSelectApartment(apartmentId)`, store current time, schedule pending timer to clear ref after 320ms.
    - If gap ≤ 300ms (double-click) → cancel pending timer, call `onSelectApartment(null)` (deselect), then `onOpenViewMode?.(apartmentId)` (open AddApartmentSheet in view mode).
- [ ] 1.4 Add `onClick={() => handlePinClick(item.id)}` to each `<MapMarker>` element in the apartments.map() rendering loop inside MapViewport.tsx.

## 2. Wire compare props from App.tsx → MapViewport

- [ ] 2.1 In App.tsx, add `compareSelectedIds={normalizedCompareSelectedIds}` prop to the `<MapViewport>` JSX tag (between existing mapFocusLabel closing brace and self-closing `/>`).
- [ ] 2.2 In App.tsx, add `onCompareAdd={(id) => setCompareSelectedIds(prev => prev.length < 3 && !prev.includes(id) ? [...prev, id] : prev)}` prop to `<MapViewport>`.
- [ ] 2.3 Verify no TypeScript errors — compareSelectedIds is already typed as `string[]` via normalizedCompareSelectedIds useMemo; onCompareAdd type matches `(id: string) => void` expected by MapViewportProps.

## 3. Wire openViewMode handler in App.tsx

- [ ] 3.1 Add `openViewMode(apartmentId: string)` function to App.tsx that:
    - Finds the apartment from apartments array matching apartmentId
    - Sets `setApartmentSheetTarget(apartment)`, `setApartmentSheetMode("view")`, `setApartmentSheetOpen(true)`
- [ ] 3.2 Pass `openViewMode={openViewMode}` prop to `<MapViewport>` in App.tsx (after onCompareAdd prop).

## Verify

- [ ] V.1 Run `cd frontend-v2 && npm run build` — verify no TypeScript errors after pin handler and prop additions.
- [ ] V.2 Run `rtk openspec validate --type change wire-map-interactions` — spec requirements must pass.
- [ ] V.3 Manual QA: Verify single-click on map pin selects apartment without opening drawer; double-click on same pin deselects then opens AddApartmentSheet in view mode; "+ Compare" button on MapViewport card adds apartments to comparison set with toast notification.
