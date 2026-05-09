## 1. Extract default prop values to module scope

- [ ] 1.1 `MapViewport.tsx:238` — move inline `[]` default to module-level `const EMPTY_ARRAY`
- [ ] 1.2 `map.tsx:349` — move inline `[]` default to module-level `const EMPTY_ARRAY`

## 2. Lazy state initialization

- [ ] 2.1 `MapViewport.tsx:256` — `useState(getZoomDefaultRadius(currentZoom))` → `useState(() => getZoomDefaultRadius(currentZoom))`
- [ ] 2.2 `map.tsx:759` — `useState(defaultLayerGroups)` → `useState(() => defaultLayerGroups)`

## 3. Typographic ellipsis

- [ ] 3.1 `App.tsx:50` — `"..."` → `"…"`
- [ ] 3.2 `ScoringConfigPanel.tsx:76` — `"..."` → `"…"`

## 4. Combine filter().map() → reduce()

- [ ] 4.1 `ApartmentDetailsDialog.tsx:316` — `.filter(Boolean).map()` → `.reduce()`

## 5. Format, type-check, verify

- [ ] 5.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 5.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 5.3 Run `npx vitest run`
- [ ] 5.4 Run react-doctor scan — verify score 81 → 83-85
