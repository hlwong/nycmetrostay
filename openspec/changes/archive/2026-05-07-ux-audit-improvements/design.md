## Context

The `redesign-layout-vertical-stack` change produced a working vertical-stack layout with icon sidebar and popover panels. The UX audit (openspec/UX-AUDIT-2026-05-07.md) benchmarked the result against shadcn dashboard-01 and found 5 areas where the design language falls short. This change is pure frontend polish — no API, data model, or behavioral changes. All filter, scoring, map, and table logic remains untouched.

Current state of each component:
- **SectionCards**: single wide `<Card>` with 6 inline metrics separated by `<Separator orientation="vertical">`. No trend indicators, no individual card treatment.
- **DataTable toolbar**: 5 buttons crammed into `CardHeader`'s `CardAction` slot — Badge (listings), Compare, Add, Edit, Collapse. All `variant="outline"`, no visual hierarchy.
- **AppSidebar**: collapsible icon sidebar with 2 `<SidebarMenuButton>` items (Filters, Scoring) in a bare `<SidebarGroup>`. No header, no group label, no footer.
- **SiteHeader**: title "Apartment search" + listing count only. No `SidebarTrigger`.
- **ResizablePanelGroup**: vertical orientation, static 60/40 default split, no responsive adaptation.

## Goals / Non-Goals

**Goals:**
- Redesign SectionCards as a responsive grid of individual metric cards following shadcn dashboard-01 pattern
- Extract DataTable actions into a dedicated action bar with visual hierarchy and column visibility dropdown
- Add structural elements to AppSidebar: header, group label, footer area
- Integrate `SidebarTrigger` into SiteHeader for sidebar toggle from icon mode
- Make ResizablePanelGroup adapt responsive: stack without handles below md, table-first on mobile

**Non-Goals:**
- Changing any filter, scoring, map, table, or workspace behavioral logic
- Adding new data sources, API endpoints, or backend changes
- Modifying the sidebar collapsible mode (stays `icon`) or variant (stays `floating`)
- Implementing full mobile responsive layout (just the ResizablePanelGroup adaptation)
- Adding trend/analytics data pipeline (trend indicators will be static placeholders where real data is unavailable)

## Decisions

### D1: SectionCards → metric grid pattern

**Choice:** Replace the single `Card` with a grid of individual `Card` components, one per metric.

**Rationale:**
- shadcn dashboard-01 uses 4 individual cards in a responsive grid (`grid-cols-1 @xl:grid-cols-2 @5xl:grid-cols-4`)
- Individual cards allow independent styling, gradient backgrounds, and footer descriptions per metric
- Enables future additions (trend badges, sparklines) without re-layouting the whole row
- Matches the "card-based metrics" design principle from the benchmark

**Alternatives considered:**
- Keep single card but improve visual separation → less flexible, doesn't match reference
- Use a custom grid component → unnecessary abstraction, plain Tailwind grid works

**Implementation:**
- Grid: `grid grid-cols-2 gap-4 lg:grid-cols-4` (4 metrics across at wide, 2 at tablet, 1 at mobile)
- Each card: `CardHeader` with label + value + optional badge, `CardFooter` with description line
- "Selected" card shows empty state ("No apartment selected") when value is empty
- "Workspace Status" moves to `SidebarFooter` (status badge only, not a SectionCard)
- Cards get subtle gradient: `bg-gradient-to-t from-primary/5 to-card`

### D2: DataTable action bar

**Choice:** Extract inline buttons from `CardHeader`'s `CardAction` into a separate action bar row between `CardHeader` and `CardContent`.

**Rationale:**
- Current inline placement makes all 5 actions feel equal priority
- Reference dashboard uses a horizontal bar with tabs on left, actions on right
- Separating actions gives breathing room and allows grouping

**Alternatives considered:**
- Keep `CardAction` but reorder/stagger → limited layout control, still cramped
- Move actions to a floating toolbar → breaks card container consistency

**Implementation:**
- Action bar layout: `flex items-center justify-between gap-3 px-4 py-2 border-b`
- Left side: Compare state badge (styled as `Badge variant="outline"` with label "X/3 compared")
- Right side: Column visibility `DropdownMenu` → `Button variant="outline"` Add → `Button variant="outline"` Edit → Collapse `Button variant="ghost"`
- "Compare checked" becomes a `Badge`, not a button — clicking table rows already selects for compare
- Column visibility: each column gets a `DropdownMenuCheckboxItem`; toggle hides/shows the column in the table

### D3: Sidebar structural enhancement

**Choice:** Add `SidebarHeader` (app name), wrap menu items in labeled `SidebarGroup`, add `SidebarFooter` for workspace status.

**Rationale:**
- Reference sidebar has clear hierarchy: header → groups → footer
- Group label provides visual organization for the two popover triggers
- Footer provides a natural home for workspace status currently awkward in SectionCards
- Minimal additions that don't change existing interaction patterns

**Alternatives considered:**
- Add NavMain/NavDocuments/NavSecondary/NavUser sections like reference → overkill for a 2-item sidebar
- Leave sidebar as-is → audit identifies this as a gap

**Implementation:**
- `<SidebarHeader>`: icon + "NYCMetroStay" text. Use `Building2` from lucide-react at `size-5` (domain-relevant real-estate icon, consistent with existing lucide-react usage). Uses `NavUser`-style compact layout.
- `<SidebarGroup>`: wrap existing 2 `<SidebarMenuItem>`s with a `<SidebarGroupLabel>Navigation</SidebarGroupLabel>`
- `<SidebarFooter>`: compact workspace status badge ("Active" / "Cache-first") using existing state
- All existing props and popover behavior preserved

### D4: SiteHeader SidebarTrigger

**Choice:** Add `<SidebarTrigger>` button with `<Separator orientation="vertical">` before the title.

**Rationale:**
- Currently no visible way to expand the sidebar from icon-collapsed mode (SidebarTrigger is hidden from the sidebar itself)
- Reference header pattern: `SidebarTrigger + Separator + Page Title + Action Buttons`
- shadcn's `SidebarTrigger` component is designed for this exact placement and handles icon-mode transitions automatically

**Implementation:**
- Import `SidebarTrigger` from `@/components/ui/sidebar`
- Layout: `SidebarTrigger` → `Separator orientation="vertical" className="h-6"` → existing title block
- No additional props needed — `SidebarTrigger` reads sidebar state from context

### D5: ResizablePanel responsive adaptation

**Choice:** Use CSS container queries and conditional rendering to switch between resizable and stacked layouts based on parent width.

**Rationale:**
- ResizablePanelGroup doesn't work well on narrow viewports — handles become tiny targets, panels get squeezed
- Stacking without handles provides a better mobile/tablet experience
- Container queries let us use the parent width rather than the viewport width (since the sidebar inset changes available space)

**Alternatives considered:**
- Use `useMediaQuery` with viewport width → inaccurate when sidebar is expanded
- Remove ResizablePanelGroup entirely and go all-static → loses desktop resize flexibility

**Implementation:**
- Wrap `ResizablePanelGroup` in a container with `@container/panels`
- At md breakpoint (768px container width): use `ResizablePanelGroup` as now
- Below 768px: render panels as stacked divs with no handles, map collapses to a toggle-able section
- All ResizablePanel props preserved — the conditional just toggles between ResizablePanelGroup and a plain flex-col

## Risks / Trade-offs

- **[Risk] SectionCards grid may look sparse with only 4 metrics** → Mitigation: 2-column layout at tablet keeps density acceptable. Can add more metrics later.
- **[Risk] Column visibility dropdown changes table state directly** → Mitigation: Column visibility toggles by conditionally rendering table headers/cells based on a `visibleColumns` state map; no persistence needed for an interaction-level preference. If the component already uses TanStack Table, use its built-in `columnVisibility` state instead.
- **[Risk] ResizablePanel breakpoint may feel abrupt** → Mitigation: Add a CSS transition on the layout change; the transition is quick enough that it feels like a layout switch rather than a glitch.
- **[Risk] Workspace status moving to SidebarFooter creates prop-drilling** → Mitigation: Sidebar already receives filter/scoring state via props; adding workspace status requires only a new prop (`workspaceStatus: string`). Alternative: could read from a shared hook but adds complexity for a single value.
- **[Trade-off] Trend indicators are static placeholders** → The audit shows dashboard-01 uses trend badges with percentages. We don't have historical data to compute trends. Adding static placeholders communicates intent but may look unfinished. Decision: add a subtle description line in CardFooter instead of fake trend percentages.
