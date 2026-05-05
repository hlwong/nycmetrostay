## 1. Add pin click handlers to MapViewport.tsx

- [x] 1.1 Accept `onOpenViewMode?: (id: string) => void` prop in MapViewportProps type definition.
- [x] 1.2 Create `lastClickTimeRef = useRef<Record<string, number>>({})` and `pendingTimerRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({})` at the top of MapViewport component body.
- [x] 1.3 Implement `handlePinClick(apartmentId: string)` function using click-timing heuristic:
    - If gap > 300ms from last click on this pin → call `onSelectApartment(apartmentId)`, store current time, schedule pending timer to clear ref after 320ms.
    - If gap ≤ 300ms (double-click) → cancel pending timer, call `onSelectApartment(null)` (deselect), then `onOpenViewMode?.(apartmentId)` (open AddApartmentSheet in view mode).
- [x] 1.4 Add `onClick={() => handlePinClick(item.id)}` to each `<MapMarker>` element in the apartments.map() rendering loop inside MapViewport.tsx.

## 2. Wire compare props from App.tsx → MapViewport

- [x] 2.1 In App.tsx, add `compareSelectedIds={normalizedCompareSelectedIds}` prop to the `<MapViewport>` JSX tag (between existing mapFocusLabel closing brace and self-closing `/>`)
- [x] 2.2 In App.tsx, add `onCompareAdd={(id) => setCompareSelectedIds(prev => prev.length < 3 && !prev.includes(id) ? [...prev, id] : prev)}` prop to `<MapViewport>`.
- [x] 2.3 Verify no TypeScript errors — compareSelectedIds is already typed as `string[]` via normalizedCompareSelectedIds useMemo; onCompareAdd type matches `(id: string) => void` expected by MapViewportProps.

## 3. Wire openViewMode handler in App.tsx

- [x] 3.1 Add `openViewMode(apartmentId: string)` function to App.tsx that:
    - Finds the apartment from apartments array matching apartmentId
    - Sets `setApartmentSheetTarget(apartment)`, `setApartmentSheetMode("view")`, `setApartmentSheetOpen(true)`
- [x] 3.2 Pass `openViewMode={openViewMode}` prop to `<MapViewport>` in App.tsx (after onCompareAdd prop).

## 4. Fix pin score display bug
- [x] 4.1 In MapViewport.tsx, change the pin score dial from `score={selected ? apartment.score : 0}` to `score={item.score}` inside the `apartments.map()` rendering loop.
  - Current (buggy): uses `apartment.score` which is the SINGLE selected apartment's score — every non-selected pin shows 0 instead of its own score, making map scanning visually useless.
  - Fix: use `item.score` so each pin displays its OWN computed score regardless of selection state.
- [x] 4.2 Verify all pins show their correct individual scores after the fix (e.g., 94, 86, 89, 92, 90 for current dataset).

## 5. Fix map state label text mismatch
- [x] 5.1 In App.tsx, change `mapFocusLabel` ternary from `"Selected focus"` to `"Active"`:
  ```
  mapFocusMode === "selected" ? "Active" : "Filtered view"
  ```
  - Current: displays "Selected focus" which does not match the spec requirement (map-viewport-interaction spec § Requirement: Map viewport SHALL show only functional badges).
  - Fix: use "Active" per spec. This also aligns with stabilize-map-shell-contract proposal terminology.
- [x] 5.2 Verify badge shows "Active" by default and switches to "Filtered view" when any sidebar filter/sort is applied.

## Verify

### Hard Requirements (must all pass before archiving)
- [x] V.1 Run `cd frontend-v2 && npm run build` — verify no TypeScript errors after all changes (pin handlers, props wiring, score fix).
- [x] V.2 Run `rtk openspec validate --type change wire-map-interactions` — spec requirements must pass.
- [x] V.3 Execute **all** QA validation tasks in [`qa-validation-tasks.md`](qa-validation-tasks.md) (12 scenarios across 6 phases). **No task may be skipped without documented justification.** UX interaction testing is a hard requirement per spec § Verification Gate (inherited from parent change `map-viewport-interaction`).

### QA Validation Tasks
Full Chrome DevTools MCP-based test suite defined in [`qa-validation-tasks.md`](qa-validation-tasks.md):
- Phase 1 — Pin Score Display Fix: `QA-W01` (all pins show individual scores)
- Phase 2 — Pin Click Handlers: `QA-W02` (single-click select), `QA-W03` (double-click → view mode), `QA-W04` (drag preserve after click handlers wired)
- Phase 3 — Compare Props Wiring: `QA-W05` (+ Compare button adds to set with toast), `QA-W06` (table checkboxes and map compare in sync)
- Phase 4 — openViewMode Handler: `QA-W07` (double-click opens view mode sheet with correct data), `QA-W08` (inline view-to-edit transition)
- Phase 5 — Label Text Fix: `QA-W09` ("Active" default label), `QA-W10` ("Filtered view" on sort/filter change)
- Phase 6 — Verification Gate Summary: `QA-W11` (build check), `QA-W12` (OpenSpec validation)
