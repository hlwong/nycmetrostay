## 1. Data source — populate nearbyPOIs in sample apartments

- [ ] 1.1 Add realistic mock `nearbyPOIs` data to each sample apartment in `frontend-v2/src/App.tsx` (or shared data file). Each apartment should have at least transit stops within 1600m, plus a mix of dining/shopping/parks/healthcare POIs.

## 2. Dependency — install react-leaflet-markercluster

- [ ] 2.1 Run `npm install react-leaflet-markercluster` (or equivalent package for shadcn-map integration). Verify build succeeds after install.

## 3. Transit POI clustering

- [ ] 3.1 Wrap transit POI markers in `<MapMarkerClusterGroup>` in `MapViewport.tsx`. Pass transit-colored markers into the cluster group.
- [ ] 3.2 Adjust cluster styling (icon colors, count badge) to match the dark/light theme.

## 4. Category POI rendering with limits

- [ ] 4.1 Render non-transit POI markers (dining, shopping, parks, healthcare) as individual colored circle markers.
- [ ] 4.2 Cap each non-transit category to 3 nearest POIs (by `distanceMeters`). Transit has no cap.

## 5. Radius tier expansion

- [ ] 5.1 Add `poiRadiusTier` local state to `MapViewport.tsx` (default `400`, max `1600`). Replace zoom-derived radius with this state.
- [ ] 5.2 Wire `onPlusClick` handler in `PinScoreDial` to `MapViewport` — clicking plus increments radius tier (400 → 800 → 1600). Implement progressive expansion: plus hides at max tier.

## 6. Transit labels at high zoom

- [ ] 6.1 Show transit POI name labels when zoom ≥ 14. Labels positioned adjacent to the dot marker.
- [ ] 6.2 Ensure no label overlap at high density — use a simple label-spacing heuristic or skip labeling for very close stations.

## 7. Category legend component

- [ ] 7.1 Create `POILegend.tsx` component: fixed-position bottom-left, shows colored circle swatch + category name per category. Compact vertical list.
- [ ] 7.2 Integrate legend into `MapViewport.tsx`. Render only when POIs are displayed for selected apartment.

## 8. Verify

- [ ] 8.1 Run `cd frontend-v2 && npm run build` — verify zero TypeScript errors.
- [ ] 8.2 Run `rtk openspec validate --type change poi-visualization-layer` — all spec requirements must pass.
- [ ] 8.3 Execute QA validation tasks — all POI interaction scenarios verified via Chrome DevTools MCP.
