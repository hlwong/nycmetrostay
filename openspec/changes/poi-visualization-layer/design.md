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

### Data Source Strategy: Mock Sample Data
Rather than introducing a live Overpass API call with cache invalidation complexity, this change provides realistic mock `nearbyPOIs` data for each sample apartment. This unblocks the rendering and interaction work without coupling to backend infrastructure. A follow-up change can replace mock data with live Overpass queries using the existing `getNearbyPOIs` backend endpoint pattern.

### Radius Tier State Machine
```
                 ┌──────────┐
     plus click  │  400m    │ (default, zoom ≥ 13)
     ───────────▶│ (default)│
                 └────┬─────┘
                      │ plus click
                 ┌────▼─────┐
                 │  800m    │
                 └────┬─────┘
                      │ plus click
                 ┌────▼─────┐
                 │  1600m   │ (max — no more expansion)
                 └──────────┘
```
State lives as `poiRadiusTier` local state in `MapViewport.tsx` (or lifted to parent if needed). The plus indicator is visible when a higher tier exists and zoom ≥ 13. POIs are filtered at render time by `poi.distanceMeters <= currentTier`.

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
