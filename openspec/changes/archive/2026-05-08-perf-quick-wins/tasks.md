## 1. Hoist Intl.NumberFormat to module scope

- [x] 1.1 `MapViewport.tsx:103` — hoist `formatRent` to module scope
- [x] 1.2 `App.tsx:39` — hoist `formatRent` to module scope
- [x] 1.3 `AddApartmentSheet.tsx:107` — hoist formatter
- [x] 1.4 `CompareSheet.tsx:53` — hoist formatter
- [x] 1.5 `ApartmentDetailsDialog.tsx:54` — hoist formatter
- [x] 1.6 `FilterPopover.tsx:49` — hoist formatter
- [x] 1.7 `apartment-data-table.tsx:43` — hoist formatter

## 2. Replace array.includes() with Set.has()

- [x] 2.1 `MapViewport.tsx:125` — compareIds.includes() → compareIdsSet.has()
- [x] 2.2 `AddApartmentSheet.tsx:129` — existingAddresses identity check
- [x] 2.3 `CompareSheet.tsx:47` — compare apartments dedup
- [x] 2.4 `ApartmentDetailsDialog.tsx:40` — amenities lookup
- [x] 2.5 `apartment-data-table.tsx:76` — refreshingIds Set pattern

## 3. Combine filter().map() into reduce()

- [x] 3.1 `MapViewport.tsx` — 3 instances (lines 439, 448, 510)
- [x] 3.2 `CompareSheet.tsx` — 5 instances (lines 259, 262, 265, 268, 275)
- [x] 3.3 `ApartmentDetailsDialog.tsx:315` — 1 instance
- [x] 3.4 `data-table.tsx:472` — 1 instance
- [x] 3.5 `apartment-data-table.tsx:381` — 1 instance

## 4. Format, type-check, verify

- [x] 4.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 4.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 4.3 Run `npx vitest run`
- [ ] 4.4 Run react-doctor scan — verify score improved from 75
