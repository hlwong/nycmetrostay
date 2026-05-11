## Why

The only way to remove an apartment is to PATCH its `workflowStatus` to `"deleted"` — there is no delete button anywhere in the UI. Users need an explicit, discoverable "Delete" action in the apartment details dialog that soft-deletes (sets workflow status to deleted) with a confirmation step, rather than requiring them to open a raw update form and change a status dropdown.

## What Changes

- Add a "Delete apartment" button to the `ApartmentDetailsDialog` footer
- Show a confirmation dialog before soft-deleting
- On confirm, call PATCH with `workflowStatus: "deleted"` and close the details dialog
- Show toast notification on success
- Add `softDeleteApartment(id)` convenience function to the frontend API client
- Backend requires no changes — `workflow_status = 'deleted'` is already a valid status and excluded from `ListApartments`

## Capabilities

### New Capabilities

- `workbench-delete-apartment`: Soft-delete an apartment from the workbench details dialog with confirmation

### Modified Capabilities

<!-- None. Backend store-persistence already supports workflow_status='deleted'. Frontend table already filters deleted rows. -->

## Impact

- **Frontend**: `ApartmentDetailsDialog.tsx` (new delete button + confirmation), `client.ts` (new `softDeleteApartment` function)
- **Backend**: No changes needed — soft delete via `workflow_status = 'deleted'` already implemented
- **Data**: No schema changes; `deleted` is already a valid `WorkflowStatus` value excluded from list queries
