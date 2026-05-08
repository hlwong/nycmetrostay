## 1. SiteHeader — SidebarTrigger integration

- [x] 1.1 Import `SidebarTrigger` from `@/components/ui/sidebar` and `Separator` from `@/components/ui/separator` in `site-header.tsx`
- [x] 1.2 Add `SidebarTrigger` button followed by `Separator orientation="vertical"` before the existing title block in the header's inner div
- [x] 1.3 Verify the header layout: `SidebarTrigger → Separator → title+count` in a single flex row with responsive gap (`gap-1 sm:gap-2`); title retains `font-medium text-base`, subtitle retains `text-muted-foreground text-xs`
- [x] 1.4 Run `typescript-format` and `typescript-biome` skills to lint + format
- [x] 1.5 Run `typescript-test` skill to verify compilation and existing tests pass

## 2. SectionCards — responsive metric grid

- [x] 2.1 Rewrite `section-cards.tsx`: replace single `Card` with a responsive grid (`grid grid-cols-2 gap-4 lg:grid-cols-4`) of individual `Card` components, one per metric
- [x] 2.2 Implement the 4 metric cards: Listings (totalListings), Median Rent (medianRent), Best Score (bestScore), Selected (selectedApartment with empty-state "No apartment selected" when empty)
- [x] 2.3 Each card SHALL have `CardHeader` (label + value with `@container/card` container query) and `CardFooter` with contextual description text
- [x] 2.4 Remove "Workspace Status" metric and `Separator` components from SectionCards; keep `Tooltip` on metrics that benefit from explanation
- [x] 2.5 Remove `workspaceStatus`-related code from SectionCards props and render logic
- [x] 2.6 Run `typescript-format` and `typescript-biome` skills
- [x] 2.7 Run `typescript-test` skill for compilation and existing test verification

## 3. App.tsx — wire workspace status to sidebar, update SectionCards props

- [x] 3.1 Remove any workspace-status-related props from the `<SectionCards>` call site in App.tsx
- [x] 3.2 Add `workspaceStatus` prop (string, e.g. "Cache-first · Active") to `<AppSidebar>` in App.tsx
- [x] 3.3 Add `workspaceStatus` to `AppSidebarProps` type in `app-sidebar.tsx`
- [x] 3.4 Run `typescript-format` and `typescript-biome` skills
- [x] 3.5 Run `typescript-test` skill

## 4. AppSidebar — header, group label, footer

- [x] 4.1 Add `SidebarHeader` with app branding using `Building2` icon (lucide-react, size-5) + "NYCMetroStay" text above `SidebarContent` in `app-sidebar.tsx`
- [x] 4.2 Add `SidebarGroupLabel` ("Navigation") inside the existing `SidebarGroup` wrapping the Filter and Scoring popover triggers
- [x] 4.3 Add `SidebarFooter` below `SidebarContent` displaying `workspaceStatus` prop with a status badge
- [x] 4.4 Verify the sidebar header/footer respond correctly to `collapsible="icon"` — show icons only when collapsed, full content when expanded
- [x] 4.5 Run `typescript-format` and `typescript-biome` skills
- [x] 4.6 Run `typescript-test` skill

## 5. DataTable — action bar restructure

- [x] 5.1 Move action buttons (Compare badge, Add, Edit, Collapse) from `CardHeader`'s `CardAction` to a new action bar row between `CardHeader` and `CardContent`
- [x] 5.2 Style the action bar: `flex items-center justify-between gap-3 px-4 py-2 border-b` — left side: Compare `Badge variant="outline"`, right side: Columns dropdown + Add + Edit + Collapse buttons
- [x] 5.3 Replace "Compare checked" `Button` with a `Badge variant="outline"` displaying "X/3 compared"
- [x] 5.4 Make "Add" button use a more prominent variant (e.g., `variant="default"` instead of `variant="outline"`) as primary action
- [x] 5.5 Add `DropdownMenu` with `DropdownMenuCheckboxItem` per column for column visibility toggling. If the component already uses TanStack Table's `useReactTable`, wire its built-in `columnVisibility` state. Otherwise implement visibility via a `visibleColumns: Record<string, boolean>` state map and conditionally render table headers/cells based on this state — do NOT refactor the entire DataTable to TanStack Table for this feature alone.
- [x] 5.6 Wire column visibility toggles to show/hide columns via `table.setColumnVisibility()` (if using TanStack) or by updating the `visibleColumns` state map
- [x] 5.7 Keep `CardHeader` clean: only title ("Datatable") and listing count badge
- [x] 5.8 Verify the collapsed/SummaryBar view still works correctly (action bar hidden when collapsed)
- [x] 5.9 Run `typescript-format` and `typescript-biome` skills
- [x] 5.10 Run `typescript-test` skill

## 6. ResizablePanelGroup — responsive adaptation

- [x] 6.1 Wrap the `ResizablePanelGroup` in App.tsx in a container with `@container/panels` class for container query
- [x] 6.2 At md breakpoint (768px container width): render `ResizablePanelGroup` with vertical orientation as currently
- [x] 6.3 Below 768px container width: render panels as stacked `<div>` elements in a flex column with no resize handles
- [x] 6.4 Add map collapse/expand toggle for narrow layouts: toggle button switches between "Show Map" / "Hide Map", defaulting to map collapsed
- [x] 6.5 Preserve split ratios: store last-known `ResizablePanelGroup` sizes in state so they restore when container widens back above the breakpoint
- [x] 6.6 Run `typescript-format` and `typescript-biome` skills
- [x] 6.7 Run `typescript-test` skill

## 7. Final integration verification

- [x] 7.1 Run `typescript-format` skill on all modified files
- [x] 7.2 Run `typescript-biome` skill — zero errors, zero warnings
- [x] 7.3 Run `typescript-test` skill — all existing tests pass, compilation clean
- [x] 7.4 Verify the app renders at http://localhost:5173/ without console errors
- [x] 7.5 Run `openspec-diff` to verify spec-vs-implementation alignment
