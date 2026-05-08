## 1. Fix Recenter button contrast

- [x] 1.1 In `MapViewport.tsx`, change Recenter `Button` from `variant="outline"` to `variant="secondary"`

## 2. Make POI Legend always visible

- [x] 2.1 Remove `showLegend` state declaration
- [x] 2.2 Remove `shouldShowLegend` computation
- [x] 2.3 Remove the `useEffect` fade-out timer
- [x] 2.4 Render `<POILegend />` unconditionally (remove `{showLegend && ...}` wrapper)

## 3. Format, type-check, verify

- [x] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 3.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 3.4 Verify on `localhost:5173`: Recenter button readable in dark theme, POI Legend always visible regardless of zoom/selection state
