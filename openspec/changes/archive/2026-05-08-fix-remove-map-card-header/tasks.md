## 1. Strip Card wrapper from MapViewport

- [x] 1.1 In `MapViewport.tsx`, remove the `<CardHeader>` block (lines ~517-522) containing "Map viewport" title + "Interactive map view" subtitle
- [x] 1.2 Replace `<Card className="flex h-full flex-col overflow-hidden">` with `<div className="flex h-full flex-col">`
- [x] 1.3 Replace `<CardContent className="relative min-h-96 flex-1 p-0">` with `<div className="relative flex-1">`
- [x] 1.4 Remove unused imports: `Card`, `CardContent`, `CardHeader`, `CardTitle`, `CardDescription`

## 2. Format, type-check, verify

- [x] 2.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 2.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 2.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 2.4 Verify on `localhost:5173`: no "Map viewport" text, no Card wrapper (shadow/radius/border), no min-h-96 constraint, map fills panel
