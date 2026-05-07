## 1. Icon Sidebar Rewrite

- [x] 1.1 Rewrite `app-sidebar.tsx` to use `collapsible="icon"` shadcn sidebar-07 pattern
- [x] 1.2 Create two `SidebarMenuButton` entries: Filters (`Filter` icon) and Scoring (`SlidersHorizontal` icon)
- [x] 1.3 Remove footer section (branding, "Powered by", help text)
- [x] 1.4 Remove search input from sidebar (moves to FilterPopover in task 2.2)
- [x] 1.5 Wire `SidebarMenuButton` onClick to open respective popovers via PopoverTrigger

## 2. FilterPopover Component

- [x] 2.1 Create `FilterPopover.tsx` component with Radix Popover wrapping all filter controls
- [x] 2.2 Migrate search/address text input from sidebar into FilterPopover
- [x] 2.3 Migrate bedroom toggle group into FilterPopover
- [x] 2.4 Migrate cost range dual-thumb slider into FilterPopover
- [x] 2.5 Migrate secondary filter accordions (Amenities, Transit, Exclusions) into FilterPopover
- [x] 2.6 Add `w-[360px] max-h-[80vh] overflow-y-auto` to PopoverContent
- [x] 2.7 Set `side="right" align="start" sideOffset={8}` on PopoverContent for positioning from sidebar

## 3. ScoringPopover Component

- [x] 3.1 Wrap `ScoringConfigPanel.tsx` content inside Radix Popover (new component or inline)
- [x] 3.2 Wire popover trigger to the Scoring sidebar entry
- [x] 3.3 Add `w-[360px] max-h-[80vh] overflow-y-auto` to PopoverContent
- [x] 3.4 Set `side="right" align="start" sideOffset={8}` on PopoverContent
- [x] 3.5 Remove ScoringConfigPanel from `SidebarContent` (it was moved there in layout fix v2)
- [x] 3.6 Ensure debounced 300ms save behavior works when controls are inside popover
- [x] 3.7 Ensure save failure warnings appear inside the popover

## 4. Vertical Split Layout (App.tsx)

- [x] 4.1 Change ResizablePanelGroup `orientation="horizontal"` to `orientation="vertical"`
- [x] 4.2 Swap panel order: MapViewport panel FIRST (top), DataTable panel SECOND (bottom)
- [x] 4.3 Set `defaultSize="60%"` for MapViewport panel, `defaultSize="40%"` for DataTable panel
- [x] 4.4 Set `minSize="30%"` and `maxSize="75%"` for MapViewport panel (string percentages)
- [x] 4.5 Move `tableDockOpen` conditional into the bottom panel: show DataTable or SummaryBar
- [x] 4.6 Remove horizontal `Collapsible` wrapper around DataTable (was breaking panel sizing)
- [x] 4.7 Remove old `px-2 py-4` div that wrapped the horizontal DataTable container
- [x] 4.8 Verify sidebar Provider and ResizablePanelGroup parent sizing (ensure `h-full w-full` as needed)

## 5. MapViewport Enhancements

- [x] 5.1 Wrap POI markers in `MapLayers` provider at the top level of the MapContainer
- [x] 5.2 Create `MapLayerGroup` per POI category: Transit, Dining, Shopping, Parks, Healthcare, Pharmacy
- [x] 5.3 Add `MapLayersControl` at `position="top-1 right-1"` inside MapViewport
- [x] 5.4 Configure `MapLayers` with `defaultLayerGroups` set to all categories
- [x] 5.5 Add `MapFullscreenControl` inside MapViewport
- [x] 5.6 Replace raw `POILegend` div positioning with `MapControlContainer` at `bottom-1 left-1`
- [x] 5.7 Style legend with `bg-popover text-popover-foreground flex flex-col gap-2 rounded-md border p-2 shadow`
- [x] 5.8 Add per-category POI counts to legend entries
- [x] 5.9 Add `MapTooltip` to POI markers (replace current no-tooltip state) with POI name and distance
- [x] 5.10 Remove existing "Hide pins"/"Show pins" button and `pinsVisible` toggle for POIs (replaced by per-category layer toggles)

## 6. Component Cleanup

- [x] 6.1 Remove old inline sidebar content (Core Filters, Secondary Filters sections from sidebar body)
- [x] 6.2 Remove old ScoringConfigPanel from within sidebar
- [x] 6.3 Verify `SummaryBar` renders correctly in the collapsed DataTable panel state
- [x] 6.4 Verify `SiteHeader` works unchanged with new layout structure
- [x] 6.5 Verify "Compare checked" button in DataTable header still works
- [x] 6.6 Verify map popup "Add to compare" button still works
- [x] 6.7 Verify DataTable horizontal scrollbar (commit `4c5b8d19`) works at new available widths

## 7. Tests

- [x] 7.1 Update `app-sidebar.test.tsx` for icon sidebar with two entries (no footer, no search)
- [x] 7.2 Create `FilterPopover.test.tsx` — renders popover trigger, opens on click, contains all controls
- [x] 7.3 Update `ScoringConfigPanel.test.tsx` for popover mode (trigger visibility, save within popover)
- [x] 7.4 Update `App.test.tsx` for vertical layout (MapViewport above DataTable, 60/40 split)
- [x] 7.5 Update `MapViewport.test.tsx` for MapLayersControl, MapControlContainer, MapFullscreenControl
- [x] 7.6 Update `apartment-data-table.test.tsx` for vertical panel placement (no Collapsible wrapper)
- [x] 7.7 Run full test suite: `npx vitest run` — all tests pass (target: ~180+ tests)
- [x] 7.8 Run `npx tsc --noEmit` — zero TypeScript errors

## 8. Final Pass

- [ ] 8.1 Run `openspec diff --change redesign-layout-vertical-stack` and verify no spec-implementation drift
- [ ] 8.2 Run `openspec validate --all` — all 31 validations pass
- [ ] 8.3 QA validation: Full UX evaluation across all 5 viewport sizes (1024×768, 768×1024, 1280×720, 1920×1080, 1400×900)
- [ ] 8.4 Commit with Conventional Commit format: `feat(frontend): redesign layout to vertical stack with icon sidebar`
