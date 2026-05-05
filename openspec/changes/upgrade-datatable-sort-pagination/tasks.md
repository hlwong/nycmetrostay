## 1. Create ApartmentDataTable component

- [x] 1.1 Create `frontend-v2/src/components/apartment-data-table.tsx` with `@tanstack/react-table` column definitions for Apartment model fields (Address, Neighborhood, Rent, Beds, Baths, Sqft, Score, Status).
- [x] 1.2 Implement sortable column headers using `getSortedRowModel` — first click ascending, second click descending, third click clears sort.
- [x] 1.3 Add sort direction visual indicators (↑/↓ for active, ↕ on hover for inactive).
- [x] 1.4 Add pagination using `getPaginationRowModel` with default page size of 10 and Previous/Next controls.
- [x] 1.5 Integrate compare checkbox column with existing 3-item limit logic.

## 2. Wire component into App.tsx

- [x] 2.1 Replace `ApartmentTable` function in App.tsx with import of `ApartmentDataTable`, passing the same props (data, selectedId, compareSelectedIds, onSelect, onCompare, onAddApartment, onEditApartment, onOpenDetails, dockOpen).
- [x] 2.2 Remove the old inline `ApartmentTable` function from App.tsx.

## 3. Verify

- [x] 3.1 Run `cd frontend-v2 && npx tsc --noEmit` — zero TypeScript errors.
- [x] 3.2 Run `cd frontend-v2 && npx biome check --write src/` — clean.
- [x] 3.3 Run `cd frontend-v2 && npm run build` — clean build.
- [x] 3.4 Run `rtk openspec validate --all` — all pass.

## 4. QA Validation

- [x] 4.1 Execute QA scenarios: column sort toggle, sort indicator, pagination controls (or skip if insufficient rows).
  ✓ QA-S01: Column sort ascending/descending verified (Rent $3,310→$5,125 ascending, $5,125→$3,310 descending). No console errors.
  ✓ QA-S02: Sort indicators appear on active column (↑/↓ icons).
  ✓ QA-S03: Only one active sort column at a time.
  ✓ QA-S04/S05: Pagination not tested — only 5 rows, below 10-row page size threshold.

## 5. Commit

- [x] 5.1 Commit with `feat(frontend): replace ApartmentTable with sortable+paginated ApartmentDataTable using @tanstack/react-table`
