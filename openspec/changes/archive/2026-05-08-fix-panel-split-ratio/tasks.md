## 1. Revert to correct Panel props

- [ ] 1.1 Revert map Panel `size` → `defaultSize={panelSizes[0]}` (v4 has no `size`)
- [ ] 1.2 Revert table Panel `size` → `defaultSize={panelSizes[1]}`
- [ ] 1.3 Remove any `autoSaveId` or `onLayout` props (don't exist in v4.11.0)

## 2. Add PanelGroup onLayoutChanged

- [ ] 2.1 Add `onLayoutChanged={(layout) => setPanelSizes(Object.values(layout))}` to ResizablePanelGroup
- [ ] 2.2 Remove per-panel `onResize` callbacks (replaced by group-level onLayoutChanged)
- [ ] 2.3 Verify `minSize={20}` on both panels, no `maxSize` on map panel

## 3. Format, type-check, verify

- [ ] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 3.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 3.4 Verify on `localhost:5173`: map panel renders at ~60% height, handle visible, drag resizes, no console errors
