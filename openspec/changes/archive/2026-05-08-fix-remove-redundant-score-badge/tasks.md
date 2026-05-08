## 1. Remove score badge overlay (top-right)

- [x] 1.1 In `MapViewport.tsx`, remove the score badge overlay at `top-3 right-3` (~lines 745-750)

## 2. Remove score badge from popup

- [x] 2.1 In `MapViewport.tsx`, remove the `<Badge variant="secondary">{apartment.searchFitScore}</Badge>` from the MapPopup (~lines 610-614)

## 3. Format, type-check, verify

- [x] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 3.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 3.4 Verify on `localhost:5173`: no score badge on map overlay OR in popup; pin dial and table column still show score
