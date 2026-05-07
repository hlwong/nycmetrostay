## Context

Current layout uses `SidebarProvider` with a full-height inline sidebar containing Search → Core Filters (Bedrooms/Cost) → Secondary Filters (Amenities/Transit/Exclusions Accordion) → Scoring Config (`ScoringConfigPanel`) → Footer. Main content area has horizontal `ResizablePanelGroup` with DataTable (45%) | MapViewport (55%).

The sidebar's `collapsible="icon"` state from shadcn sidebar-07 shows only icons when collapsed, expanding on hover/focus to show labels and nested items.

## Goals / Non-Goals

**Goals:**
- Restructure main content area: MapViewport above DataTable in vertical split
- Replace inline sidebar with collapsible icon-mode sidebar showing two entries (Filters + Scoring)
- Move all filter controls into a Popover triggered by Filters sidebar entry
- Move all scoring config controls into a Popover triggered by Scoring sidebar entry
- Preserve all existing functionality: filters, sorting, compare, map interaction, scoring calculation

**Non-Goals:**
- Changing scoring algorithm or data model
- Adding new filter categories (e.g., school districts)
- Mobile responsive redesign (desktop-first only for this change)
- Popover positioning beyond standard Radix defaults
- Drag-and-drop reordering of apartments (out of scope from dashboard-01 DataTable)

## Decisions

### Decision 1: Vertical split with MapViewport on top, DataTable below
**Rationale:** Users typically want to see the map first for spatial context, then drill into details via table. This matches common real estate platform patterns (Zillow, StreetEasy). The `ResizablePanelGroup` with `orientation="vertical"` uses same component already in project.

**Alternative considered:** DataTable above MapViewport — rejected because map provides broader context that users need before examining individual listings.

### Decision 2: Collapsible icon sidebar (`collapsible="icon"`)
**Rationale:** shadcn sidebar-07 pattern reduces sidebar width from ~248px to ~48px in collapsed state, freeing significant horizontal space for the map/table split. Hover/expands to show labels and popover triggers.

**Implementation:** Replace current `AppSidebar.tsx` with a simplified version using `SidebarMenuButton` items for Filters (Filter icon) and Scoring (Sliders/Settings icon). Each item opens its respective Popover via `PopoverTrigger asChild`.

### Decision 3: Radix Popover for filter/scoring panels
**Rationale:** Popovers provide on-demand access to controls without permanent sidebar real estate. They float above content, don't interfere with layout, and can contain the full complexity of current inline filters + scoring config.

**Implementation:** 
- `FilterPopover.tsx`: New component wrapping all current filter controls (search input, bedroom toggle group, cost slider, amenities/transit/exclusions accordion). Triggered by sidebar Filters entry.
- Scoring popover: Wrap existing `ScoringConfigPanel` content in a Popover triggered by sidebar Scoring entry. No new file needed — just add `<Popover><PopoverTrigger>...</PopoverTrigger><PopoverContent>` wrapper around current panel content.

**Alternative considered:** DropdownMenu — rejected because dropdowns are too small for complex filter controls (sliders, accordions). Drawer would work but requires dismissing; Popover stays visible while user interacts.

### Decision 4: Default vertical split ratio 60/40 (map/table)
**Rationale:** Map is the primary decision-making surface — users need maximum spatial context. DataTable serves as a secondary detail view. `defaultSize="60%"` for map, `defaultSize="40%"` for table with min/max constraints (min 30%, max 75% for map).

### Decision 5: Keep SummaryBar and SiteHeader unchanged
**Rationale:** These are top-level containers that work regardless of main content layout. No structural changes needed.

### Decision 6: Integrate shadcn-map controls for enhanced map UX
**Rationale:** Rather than building map controls from scratch, leverage the existing shadcn-map library which provides:
- `MapSearchControl`: Autocomplete search via Shadcn Place Autocomplete — handles geocoding, result display, and map panning.
- `MapLayers` + `MapLayerGroup` + `MapLayersControl`: Layer visibility toggles per POI category. Each POI type (restaurants, groceries, transit, parks) gets its own `MapLayerGroup`. Dropdown UI for toggling.
- `MapControlContainer`: Wraps custom UI elements (legend) to prevent click/scroll propagation to map. Styling follows the shadcn-map custom-control-container example: border + shadow + padding + flex column layout.

**Implementation approach:**
- Wrap POI markers in `MapLayerGroup` per category inside a parent `MapLayers` provider
- Add `MapSearchControl` positioned top-left with client wrapper for pan-to-selection behavior
- Replace current raw Leaflet legend with styled card via `MapControlContainer` at bottom-left
- Use `MapTooltip` (shadcn-styled) instead of raw Leaflet tooltips for POI markers
- Consider `MapMarkerClusterGroup` if POI count exceeds ~50 to reduce visual clutter

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| Popover z-index conflicts with Leaflet map tiles (z-index 400+) | Radix Portal renders popovers at document root; verify z-index doesn't overlap with Leaflet in testing |
| Collapsible sidebar hover behavior may trigger unexpectedly on touch devices | Use shadcn's built-in `useSidebar()` hook which handles mobile/desktop differences |
| Vertical split reduces DataTable horizontal width, worsening column overflow issue | Addressed separately by commit 4c5b8d19 (horizontal scrollbar fix); vertical split further constrains width making scrollbar more necessary |
| Popover content may be too tall for viewport on smaller screens | Add `max-h-[80vh]` + `overflow-y-auto` to popover content; ensure accordions within scroll properly |
| Map control positioning conflicts between SearchControl and LayersControl | Both default to top corners (left/right); verify no overlap at narrow widths. Legend uses bottom-left via MapControlContainer which avoids this |

## Open Questions
- Should POI layer groups be persisted in localStorage so user preferences survive reloads? Similar to how sidebar width is stored.
- Should Filters and Scoring popovers have independent open/close states, or should opening one close the other? Independent is more flexible; mutually exclusive is cleaner. Recommend independent for now.
