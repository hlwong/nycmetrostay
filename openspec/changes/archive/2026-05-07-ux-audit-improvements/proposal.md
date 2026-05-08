## Why

The `redesign-layout-vertical-stack` change landed a functional vertical layout but left significant design-language gaps compared to the shadcn dashboard-01 benchmark. A comprehensive UX audit (openspec/UX-AUDIT-2026-05-07.md) identified 5 high/medium-severity issues: SectionCards crammed into a single dense card, DataTable toolbar cluttered with equal-weight action buttons, Sidebar missing structural hierarchy, SiteHeader lacking a visible SidebarTrigger, and ResizablePanelGroup with no responsive adaptation. Addressing these brings the app into alignment with shadcn v4 dashboard conventions — individual metric cards with trend indicators, dedicated table action bars with column customization, structured sidebar navigation, and responsive panel behavior.

## What Changes

- **SectionCards redesign**: Replace the single dense card packing 6 metrics with a responsive grid of individual metric cards (`grid-cols-2 lg:grid-cols-4`), each with CardHeader (label + value) and optional footer description. "Workspace Status" moves out of SectionCards.
- **DataTable action bar restructure**: Extract inline toolbar buttons into a dedicated action bar with visual hierarchy — primary "Add" button separated from secondary actions, column visibility dropdown (DropdownMenu with checkboxes per column), and Compare badge re-styled as a state indicator rather than an action button.
- **Sidebar structural enhancement**: Add `SidebarHeader` with app name/branding, wrap existing popover triggers in a `SidebarGroup` with a group label, and add a `SidebarFooter` area for status or workspace context. Keep `collapsible="icon"` and `variant="floating"` unchanged.
- **SiteHeader SidebarTrigger integration**: Add `SidebarTrigger` button with separator before the page title so users can expand/collapse the sidebar from icon mode.
- **ResizablePanel responsive adaptation**: At tablet-width breakpoints (below md), stack the vertical ResizablePanelGroup's children without resize handles, using a simple flex column. On mobile, map becomes a tap-to-expand element with table as the primary surface.

## Capabilities

### New Capabilities
- `section-cards-grid`: Responsive grid of individual metric cards replacing the single dense card; gradient backgrounds, trend indicators where applicable, proper empty-state handling for "Selected"
- `data-table-action-bar`: Dedicated table action bar with hierarchically styled buttons, column visibility dropdown via DropdownMenuCheckboxItems, and state-badge styling for the Compare indicator
- `sidebar-navigation-structure`: Structured sidebar with SidebarHeader (app branding), SidebarGroup with label wrapping filter/scoring popovers, and optional SidebarFooter for workspace context
- `site-header-sidebar-trigger`: SidebarTrigger button in SiteHeader with separator before page title, enabling sidebar expand/collapse from icon mode
- `resizable-panel-responsive`: Responsive ResizablePanelGroup that stacks vertically without handles below md breakpoint; mobile shows table as primary surface

### Modified Capabilities
<!-- No existing spec requirements change — this is purely UI polish. Behavior of filters, scoring, map, table, and workspace interactions remains identical. -->

## Impact

- **Affected code**: `section-cards.tsx` (complete rewrite to grid of individual cards), `apartment-data-table.tsx` (toolbar/extract action bar), `app-sidebar.tsx` (add header/group label/footer), `site-header.tsx` (add SidebarTrigger), `App.tsx` (responsive panel logic, remove Workspace Status from SectionCards props, container padding adjustments), `summary-bar.tsx` (minor polish)
- **New shadcn components to verify/add**: `SidebarTrigger`, `SidebarHeader`, `SidebarFooter`, `SidebarGroupLabel`, `DropdownMenuCheckboxItem` — all likely already present in the shadcn sidebar and dropdown-menu packages; verify availability
- **Dependencies**: No new external dependencies. Uses existing shadcn/ui components and lucide-react/phosphor-icons
- **Breaking changes**: None to API, data model, or user-facing behavior. Pure visual and interaction polish
