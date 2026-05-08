## 1. Fix fetchMapData response unwrapping

- [x] 1.1 In `MapViewport.tsx`, destructure `{ data }` from both `fetchMapData()` call sites
- [x] 1.2 Use `data` instead of `items` in array checks and loop

## 2. Fix MapLayers state sync

- [ ] 2.1 In `ui/map.tsx`, in `MapLayers()`, add `useEffect` to sync `activeLayerGroups` with `defaultLayerGroups`:
  ```js
  useEffect(() => {
      setActiveLayerGroups(defaultLayerGroups)
  }, [defaultLayerGroups])
  ```

## 3. Format, type-check, verify

- [ ] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 3.3 Run `npx vitest run`
- [ ] 3.4 Verify on `localhost:5173`: select apartment, zoom ≥13, POI markers visible
