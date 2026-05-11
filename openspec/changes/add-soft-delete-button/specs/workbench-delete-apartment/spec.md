# workbench-delete-apartment Specification

## Purpose

Allow users to soft-delete an apartment from the workbench details dialog with a confirmation step, setting the workflow status to "deleted" so it no longer appears in the data table.

## ADDED Requirements

### Requirement: Apartment details dialog SHALL have a delete button

The `ApartmentDetailsDialog` SHALL include a "Delete apartment" button in the dialog footer. The button SHALL use a destructive visual variant to signal the irreversible nature of the action.

#### Scenario: Delete button visible in details dialog

- **WHEN** the `ApartmentDetailsDialog` is open for any apartment
- **THEN** a "Delete apartment" button SHALL be visible in the dialog footer alongside the "Close" button
- **AND** the button SHALL render with `variant="destructive"`

### Requirement: Delete action SHALL require confirmation

Clicking the "Delete apartment" button SHALL open a confirmation dialog before executing the soft delete. The confirmation dialog SHALL clearly communicate that the action is irreversible through the UI.

#### Scenario: Confirmation dialog appears on delete click

- **WHEN** the user clicks the "Delete apartment" button in the details dialog
- **THEN** an `AlertDialog` SHALL open with a title indicating the action (e.g., "Delete apartment")
- **AND** the dialog SHALL include a description warning that the apartment will be removed from the table
- **AND** the dialog SHALL have "Cancel" and "Delete" action buttons

#### Scenario: Cancel dismisses confirmation without deleting

- **WHEN** the confirmation dialog is open
- **AND** the user clicks "Cancel"
- **THEN** the confirmation dialog SHALL close
- **AND** the apartment SHALL NOT be deleted
- **AND** the details dialog SHALL remain open

### Requirement: Confirm SHALL soft-delete the apartment

Confirming the delete SHALL set the apartment's `workflowStatus` to `"deleted"` via the existing PATCH endpoint, close the details dialog, and notify the user.

#### Scenario: Confirm deletes and closes dialog

- **WHEN** the user clicks "Delete" in the confirmation dialog
- **THEN** the system SHALL call `saveApartment({ id, workflowStatus: "deleted" }, false)` for the current apartment
- **AND** the details dialog SHALL close
- **AND** a toast notification SHALL appear confirming the deletion

#### Scenario: Deleted apartment excluded from table

- **WHEN** an apartment's `workflowStatus` is `"deleted"`
- **AND** the apartment list is fetched
- **THEN** the deleted apartment SHALL NOT appear in the data table rows

#### Scenario: Delete failure handled gracefully

- **WHEN** the PATCH request to soft-delete fails (network error, server error)
- **THEN** a toast notification SHALL display the error
- **AND** the details dialog SHALL remain open
- **AND** the apartment SHALL NOT be deleted
