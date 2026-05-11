# QA Validation Tasks — add-soft-delete-button

**Generated:** 2026-05-10
**Source:** `openspec/changes/add-soft-delete-button/specs/workbench-delete-apartment/spec.md`
**Frontend URL:** `http://localhost:5173/`
**Viewport:** Desktop only

---

## Phase 1 — Delete button and confirmation

### QA-01: Delete button visible in details dialog

Source: `specs/workbench-delete-apartment/spec.md` → "Apartment details dialog SHALL have a delete button" → "Delete button visible in details dialog"
Interaction type: click
MCP tools: `take_snapshot`, `click(uid)`, `take_screenshot`
Steps: 1. Navigate to localhost:5173 (or reload if already loaded) 2. Double-click any apartment row to open `ApartmentDetailsDialog` 3. `take_snapshot` → verify "Delete apartment" button exists in the a11y tree inside DialogFooter 4. Verify button has `variant="destructive"` styling (verify via class or color attribute in snapshot) 5. `take_screenshot` → capture evidence
Expected: "Delete apartment" button SHALL be visible in the dialog footer alongside the "Close" button, with destructive variant
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-02: Confirmation dialog appears on delete click

Source: `specs/workbench-delete-apartment/spec.md` → "Delete action SHALL require confirmation" → "Confirmation dialog appears on delete click"
Interaction type: click
MCP tools: `take_snapshot`, `click(uid)`, `take_screenshot`
Steps: 1. With details dialog open, `take_snapshot` → get uid for "Delete apartment" button 2. `click(uid)` → click delete button 3. Wait 300ms (AlertDialog animation) 4. `take_snapshot` → verify AlertDialog appeared with title "Delete apartment" and description warning 5. Verify "Cancel" and "Delete" action buttons present 6. `take_screenshot` → capture evidence
Expected: AlertDialog SHALL open with title, warning description, Cancel and Delete buttons
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-03: Cancel dismisses confirmation without deleting

Source: `specs/workbench-delete-apartment/spec.md` → "Delete action SHALL require confirmation" → "Cancel dismisses confirmation without deleting"
Interaction type: click
MCP tools: `take_snapshot`, `click(uid)`, `take_screenshot`
Steps: 1. With confirmation AlertDialog open (from QA-02), `take_snapshot` → get uid for "Cancel" button 2. `click(uid)` → click Cancel 3. Wait 300ms 4. `take_snapshot` → verify AlertDialog is gone from a11y tree 5. Verify details dialog is still open (apartment name still in tree) 6. `take_screenshot` → capture evidence
Expected: Confirmation dialog SHALL close, apartment SHALL NOT be deleted, details dialog SHALL remain open
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Phase 2 — Soft delete execution

### QA-04: Confirm deletes and closes dialog

Source: `specs/workbench-delete-apartment/spec.md` → "Confirm SHALL soft-delete the apartment" → "Confirm deletes and closes dialog"
Interaction type: click
MCP tools: `take_snapshot`, `click(uid)`, `wait_for`, `list_network_requests`, `take_screenshot`
Steps: 1. Re-open details dialog and click "Delete apartment" 2. On confirmation AlertDialog, `click` the "Delete" button 3. Wait for PATCH request to complete (monitor `list_network_requests` for PATCH /api/apartments/:id) 4. `take_snapshot` → verify details dialog is closed (not in a11y tree) 5. `take_snapshot` → verify toast notification appeared with success message 6. `take_screenshot` → capture evidence
Expected: System SHALL call PATCH, details dialog SHALL close, toast notification SHALL appear
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-05: Deleted apartment excluded from table

Source: `specs/workbench-delete-apartment/spec.md` → "Confirm SHALL soft-delete the apartment" → "Deleted apartment excluded from table"
Interaction type: state verification
MCP tools: `take_snapshot`, `evaluate_script`
Steps: 1. After QA-04 completes, note the apartment address that was deleted 2. `take_snapshot` → verify the deleted apartment's address is NOT present in the data table rows 3. `evaluate_script` → verify table row count decreased by 1 (if previously counted) 4. `take_screenshot` → capture evidence
Expected: Deleted apartment SHALL NOT appear in data table rows
Actual: _(filled during execution)_
Verdict: PASS / FAIL

### QA-06: Delete failure handled gracefully

Source: `specs/workbench-delete-apartment/spec.md` → "Confirm SHALL soft-delete the apartment" → "Delete failure handled gracefully"
Interaction type: network
MCP tools: `emulate`, `take_snapshot`, `click(uid)`, `list_console_messages`, `take_screenshot`
Steps: 1. `emulate(networkConditions="Offline")` → simulate network failure 2. Open another apartment's details dialog, click "Delete apartment" 3. Confirm deletion 4. Wait 2s for PATCH to fail 5. `take_snapshot` → verify error toast appeared 6. Verify details dialog is still open (apartment not deleted) 7. `list_console_messages(types=["error","warn"])` → check for error details 8. `emulate()` → clear network emulation 9. `take_screenshot` → capture evidence
Expected: Error toast SHALL display, details dialog SHALL remain open, apartment SHALL NOT be deleted
Actual: _(filled during execution)_
Verdict: PASS / FAIL

---

## Summary

**Total scenarios:** 6 (QA-01 through QA-06)
**Phases:** 2 (Delete button and confirmation, Soft delete execution)

---

**Note:** All interactions are DOM-based (buttons, dialogs, toasts in a11y tree). No canvas/SVG elements involved.
