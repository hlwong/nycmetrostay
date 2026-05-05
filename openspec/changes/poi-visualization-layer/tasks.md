## 1. Data source — generateMockNearbyPOIs function

- [x] 1.1 Create `frontend-v2/src/components/map/mock-poi-data.ts` with:
  - `generateMockNearbyPOIs(lat, lng)` pure function using coordinate hash as seed
  - Transit lookup table mapping coord ranges → station names (8 NYC station clusters)
  - Per-category name pools (dining, shopping, parks, healthcare)
  - Distance assignment respecting radius tier boundaries (400m, 800m, 1600m)
  - Category limits: transit unlimited, others 2-3 per tier
- [x] 1.2 Wire `generateMockNearbyPOIs()` into each sample apartment's initialization so `nearbyPOIs` is populated on mount.

## 2. Transit POI clustering (deps already installed)

- [x] 2.1 Import and wrap transit POI markers in `<MapMarkerClusterGroup>` in `MapViewport.tsx`. Non-transit POIs remain as individual `<POICircleMarker>`. POI rendering gated at zoom ≥ 13 (clean overview at low zoom). POI markers use `pane="overlay"` so apartment pins stay on top.
- [x] 2.2 Adjust cluster icon styling (count badge colors, polygon outline) via Tailwind semantic classes (`fill-foreground/20 stroke-foreground/40`).

## 3. Category limits

- [x] 3.1 Add filtering in the `nearbyPOIs` useMemo: cap non-transit categories to 3 nearest (by `distanceMeters`). Transit has no cap.

## 4. Radius tier — hybrid zoom + interactive expansion

- [x] 4.1 Add `poiRadiusTier` local state to `MapViewport.tsx` (default `400`, max `1600`). Initial value respects zoom: <13→400, 13-14→800, ≥14→1600.
- [x] 4.2 Wire `onPlusClick` from `PinScoreDial` — increments tier (400→800→1600). Once user clicks [+], state is manual via `radiusIsManual` flag.
- [x] 4.3 Reset to zoom-derived default when `selectedApartmentId` changes (selection change).

## 5. Transit labels at high zoom

- [x] 5.1 Show transit POI name labels when zoom ≥ 14. Labels as `<span>` adjacent to dot marker via `showLabel` prop. Only transit gets labels; non-transit remain unlabeled.

## 6. Category legend component

- [x] 6.1 Create `POILegend.tsx` component: fixed-position bottom-left (`bottom-3 left-3 z-20`), `bg-popover/90 backdrop-blur-sm` for theme compat. Shows colored circle swatch + category name per category in compact vertical list.
- [x] 6.2 Integrate legend into `MapViewport.tsx`. Renders only when POIs are displayed (selected apartment has nearbyPOIs and pins visible).

## 7. Verify

- [x] 7.1 Run `cd frontend-v2 && npm run build` — verified zero TypeScript errors.
- [x] 7.2 Run `rtk openspec validate --type change poi-visualization-layer` — all spec requirements pass.
- [x] 7.3 Execute QA validation tasks — all POI interaction scenarios verified via Chrome DevTools MCP. 14 scenarios across 5 phases: mock generator populates data, transit cluster + labels render, non-transit capped at 3, legend in bottom-left, dark theme OK, build clean, spec valid.
