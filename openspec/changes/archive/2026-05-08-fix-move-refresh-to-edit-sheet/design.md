## Context

Refresh buttons are currently in two places: per-row (each column has a circular arrow) and bulk header (refresh all visible). Both are wrong for a small app — per-row clutters the table, bulk risks unnecessary API costs.

## Goals / Non-Goals

**Goals:** Remove all refresh buttons from DataTable. Add a single Refresh button to the Edit sheet for explicit per-apartment refresh.

**Non-Goals:** Changing the refresh API, modifying refresh domains, adding auto-refresh.

## Decisions

### D1: Remove actions column entirely

The "actions" column in DataTable only contained the per-row refresh button and the header bulk refresh button. Remove the column definition, `refreshingIds` state, and all related imports (`refreshApartment`, `refreshBatch`, `ArrowCounterClockwise`).

### D2: Add Refresh button to Edit sheet

In `AddApartmentSheet.tsx`, add a "Refresh" button in the footer or header of edit mode. Calls `refreshApartment(id, ["vendor", "geocode", "commute", "subway", "poi"])`. Button shows a loading spinner during refresh, disabled state when no apartment ID exists (create mode).

## Risks / Trade-offs

- **No bulk refresh:** Users can't refresh all apartments at once. Mitigation: small app — refreshing individually is fine. API cost savings outweigh the convenience loss.
- **No refresh from table:** Users must open the edit sheet to refresh. Mitigation: refresh is an edit action. Opening the sheet is one click.
