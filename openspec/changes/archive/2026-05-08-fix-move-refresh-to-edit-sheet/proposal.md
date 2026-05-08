## Why

Per-row refresh buttons clutter the DataTable with a persistent action that belongs in the edit workflow. The bulk "Refresh all" button risks unnecessary API calls and associated fees for a small app. Refresh should be an explicit per-apartment action available when editing.

## What Changes

- Remove per-row refresh buttons (circular arrow icon) from DataTable rows
- Remove bulk "Refresh all" button from DataTable header actions column
- Remove the "actions" column entirely from the table (no remaining content)
- Add a "Refresh" button to the AddApartmentSheet (edit/create mode) that calls `refreshApartment(id, domains)`

## Capabilities

### New Capabilities

<!-- None. -->

### Modified Capabilities

- `data-table-action-bar`: Refresh buttons removed from table — bulk refresh and per-row refresh are no longer available in the DataTable. The "actions" column is removed entirely.
- `frontend-v2-ui-controls`: AddApartmentSheet gains a Refresh button in edit mode for explicit per-apartment data refresh.

## Impact

- **Frontend files**: `apartment-data-table.tsx`, `AddApartmentSheet.tsx`
- **Removes**: `refreshApartment`, `refreshBatch` imports from DataTable, "actions" column definition, `refreshingIds` state, bulk refresh handler
- **No API, backend, or database changes**
