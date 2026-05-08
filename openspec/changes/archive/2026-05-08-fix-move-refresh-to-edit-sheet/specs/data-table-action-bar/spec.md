# data-table-action-bar Delta Spec

## REMOVED Requirements

### Requirement: DataTable SHALL have per-row refresh buttons

**Reason:** Per-row refresh buttons clutter the table with a persistent action that belongs in the edit workflow. Refresh is a data-quality action performed when editing apartment details, not while browsing. The "actions" column (refresh buttons) is removed from the table entirely.

**Migration:** Refresh functionality moves to the AddApartmentSheet in edit mode. The "actions" column is removed — no per-row or bulk refresh buttons remain in the DataTable. Column visibility dropdown no longer includes an "Actions" option.

### Requirement: DataTable SHALL have a bulk refresh button

**Reason:** Bulk "Refresh all visible" risks unnecessary API calls and associated costs for a small app. Individual per-apartment refresh in the edit sheet provides explicit, intentional data refresh without the risk of accidental mass API usage.

**Migration:** No bulk refresh replaces this. Users refresh apartments individually via the Edit sheet.
