## 1. Backend: Remove shopping catch-all classification

- [ ] 1.1 Remove `shop != "" && shop != "supermarket" && shop != "grocery" && shop != "convenience" && shop != "books"` → `"shopping"` fallback from `classifyPOI()` in `backend/internal/integrations/poi.go`
- [ ] 1.2 Remove `"Shopping"` from `categoryFallbacks` slice in `backend/internal/integrations/poi.go`
- [ ] 1.3 Update test: remove `"shopping should resolve"` case from `TestShouldResolvePlaceIDExcludesTransitTypes`, add unrecognized shop → `""` regression test to `TestClassifyPOISeparatesCoffeeAndBar` (test `classifyPOI(map[string]string{"shop": "clothes"})` returns empty string)
- [ ] 1.4 Run `go build ./...` and `go vet ./...` to verify backend compiles cleanly

## 2. Frontend: Update POI constants

- [ ] 2.1 Remove `shopping` and `supermarket` entries from `POI_COLORS`, `CATEGORY_LABELS`, and `POI_ICONS` in `frontend-v2/src/lib/poi-constants.ts`
- [ ] 2.2 Remove unused `StorefrontIcon` import from `poi-constants.ts` if no longer referenced (`ShoppingCartIcon` cleanup deferred to task 4.2)

## 3. Frontend: Refactor map category groups

- [ ] 3.1 Rename `shopping` group → `grocery` with label `"Grocery"` in `categoryGroups` within `frontend-v2/src/components/map/MapViewport.tsx`
- [ ] 3.2 Narrow type routing: only `grocery` and `bodega` route to the "Grocery" group (remove `shopping` and `supermarket`)
- [ ] 3.3 Remove catch-all `else` clause that routes `library`, `museum`, `bookstore`, `airport` into the shopping/grocery group — let these fall to the final `else` (dining) or be excluded

## 4. Frontend: Update POI legend

- [ ] 4.1 Remove `shopping` entry from `LEGEND_ITEMS` in `frontend-v2/src/components/map/POILegend.tsx`
- [ ] 4.2 Remove `ShoppingCartIcon` import from both `POILegend.tsx` and `poi-constants.ts` (no longer used after legend item removal; grocery uses `BasketIcon`, bodega uses `StorefrontIcon`)

## 5. Validation

- [ ] 5.1 Run `npx biome check --write frontend-v2/src/` to format and lint TypeScript files
- [ ] 5.2 Run `npx tsc --noEmit` from `frontend-v2/` to verify type checking
- [ ] 5.3 Run `go build ./...` from `backend/` to verify backend build
- [ ] 5.4 Run `openspec validate --all` to verify specs pass
- [ ] 5.5 Run `openspec-diff` to verify no spec-vs-implementation drift
