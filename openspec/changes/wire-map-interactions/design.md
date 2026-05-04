# Design: Wire Map Interactions

## Problem Analysis

### Issue 1 — Pin click handlers missing in MapViewport.tsx

Current code renders markers without any interaction:

```tsx
// MapViewport.tsx (current)
{pinsVisible && apartments.map((item) => {
    return <MapMarker key={item.id} position={[item.lat, item.lng]} icon={<PinScoreDial />} />;
})}
```

No `onClick`, no `onDblclick`. The spec requires:
- Single-click → set selectedId (task 4.1)
- Double-click → open AddApartmentSheet view mode (task 4.4)

### Issue 2 — Compare props not wired from App.tsx

Current MapViewport.tsx already has these props defined and used internally:

```tsx
// MapViewport.tsx — props interface (already exists!)
type MapViewportProps = {
    compareSelectedIds?: string[];
    onCompareAdd?: (id: string) => void;
};
```

And the "+ Compare" button is already wired in the card overlay. The gap is that App.tsx never passes these props to `<MapViewport>`.

## Solution Design

### Pin click handler — Click-timing heuristic

Since react-leaflet's `Marker` component wraps Leaflet markers (which use divIcon HTML strings), standard DOM-level onClick doesn't propagate through the marker icon content. Instead, we handle clicks at the overlay container level where the MapMarker elements are rendered as children of a React tree.

**Approach:** Add onClick handlers directly on `<MapMarker>` using react-leaflet's event system. Each handler uses a click-timing ref to distinguish single vs double clicks:

```tsx
const lastClickTimeRef = useRef<Record<string, number>>({});

function handlePinClick(apartmentId: string) {
    const now = Date.now();
    const lastClick = lastClickTimeRef.current[apartmentId] || 0;
    const gap = now - lastClick;
    
    // Single click (>300ms since last click on this pin)
    if (gap > 300) {
        onSelectApartment(apartmentId);
        lastClickTimeRef.current[apartmentId] = now;
        
        // Wait briefly to see if another click follows (double-click detection)
        const timer = setTimeout(() => {
            delete lastClickTimeRef.current[apartmentId];
        }, 320);
    } else if (gap <= 300) {
        // Double-click: cancel pending single-click, open view mode
        clearTimeout(pendingTimerRef.current[apartmentId]);
        onSelectApartment(null); // deselect first
        onOpenViewMode?.(apartmentId); // open AddApartmentSheet in view mode
        delete lastClickTimeRef.current[apartmentId];
    }
}
```

**Why this works:**
- Leaflet's marker `click` event fires immediately (before dblclick)
- The 300ms gap naturally distinguishes intentional double-clicks from accidental adjacent clicks
- dragRef already prevents false positives during pan operations (dragged pins won't trigger onClick)
- Empty-space click handler remains separate and unaffected

**Event propagation:** react-leaflet's Marker component forwards DOM events. Since MapViewport.tsx renders `<MapMarker>` as direct children of the Leaflet map container, click events bubble through React's tree. No `stopPropagation` needed — each pin handles its own clicks independently.

### Compare props wiring

Simple prop pass-through from App.tsx state to MapViewport:

```tsx
// App.tsx usage site
<MapViewport
    apartment={selectedApartment}
    apartments={visibleApartments}
    onSelectApartment={setSelectedId}
    pinsVisible={pinsVisible}
    onTogglePins={handleTogglePins}
    onRecenter={handleRecenter}
    mapFocusLabel={mapFocusMode === "selected" ? "Selected focus" : "Filtered view"}
    compareSelectedIds={normalizedCompareSelectedIds}       // ← new
    onCompareAdd={(id) => setCompareSelectedIds(prev =>   // ← new
        prev.length < 3 && !prev.includes(id) 
            ? [...prev, id] 
            : prev
    )}
/>
```

### openViewMode handler in App.tsx

Leverage existing apartment sheet state:

```tsx
function openViewMode(apartmentId: string) {
    const apartment = apartments.find(a => a.id === apartmentId);
    if (!apartment) return;
    
    setApartmentSheetTarget(apartment);
    setApartmentSheetMode("view");
    setApartmentSheetOpen(true);
}
```

## Component Changes Summary

| File | Change |
|------|--------|
| `MapViewport.tsx` | Add click-timing ref, onClick handler on MapMarker elements, accept `onOpenViewMode?` prop |
| `App.tsx` | Wire 3 new props to MapViewport (compareSelectedIds, onCompareAdd, openViewMode), add openViewMode handler function |

## Non-goals
- No Leaflet native event bindings (`map.on('click', ...)`) — using React event system instead.
- No keyboard Enter key handling for detail open (double-click covers this per design decisions).
- No new state variables in App.tsx beyond what already exists (apartmentSheetOpen/mode/target used as-is).
