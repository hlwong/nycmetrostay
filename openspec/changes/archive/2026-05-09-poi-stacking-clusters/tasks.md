## 1. Cluster group wrapping

- [ ] 1.1 Generalize `poiLayerGroups` useMemo: remove `isTransit` conditional, wrap all categories in `MapMarkerClusterGroup` with category-specific `maxClusterRadius` (60 for transit, 30 for non-transit)
- [ ] 1.2 Pass `group.color` to each cluster group's `icon` callback so cluster badges match the category color (orange Dining, purple Shopping, green Parks, red Healthcare, green Pharmacy)

## 2. TypeScript check and lint

- [ ] 2.1 Run `tsc --noEmit` to verify no type errors introduced
- [ ] 2.2 Run Biome lint to verify no warnings

## 3. Test and format

- [ ] 3.1 Update `MapViewport.test.tsx` for any DOM structure changes (cluster groups wrap children)
- [ ] 3.2 Run `npm test -- --run` to confirm all tests pass
- [ ] 3.3 Run Biome format and gofmt (if applicable)

## 4. QA validation

- [ ] 4.1 QA: verify POI clusters appear for same-location markers in each non-transit category
