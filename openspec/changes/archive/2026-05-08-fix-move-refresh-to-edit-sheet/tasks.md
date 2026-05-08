## 1. Remove refresh buttons from DataTable

- [x] 1.1 In `apartment-data-table.tsx`, remove the "actions" column definition (id: "actions", the per-row refresh button + header bulk refresh button)
- [x] 1.2 Remove `refreshingIds` state (`useState<Set<number>>`) and all `setRefreshingIds` calls
- [x] 1.3 Remove imports: `refreshApartment`, `refreshBatch` from `@/api/client`, `ArrowCounterClockwise` from `@phosphor-icons/react`
- [x] 1.4 Remove the `Columns` dropdown filter reference to `column.id === "actions"` (if still present)

## 2. Add Refresh button to Edit sheet

- [x] 2.1 In `AddApartmentSheet.tsx`, add a "Refresh" button in edit mode that calls `refreshApartment(apartment.id, ["vendor", "geocode", "commute", "subway", "poi"])`
- [x] 2.2 Show loading spinner on button during refresh, disable when no apartment ID (create mode)
- [x] 2.3 Show toast on success ("Apartment refreshed") or error ("Refresh failed")

## 3. Format, type-check, verify

- [x] 3.1 Run `npx biome check --write src/` in `frontend-v2/`
- [x] 3.2 Run `npx tsc --noEmit` in `frontend-v2/`
- [x] 3.3 Run `npx vitest run` to ensure existing tests pass
- [ ] 3.4 Verify on `localhost:5173`: no refresh buttons in DataTable rows/header, Refresh button visible in edit mode of AddApartmentSheet, refresh triggers toast on success
