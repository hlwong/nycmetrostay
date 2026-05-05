## Context

The `MapViewport.tsx` component renders apartment pins using Leaflet markers with `PinScoreDial` components. When an apartment is selected, Leaflet's `MapPopup` shows the apartment summary card. The existing code has `nearbyPOIs` types defined in `MapViewport.tsx` and POI markers are rendered in the map — but no apartment actually has `nearbyPOIs` data. PinScoreDial already renders a plus (+) badge overlay when `plusIndicatorVisible` is true, but the `onPlusClick` handler is not wired. All POI-related rendering and interaction logic exists in the codebase but is dead code path until data is populated.

This change: populate the data path, install clustering, wire radius expansion, and add the legend.

## Goals / Non-Goals

**Goals:**
- Install and configure `react-leaflet-markercluster` for transit POI density.
- Populate `nearbyPOIs` in apartment data — at minimum via mock sample data for local development.
- Wire radius tier state management (400m → 800m → 1600m) with plus (+) expansion.
- Render per-category colored POI dots with 2–3 limit for non-transit categories.
- Show transit station name labels at zoom ≥ 14.
- Render a fixed-position category color legend in the bottom-left map corner.

**Non-Goals:**
- No live Overpass API integration — mock data or static sample data is sufficient for this change. Live Overpass integration belongs in a backend enrichment change.
- No GTFS real-time transit data.
- No route-pinned POI scoring integration (walking distances computed per route) — basic radial distance from apartment coordinates is sufficient.
- No tile-cache implementation for POI overlays.

## Decisions

### Clustering Library
`react-leaflet-markercluster` is already the intended choice from the map technology stack decision. It integrates directly with shadcn-map's `<MapMarkerClusterGroup>` component. No alternative considered.

### Data Source Strategy: Deterministic Mock Generator
Rather than hand-crafting POI data per apartment, this change introduces `generateMockNearbyPOIs(lat, lng)` — a pure function that produces deterministic fake POI data from coordinates. A transit lookup table (8-10 NYC station clusters) maps coordinate ranges to plausible nearby stations. Non-transit POIs are drawn from per-category name pools and assigned pseudo-random distances. This approach:

1. Works for any lat/lng (including newly created apartments, not just sample data)
2. Presents a consistent data shape matching the `NearbyPOI` type
3. Is trivially replaceable by `fetchNearbyPOIs(lat, lng)` when Overpass integration arrives

### Radius Tier State Machine (Hybrid Model)
```
┌───────────────────────────────────────────────────┐
│                                                    │
│  Initial radius respects zoom:                     │
│    zoom < 13 → 400m                                │
│    13 ≤ z < 14 → 800m                              │
│    zoom ≥ 14 → 1600m                               │
│                                                    │
│  Once user clicks [+]:                             │
│    ┌──────────┐    ┌──────────┐    ┌──────────┐    │
│    │  400m    │──▶│  800m    │──▶│  1600m   │    │
│    └──────────┘    └──────────┘    └──────────┘    │
│       (default)       (+ click)       (max)        │
│                                                    │
│  Rules:                                             │
│  - [+ ] visible when zoom ≥ 13 AND can expand       │
│  - Manual state pins: radius doesn't auto-change    │
│  - Reset to zoom-derived on selection change       │
│  - Never auto-shrinks (only selection change resets)│
│                                                    │
└───────────────────────────────────────────────────┘
```

State lives as `poiRadiusTier` local state in `MapViewport.tsx`. The zoom prop determines initial value and plus badge visibility. Once the user clicks +, the state becomes manual and stays at that tier until selection changes.

### Category Limits
Non-transit categories (dining, shopping, parks, healthcare) show at most 3 POIs each, selected by shortest distance. Transit has no cap (all stations within radius displayed).

### POI Category Colors
| Category | Color (Tailwind) | Hex |
|---|---|---|
| Transit | `blue-500` | `#3b82f6` |
| Dining | `orange-500` | `#f97316` |
| Shopping | `purple-500` | `#a855f7` |
| Parks | `green-500` | `#22c55e` |
| Healthcare | `red-500` | `#ef4444` |

### Legend Component
A small fixed-position `<POILegend>` component rendered in bottom-left of the map container (above Leaflet attribution). Shows colored circles + category name in a compact vertical list. Uses `z-20` to stay above the map pane.

## Risks / Trade-offs

- **[Risk] Cluster group + existing MapPopup conflict:** MarkerClusterGroup may interfere with the existing MapPopup rendering for selected pins. Mitigation: ensure the cluster group wraps only transit POI markers, not apartment pin markers.
- **[Risk] Mock data gives false confidence:** Mock POI data won't match real Overpass results. Mitigation: design the POI data shape to match what Overpass returns so the switch is seamless.
- **[Trade-off] No live data in this change** — users won't see real POI context until the backend enrichment path is wired. Acceptable because the rendering and interaction UX needs to be validated before investing in the live data pipeline.
