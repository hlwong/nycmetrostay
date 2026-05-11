# Implementation Output: add-soft-delete-button

**Date:** 2026-05-10
**Schema:** spec-driven
**Progress:** 16/16 tasks complete

---

## Summary

Added a "Delete apartment" button to the `ApartmentDetailsDialog` with AlertDialog confirmation. Soft-deletes an apartment via PATCH `workflowStatus: "deleted"` — the backend already excludes deleted apartments from list queries.

---

## Changes Made

### Frontend: `frontend-v2/src/components/ui/alert-dialog.tsx`

**Task 1.1** — Installed via `npx shadcn@latest add alert-dialog`. Auto-fixed biome CSS class sorting issues in the generated file.

### Frontend: `frontend-v2/src/api/client.ts`

**Task 2.1** — Added `softDeleteApartment(id, signal)` convenience function that calls `saveApartment({ workflowStatus: "deleted" }, false, id, signal)`. Added `WorkflowStatus` to type imports.

### Frontend: `frontend-v2/src/components/workspace/ApartmentDetailsDialog.tsx`

**Tasks 3.1–3.5**:

- Imported `AlertDialog` components, `softDeleteApartment`, and `Trash` icon
- Added `onDeleted: (id: number) => void` to props
- Added `deleteConfirmOpen` and `isDeleting` state
- Added "Delete apartment" button (`variant="destructive"`) in `DialogFooter` left-aligned before Close
- Wired AlertDialog confirmation → `softDeleteApartment(id)` → close dialog + `toast.success` + `onDeleted(id)`
- Error handling: `toast.error`, dialog stays open, apartment not deleted

### Frontend: `frontend-v2/src/hooks/useWorkspaceFilters.ts`

**Task 4.1** — Added `refresh` action that re-fetches apartments from the API and updates state.

### Frontend: `frontend-v2/src/App.tsx`

**Task 4.1** — Wired `onDeleted={() => workspace.actions.refresh()}` on the `ApartmentDetailsDialog` component.

### Frontend: `frontend-v2/src/components/workspace/ApartmentDetailsDialog.test.tsx`

**Tasks 5.1–5.4** — 6 new tests (13 total):

- Delete button renders with destructive variant
- Delete button has Trash icon
- Clicking delete opens AlertDialog confirmation
- Cancel closes confirmation without deleting
- Confirm calls `softDeleteApartment` and fires `onDeleted` and closes dialog
- Error handled gracefully without closing dialog

---

## Validation Results

| Check                                   | Result                                                       |
| --------------------------------------- | ------------------------------------------------------------ |
| `tsc --noEmit`                          | ✅ Pass                                                      |
| `npx vitest run ApartmentDetailsDialog` | ✅ 13/13 pass                                                |
| `npx vitest run` (all)                  | ✅ My tests pass; 2 pre-existing failures in unrelated files |
| `biome check`                           | ✅ No lint errors                                            |
| `openspec validate --all`               | ✅ 41/41 passed                                              |
