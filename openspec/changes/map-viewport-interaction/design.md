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
| **Score gauge** | `AnimatedCircularProgressBar` | @magicui/animated-circular-progress-bar | HSL temperature color dial on pins |
| **Map engine** | `Map` + sub-components | @shadcn-map/map (Leaflet) | Tile rendering, viewport control, marker anchoring |
| **Markers** | `<MapMarker icon={...}>` | shadcn-map | Custom React components as pin icons |
| **Cluster group** | `<MapMarkerClusterGroup>` | react-leaflet-markercluster | Dense POI station grouping |
| **Tooltip** | `<Tooltip>` (from shadcn) | @shadcn/tooltip | Quick hover info on POI dots |
| **Popover** | `<Popover>` (from shadcn) | @shadcn/popover | Rich click detail on POIs |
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

### POI Category Color Palette

| Category | Color (Tailwind) | HSL | Priority |
|---|---|---|---|
| Transit | `blue-500` | hsl(217, 91%, 60%) | Unlimited count |
| Dining | `orange-500` | hsl(24, 100%, 50%) | 2–3 |
| Shopping | `purple-500` | hsl(271, 91%, 65%) | 2–3 |
| Parks | `green-500` | hsl(142, 71%, 45%) | 2–3 |
| Healthcare | `red-500` | hsl(0, 84%, 60%) | 2–3 |

### Zoom-Level Behavior Matrix

| Feature | Low (z < 12) | Medium (12 ≤ z < 14) | High (z ≥ 14) |
|---|---|---|---|
| Pin content | Score dial only (~28px) | Score dial + address text | Score dial + full address |
| Plus indicator | Hidden | Visible if expandable | Visible if expandable |
| POI labels | None | Transit only | Transit only |
| Radius tier | 400m default | 400m (expand to 800m) | 400m → 800m → 1600m |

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

#### Apartment type update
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

#### POI display data structure
New field on apartment for nearby POI context:

```tsx
type NearbyPOI = {
  category: "transit" | "dining" | "shopping" | "parks" | "healthcare";
  name: string;
  lat: number;
  lng: number;
  distanceMeters: number;
};

// Within apartment context (populated by backend or local Overpass query)
interface Apartment {
  nearbyPOIs?: NearbyPOI[]; // filtered by selected radius tier at render time
}
```

### Backend Alignment

This change primarily affects frontend-v2 rendering and interaction. The backend does not need new endpoints — existing `GET /api/map-data` provides apartment data including coordinates (lat/lng as float64). POI display context should use the same Overpass-based caching already defined in the location-refresh-invalidation spec, with radius tier selection handled client-side at render time rather than requiring separate backend payloads per tier.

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
