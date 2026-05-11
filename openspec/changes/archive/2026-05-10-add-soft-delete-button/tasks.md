## 1. Frontend — Add AlertDialog component

- [x] 1.1 Install shadcn `alert-dialog` component via `npx shadcn@latest add alert-dialog`

## 2. Frontend — API Client

- [x] 2.1 Add `softDeleteApartment(id: number)` function to `client.ts` that calls `saveApartment({ id, workflowStatus: "deleted" }, false)`

## 3. Frontend — Delete Button in Details Dialog

- [x] 3.1 Import `AlertDialog` components and `softDeleteApartment` into `ApartmentDetailsDialog.tsx`
- [x] 3.2 Add `onDeleted` callback prop to `ApartmentDetailsDialogProps` so parent can trigger table refresh
- [x] 3.3 Add "Delete apartment" button (variant="destructive") to `DialogFooter`, left-aligned before the Close button
- [x] 3.4 Wire delete button → AlertDialog confirmation → `softDeleteApartment(id)` → close dialog + toast success
- [x] 3.5 Handle error case: toast error, keep dialog open, do not delete

## 4. Frontend — Wire Parent Refresh

- [x] 4.1 In the parent component that renders `ApartmentDetailsDialog`, pass `onDeleted` callback that triggers apartment list refetch
- [x] 4.2 Verify deleted apartment disappears from table after delete + refetch

## 5. Testing

- [x] 5.1 Add unit test: delete button renders with destructive variant when dialog is open
- [x] 5.2 Add unit test: clicking delete opens AlertDialog confirmation
- [x] 5.3 Add unit test: confirming delete calls `softDeleteApartment` and fires `onDeleted`
- [x] 5.4 Add unit test: canceling confirmation does not delete and keeps dialog open

## 6. Validation

- [x] 6.1 `tsc --noEmit` — no type errors
- [x] 6.2 `npx vitest run` — all tests pass
- [x] 6.3 `biome check` — no lint errors
- [x] 6.4 `openspec validate --all` — all specs pass
- [ ] 6.5 Manual: Open apartment details → click Delete → confirm → verify dialog closes, toast appears, apartment gone from table
