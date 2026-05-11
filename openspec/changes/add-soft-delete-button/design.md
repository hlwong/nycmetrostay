## Context

The backend already supports soft-delete via `workflow_status = 'deleted'`. The `ListApartments` query excludes deleted rows. The only missing piece is a UI affordance to trigger it. Currently the `ApartmentDetailsDialog` is read-only — users must manually PATCH with `workflowStatus: "deleted"` to remove an apartment.

## Goals / Non-Goals

**Goals:**

- Add a "Delete apartment" button in the `ApartmentDetailsDialog` footer
- Show a confirmation dialog before executing the delete
- On confirm, PATCH `workflowStatus: "deleted"` via existing `saveApartment` API
- Close the details dialog and show toast on success
- Table automatically excludes deleted apartments on next fetch

**Non-Goals:**

- No undo / recycle bin — once deleted, recovery requires direct DB access
- No batch delete (select multiple rows)
- No backend changes — soft delete infrastructure already exists
- No hard delete (row removal)

## Decisions

### 1. Button placement: Dialog footer

**Chosen:** Add a "Delete" button in the `DialogFooter` alongside the existing "Close" button, styled as `variant="destructive"`.

**Alternatives considered:**

- **Action bar button**: Requires row selection state, adds complexity. The details dialog already has the apartment context.
- **Row-level context menu**: Overkill for a single action; adds right-click dependency.
- **Edit sheet / status dropdown**: The user explicitly wants to avoid this pattern.

### 2. Confirmation pattern: shadcn AlertDialog

**Chosen:** Use shadcn's `AlertDialog` component for the confirmation step. It provides a native-looking modal with title, description, cancel, and destructive action button.

**Alternatives considered:**

- **window.confirm**: Browser-native but unstyled, inconsistent with rest of UI.
- **Toast with undo**: Requires backend undo support (out of scope).
- **No confirmation**: Risky — accidental clicks on a destructive action.

### 3. API call: Reuse existing `saveApartment` with `isNew=false`

**Chosen:** Call `saveApartment({ id, workflowStatus: "deleted" }, false)` — the existing PATCH endpoint handles `workflowStatus` updates. No new endpoint needed.

**Alternatives considered:**

- **New `DELETE /api/apartments/:id` endpoint**: Backend change for a status update that already works. Unnecessary.
- **New `softDeleteApartment(id)` convenience wrapper**: Could wrap the PATCH call for readability, but adds indirection with no new behavior.

### 4. Toast notification: sonner

**Chosen:** Use the existing `toast` from `sonner` (already imported in `ApartmentDetailsDialog`).

## Risks / Trade-offs

- **[Risk] Accidental deletion** → Mitigated by AlertDialog confirmation step
- **[Risk] No undo path** → Users informed via confirmation dialog copy ("This cannot be undone"). Acceptable trade-off given existing soft-delete architecture already lacks restore
- **[Risk] Deleted apartments still in DB** → Existing behavior; `workflow_status='deleted'` rows excluded from `ListApartments`. No new risk
