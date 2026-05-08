## 1. Remove MapLocateControl

- [x] 1.1 In `MapViewport.tsx`, remove `MapLocateControl` import
- [x] 1.2 In `MapViewport.tsx`, remove `<MapLocateControl>` JSX element from bottom-right position
- [x] 1.3 Verify final control layout: Zoom ± (top-left), Fullscreen (top-right), Recenter (bottom-left), no empty bottom-right position

## 2. Format, type-check, verify

- [x] 2.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 2.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 2.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 2.4 Verify on `localhost:5173`: no Locate button on map, other controls positioned correctly without overlap
