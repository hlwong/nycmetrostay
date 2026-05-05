## Context

The workspace datatable currently renders via an inline `ApartmentTable` function in `App.tsx` using basic `<Table>` components. Sorting is handled externally via the sort dropdown which feeds a `sortApartments()` function that orders data before it reaches the table. Column headers are static `<TableHead>` elements with no click interaction. Pagination doesn't exist because the table always shows all filtered results.

The existing `src/components/data-table.tsx` demonstrates `@tanstack/react-table` usage but is tied to its own Zod schema and data model (email, status, etc.) — not suitable for apartments.

## Goals / Non-Goals

**Goals:**
- Column header clicks toggle sort ascending/descending with visual arrow indicators.
- Pagination controls appear when listings exceed configurable page size (default 10).
- Preserve all existing UI: collapsible dock, Add/Edit buttons, compare checkboxes with 3-item limit, "Compare checked" button, badge with listing count.
- New `ApartmentDataTable` component in its own file, extracted from `App.tsx`.

**Non-Goals:**
- No drag-and-drop row reordering.
- No inline charts or sparklines.
- No column visibility toggles.
- No changes to the sort dropdown — column sorting augments, not replaces, the dropdown.

## Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Table library | `@tanstack/react-table` (already installed) | Same library used in `data-table.tsx`. Client-side sort + pagination with minimal boilerplate. |
| Component location | `src/components/apartment-data-table.tsx` | Co-located with other components. Extracts ~200 lines from `App.tsx`. |
| Pagination default | 10 rows/page | Matches typical table density. Won't show pagination when only 5 listings exist (current dataset). |
| Sort integration | Column sort overrides dropdown sort on click; dropdown reset clears column sort | To avoid confusion between two sort mechanisms. Column click = temporary override, dropdown change = reset to dropdown sort. |
| Row selection | Preserve existing 3-item limit logic | Matches compare set max. Already handled in `ApartmentTable`. |

## Risks / Trade-offs

- [Risk] Two sort mechanisms (dropdown + column clicks) could confuse users → Column sort shows clear visual indicator (active arrow on sorted column). Both mechanisms write to the same sort state.
- [Risk] Extracting `ApartmentTable` from `App.tsx` means threading more props or a state context → Props interface is clean and focused, no need for context.
- [Risk] Pagination with 5 listings is invisible — cannot test until dataset grows. → Verified behavior unchanged (no pagination controls shown).
