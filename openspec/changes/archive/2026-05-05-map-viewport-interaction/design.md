# Design: Map Viewport Interaction Model

## Architecture Overview

### Library Choice: shadcn-map (Leaflet + React Leaflet)

We use **shadcn-map** installed from `@shadcn-map/map` registry over two alternatives considered:

| Option | Chosen? | Reason |
|---|---|---|
| **mapcn** (MapLibre GL) | ❌ | Excellent declarative markers but no built-in clustering; would require implementing cluster logic ourselves |
| **shadcn-map** (Leaflet + React Leaflet) | ✅ | Built-in `react-leaflet-markercluster` — mandatory for NYC transit station density; mature ecosystem |

The marker clustering decision is the tiebreaker: NYC subway stations cluster every 2–3 blocks, and without clustering our POI dots would overlap and be unreadable at normal zoom levels. shadcn-map provides clustering as a first-class component (`<MapMarkerClusterGroup>`).

### Component Stack

| Layer | Component | Source | Purpose |
|---|---|---|---|
| **Score gauge** | `PinScoreDial` (Badge-based) | Custom, in `components/map/` | Temperature color score dial on pins |
| **Map engine** | `Map` + sub-components | @shadcn-map/map (Leaflet) | Tile rendering, viewport control, marker anchoring |
| **Markers** | `<MapMarker icon={...}>` | shadcn-map | Custom React components as pin icons |
| **Popup** | `<MapPopup>` | shadcn-map | Selected apartment detail card on map |
| **Detail panel** | `AddApartmentSheet` | Existing, extended with "view" mode | Right slide-over for read-only/edit apartment details |

### Pin Rendering Pattern

```tsx
// Apartment pin: score dial + address overlay + plus badge
<MapMarker position={[apt.lat, apt.lng]}>
  <MapMarkerIcon>
    <div className="relative">
      <AnimatedCircularProgressBar
        value={score} max={100} min={0}
        gaugePrimaryColor={`hsl(${score/100*120}, 70%, 55%)`}
        gaugeSecondaryColor="rgba(128,128,128,0.15)"
        className="size-7 -m-4" // scaled from default size-40 to ~28px for pin fit
      />
      {showAddress && <span className="text-xs mt-0.5 truncate max-w-[80px]">{address}</span>}
      {plusIndicatorVisible && (
        <div className="absolute top-0 right-0 text-xs font-bold leading-none">+</div>
      )}
    </div>
  </MapMarkerIcon>
</MapMarker>

// POI dot: colored circle with optional label
<MapMarker position={[poi.lat, poi.lng]}>
  <div className="size-3 rounded-full" style={{ backgroundColor: categoryColor }} />
  {showLabel && <span className="text-[10px]">{poi.name}</span>}
</MapMarker>
```

### Zoom-Level Behavior

| Feature | Low (z ≤ 14) | High (z > 14) |
|---|---|---|
| Pin content | Score dial (Badge ~32px) | Score dial + truncated address |
| Plus indicator | Visible if POI data available (wiring in `poi-visualization-layer`) | Same |

### Selection State Flow

```
                    ┌─────────────┐
   Pin click ──────▶│  selectedId │
   set               │     = id    │────── Table row highlight
                    └──────┬──────┘
                           │
                    Empty space click
                    (no pin under cursor)
                           │
                    ┌──────▼──────┐
                    │ selectedId  │
                    │     = null  │
                    └─────────────┘
                           │
                    Apartment card overlay fades out
                    (CSS opacity transition, ~200ms)
```

### Detail Slide-Over Modes

The existing `AddApartmentSheet` component is extended with a third mode:

| Mode | Fields | Actions | Triggered By |
|---|---|---|---|
| **create** (existing) | Inputs/textareas/selects | Save / Cancel | Header add button |
| **edit** (existing) | Same as create | Save / Cancel | Header edit button or table action |
| **view** (new) | All fields read-only, formatted values | "Edit" button (inline transition to edit mode) | Pin double-click or Enter key |

The view→edit transition is inline within the same mounted sheet component — no close/reopen. This preserves form state and avoids re-rendering inputs when switching from inspect → modify.

### Data Model Changes

Replace percentage-positioned fields with real coordinates:

```tsx
// Before (legacy)
interface Apartment {
  markerX: string; // e.g., "35%"
  markerY: string; // e.g., "26%"
}

// After (new)
interface Apartment {
  lat: number;     // real latitude
  lng: number;     // real longitude
}
```

### CSS Animation: Apartment Card Fade-Out

```css
/* src/index.css — added */
@keyframes card-fade-out {
  from { opacity: 1; transform: translateY(0); }
  to   { opacity: 0; transform: translateY(8px); }
}

.apartment-card--faded {
  animation: card-fade-out 200ms ease-out forwards;
}
```

Note: The final implementation uses Leaflet's native `MapPopup` component (auto-dismisses on deselect), so the `apartment-card--faded` CSS class is defined but unused. Kept for potential reuse in future custom overlay work.

## UX Refinements (from pressure test)

### Badge bar cleanup
The current mock's badge bar shows "Heat map | Transit layer | Pins | Selected focus" — these are decorative and create false expectations. **Decision:** remove all decorative badges; keep only the state label badge ("Active" / "Filtered view") at top-left.

### Redundant address consolidation
Selected apartment address appears in three places: SiteHeader, SectionCards bar, and embedded card overlay. **Decision:** after SectionCards removal, consolidate to single display on floating overlay card; SiteHeader shows listing count only (no selected address).

### Compare affordance on map path
The compare workflow is currently only accessible via table checkboxes. Users who discover interesting apartments by scanning pins have no way to mark them for comparison without returning to the table.
**Decision:** add "Add to compare" button on the floating apartment card overlay. This keeps the inspection state single (selectedId) while enabling map-path comparison building.

## Non-goals (reiterated)
- No Google Maps JavaScript SDK migration.
- No real-time transit tracking or GTFS data.
- No new backend schema columns for POI display.
- No tile-cache implementation.
