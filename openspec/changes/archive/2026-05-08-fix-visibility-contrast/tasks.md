## 1. Map Recenter button

- [x] 1.1 In `MapViewport.tsx`, change the Recenter `Button` from `variant="outline"` to `variant="secondary"` with explicit `className="bg-background/90 shadow-sm"` to ensure solid dark fill on map surface

## 2. Compare badge visual container

- [x] 2.1 In `apartment-data-table.tsx`, change the "X/3 compared" `Badge` from `variant="outline"` to `variant="secondary"`

## 3. Sort indicator arrow opacity

- [x] 3.1 In `apartment-data-table.tsx`, in the `SortHeader` component, change `<CaretUpDown className="size-3 text-muted-foreground/40" />` to `text-muted-foreground/60`

## 4. Pin score dial contrast

- [x] 4.1 In `PinScoreDial.tsx`, update the color interpolation stops to lower lightness in the yellow-green range:
  - `{ pos: 30, h: 25, s: 85, l: 42 }` (was 55)
  - `{ pos: 60, h: 50, s: 85, l: 36 }` (was 48)
  - `{ pos: 100, h: 120, s: 70, l: 34 }` (was 42)

## 5. Transit and borough label opacity

- [x] 5.1 In `apartment-data-table.tsx`, change transit cell text from `className="whitespace-nowrap text-muted-foreground text-xs"` to `className="whitespace-nowrap text-muted-foreground/70 text-xs"`
- [x] 5.2 In `apartment-data-table.tsx`, change borough sub-label from `className="text-muted-foreground text-xs"` to `className="text-muted-foreground/70 text-xs"`

## 6. Format, type-check, verify

- [x] 6.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 6.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 6.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 6.4 Verify visually on `localhost:5173`: Recenter button visible, compare badge distinct, sort arrows visible, pin scores readable, transit labels brighter
