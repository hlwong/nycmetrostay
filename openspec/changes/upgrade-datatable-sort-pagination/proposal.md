## Why

The apartment datatable in the workspace uses basic `<Table>` components with static column headers. Users can only sort via the dropdown, there are no sort indicators on columns, and pagination is missing entirely. This makes the table feel less polished compared to the rest of the UI. The `@tanstack/react-table` library is already installed, and `src/components/data-table.tsx` demonstrates the pattern — but the apartment table doesn't use it.

## What Changes

- Replace the inline `ApartmentTable` component in `App.tsx` with a dedicated `ApartmentDataTable` component using `@tanstack/react-table`.
- Add click-to-sort column headers with sort direction arrows (↕ ascending/descending).
- Add pagination controls (page nav, page size selector) when listings exceed page size.
- Keep all existing UI: collapsible dock, Add/Edit buttons, compare checkboxes, "Compare checked" button, row selection limit of 3.

## Capabilities

### New Capabilities
- `apartment-data-table`: Defines expected behavior for the apartment datatable including sortable column headers and pagination.

### Modified Capabilities
- *(none — no existing spec requirements change)*

## Impact

- `frontend-v2/src/App.tsx` — Replace `ApartmentTable` function with import of new component.
- `frontend-v2/src/components/apartment-data-table.tsx` — New component using `@tanstack/react-table`.
- Existing `frontend-v2/src/components/data-table.tsx` — Unchanged (generic component for other use cases).
