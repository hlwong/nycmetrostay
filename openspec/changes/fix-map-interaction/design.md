## Context

`MapViewport.tsx` is the primary spatial interaction component — it renders Leaflet map tiles, apartment pins with `PinScoreDial`, POI markers, route polylines, and the selected-apartment popup. The pin click handler (`handlePinClick`) currently uses a manual 300ms gap check to distinguish single from double clicks, bypassing Leaflet's native event system.

`PinScoreDial.tsx` renders the score circle on each pin. It currently has no `selected` state — all pins look identical regardless of which apartment is active.

## Goals / Non-Goals

**Goals:**
- Eliminate placeholder text from map header
- Migrate pin interaction to Leaflet's native `dblclick` event
- Add toggle behavior to map popup compare button
- Add visual feedback for the selected pin
- Add toast notifications for compare set changes from map

**Non-Goals:**
- Changing the DataTable overlay (C2 — separate change)
- Adding tooltips to map buttons (Ch 6 covers tooltip system)
- Changing POI marker behavior
- Redesigning the pin popup layout

## Decisions

### D1: Use Leaflet's `dblclick` event, drop manual timer

Current:
```ts
const handlePinClick = (id: number) => {
  const gap = Date.now() - lastClickTime
  lastClickTime = Date.now()
  if (gap <= 300) openViewMode(id)  // fragile
  else selectApartment(id)
}
```

New: Split into separate `click` (select apartment) and `dblclick` (open details) handlers on the Leaflet marker. Leaflet fires `click` then `dblclick` on double-click, so we accept a brief selection flash on double-click (tolerable UX tradeoff).

**Alternative:** Keep timer but increase to 500ms + add visual loading state. Rejected — more fragile, not standard.

### D2: Compare button toggles add/remove via set callback

The popup currently shows `disable` when the apartment is in the compare set. Instead, change to:
- `+ Compare` when NOT in set → onClick adds
- `− Remove` when IN set → onClick removes

This uses the same `setCompareIds(limitCompareSelection(...))` pattern from the DataTable, imported from the shared utility (from Change 1).

### D3: Pass `selected` boolean to PinScoreDial

`MapViewport` already tracks `selectedApartmentId` from `workspace.selectedApartmentId`. Pass `selected={item.id === selectedApartmentId}` to `PinScoreDial`. The component renders a thicker border ring, larger pin, or highlight color when `selected` is true.

### D4: POI markers use distinct DIV icon class from apartment pins

Currently both POI markers and apartment pins use identical `leaflet-div-icon` classes with no visual distinction. At zoom ~15, 41 markers blend together — users cannot scan for listings vs points of interest.

Fix: Apartment pins use a custom `apartment-pin-icon` class with a larger size, distinct border, or PinScoreDial overlay. POI markers use `poi-marker-icon` with a smaller, subtler style (simple colored dot matching their POI legend category). This makes apartment listings visually dominant on the map.

## Risks / Trade-offs

- **dblclick behavior change**: Double-click now fires `click` first → brief selection of the previous apartment before opening details. Mitigation: Accept as expected Leaflet behavior; the 1-frame selection flash is standard map UX.
- **Pin visual distinction**: If the selected apartment has multiple pins (future multi-unit listings), both pins would highlight. Mitigation: The `selectedApartmentId` comparison handles this correctly — one apartment = one pin.
