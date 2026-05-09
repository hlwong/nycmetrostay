## 1. Fix SVG fill on overlay elements

- [ ] 1.1 In `ui/map.tsx`, replace `fill-foreground` → `fill-none` on these lines:
  - Line 597 (MapCircle className)
  - Line 600 (MapCircleMarker className)
  - Line 638 (MapPolygon options)
  - Line 653 (MarkerCluster polygon options)
  - Line 668 (MapPolyline options — MAIN FIX)
  - Line 683 (MapRectangle options)
  - Line 698 (MapMarkerClusterGroup polygon options)
- [ ] 1.2 Keep `fill-foreground` on line 760 (marker diamond icon — intentional fill for pin shape)

## 2. Format, type-check, verify

- [ ] 2.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 2.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 2.3 Run `npx vitest run`
- [ ] 2.4 Verify on `localhost:5173`: route polylines render as lines only (no white fill), no white patches obscuring map tiles
