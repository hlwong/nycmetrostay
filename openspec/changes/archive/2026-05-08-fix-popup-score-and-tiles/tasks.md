## 1. Remove duplicate score badge from popup

- [ ] 1.1 In `MapViewport.tsx`, remove the `<Badge variant="secondary" className="px-2 py-0.5 text-[11px]">{apartment.searchFitScore}</Badge>` from MapPopup content (~lines 595-600)

## 2. Fix tile rendering z-index

- [ ] 2.1 In `MapViewport.tsx`, change MapContainer wrapper from `className="absolute inset-0 z-10"` to `className="absolute inset-0 z-0"` (Leafter tile pane uses z-200+, z-10 wrapper blocks tile interaction)

## 3. Format, type-check, verify

- [ ] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [ ] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [ ] 3.3 Run `npx vitest run`
- [ ] 3.4 Verify on `localhost:5173`: no score badge in popup, tiles render without gaps
