## Why

Tester evaluation confirmed 6 layout/spacing issues on `localhost:5173` — SectionCards waste ~46% vertical space with non-actionable aggregate stats, the map panel renders at only 75px due to an inverted flex-grow, DataTable and MapViewport are wrapped in unnecessary Card boilerplate, Collapsible conflicts with resizable panels, and the sidebar footer has an orphaned badge in collapsed mode. These issues erode usable workspace real estate and create visual clutter.

## What Changes

- Remove SectionCards entirely — aggregate metric badges move into the DataTable header area
- Fix map panel flex-grow inversion so map/table split respects the 60/40 default
- Strip Card wrappers from DataTable and MapViewport (flat structure matching shadcn Radix patterns)
- Remove the redundant Collapsible collapse/expand mechanism from DataTable (resizable handle is sufficient)
- Fix orphaned "Active" badge visibility in collapsed sidebar state
- Remove panel resize min/max limits to allow user full control over split ratio

## Capabilities

### New Capabilities

<!-- No new capabilities — this change simplifies and fixes existing surfaces. -->

### Modified Capabilities

- `section-cards-grid`: SectionCards panel is removed. Aggregate metrics (listing count, median rent, best score, selected count) become compact badges in the DataTable header bar instead of dedicated cards consuming 390px.
- `data-table-action-bar`: Card wrapper is removed (flat div structure). Collapse/Expand button is removed — the resizable panel handle is the sole mechanism for adjusting the data table's visible area. Action bar becomes an inline toolbar above the table without Card border/shadow/padding.
- `interactive-map-view`: Card wrapper and decorative "Map viewport" / "Interactive map view" header removed. Score badge and map focus label render as map surface overlays. Minimum height constraint (min-h-96) removed so map adapts to any panel size.
- `sidebar-navigation-structure`: Sidebar footer content (status text + badge) is fully hidden in collapsed icon mode — no orphaned pill remains.

## Impact

- **Frontend components**: SectionCards, ApartmentDataTable, MapViewport, AppSidebar footer, ResizablePanelGroup
- **No API or backend changes**
- **No new dependencies**
- **Removes code**: Collapsible wrapper around DataTable, SectionCards component tree, Card wrappers from DataTable and MapViewport
