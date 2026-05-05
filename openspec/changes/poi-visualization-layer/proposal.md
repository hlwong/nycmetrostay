## Why

The map viewport currently renders apartment pins as score dials with no surrounding context about nearby points of interest. Users have no way to see what transit stations, restaurants, shops, parks, or healthcare facilities are within walking distance of a listing. POI context is a core differentiator for neighborhood evaluation — knowing "this apartment is 3 min from the L train and has 4 coffee shops within 400m" is a key decision factor that's currently invisible.

This change was split from `map-viewport-interaction` where the POI display layer was originally scoped. The core interaction model (selection, view mode, compare) shipped independently; POI visualization is now a focused follow-up.

## What Changes

- Nearby POI markers rendered on the map when an apartment pin is selected.
- Transit POIs (highest priority): unlimited count within current radius tier, clustered via `react-leaflet-markercluster` for NYC station density.
- Other categories (dining, shopping, parks, healthcare): 2–3 most popular per category, also subject to marker clustering.
- Three radius tiers: default 400m (~5 min walk), expandable to 800m and 1600m via plus (+) indicator on selected pin's score dial.
- Transit station name labels at zoom ≥ 14; other categories remain unlabeled dots.
- Fixed-position category color legend in bottom-left corner of map viewport.
- `nearbyPOIs` data populated in apartments — either via mock sample data for local development, or an Overpass API query wired through the backend's existing POI caching mechanism.

## Capabilities

### New Capabilities
- `poi-visualization`: defines POI marker display, clustering, radius tier expansion, transit labels, category legend, and data source integration for nearby points of interest on the map.

### Modified Capabilities
- (none — map data contract unchanged)

## Impact

- `frontend-v2/src/components/map/MapViewport.tsx` — wire `MapMarkerClusterGroup` for transit POIs, render per-category POI dots, wire plus-click to radius expansion, conditionally show transit labels at high zoom.
- `frontend-v2/src/components/map/PinScoreDial.tsx` — wire `onPlusClick` prop to actual radius expansion handler.
- `frontend-v2/src/components/map/POILegend.tsx` — new bottom-left legend component with category color swatches.
- `frontend-v2/src/components/map/MapViewport.tsx` (or new data hook) — populate `nearbyPOIs` on selected apartment from mock data or Overpass query.
- `frontend-v2/package.json` — add `react-leaflet-markercluster` dependency.
- `frontend-v2/src/index.css` — POI legend fixed positioning styles.
